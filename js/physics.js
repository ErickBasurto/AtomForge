(function (global) {
  'use strict';

  const AF = (global.AtomForge = global.AtomForge || {});

  function vecNorm(v) {
    return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  }

  function vecDot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function vecCross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  function fmtIdx(arr, brackets) {
    const s = arr.map(n => `${n}`).join(' ');
    return brackets === '()' ? `(${s})` : `[${s}]`;
  }

  /**
   * Calcula el factor de Schmid para los 12 sistemas cristalinos de FCC o BCC.
   */
  function computeSchmid(data, struct, uvw, sigma, crss) {
    const systems = (data.sistemas_cristalinos && data.sistemas_cristalinos[struct]) || [];
    const fNorm = vecNorm(uvw);
    if (fNorm < 1e-9) return [];

    const rows = systems.map((sys, idx) => {
      const n = sys.plano;
      const s = sys.direccion;
      const cosPhi = Math.min(1, Math.abs(vecDot(n, uvw)) / (vecNorm(n) * fNorm));
      const cosLam = Math.min(1, Math.abs(vecDot(s, uvw)) / (vecNorm(s) * fNorm));
      const phiDeg = (Math.acos(cosPhi) * 180) / Math.PI;
      const lamDeg = (Math.acos(cosLam) * 180) / Math.PI;
      const m = cosPhi * cosLam;
      const tauR = sigma * m;
      return {
        id: idx + 1,
        plano: n,
        direccion: s,
        cosPhi,
        cosLam,
        phiDeg,
        lamDeg,
        m,
        tauR,
        active: tauR > crss
      };
    });

    rows.sort((a, b) => b.m - a.m);
    return rows;
  }

  /**
   * Intersección exacta del plano n · r = d con el cubo unitario [-0.5, 0.5]^3.
   * Deduplica vértices y los ordena angularmente alrededor del centroide.
   */
  function getPlaneCubePolygon(n, d = 0) {
    const corners = [
      [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5],
      [-0.5, -0.5,  0.5], [0.5, -0.5,  0.5], [0.5, 0.5,  0.5], [-0.5, 0.5,  0.5]
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7]
    ];
    const pts = [];
    edges.forEach(([i, j]) => {
      const A = corners[i];
      const B = corners[j];
      const dA = vecDot(n, A) - d;
      const dB = vecDot(n, B) - d;
      if (Math.abs(dA) < 1e-8) pts.push([...A]);
      if (Math.abs(dB) < 1e-8) pts.push([...B]);
      if (dA * dB < 0) {
        const t = dA / (dA - dB);
        pts.push([
          A[0] + t * (B[0] - A[0]),
          A[1] + t * (B[1] - A[1]),
          A[2] + t * (B[2] - A[2])
        ]);
      }
    });

    const uniq = [];
    pts.forEach(p => {
      if (!uniq.some(q => vecNorm([p[0] - q[0], p[1] - q[1], p[2] - q[2]]) < 1e-4)) {
        uniq.push(p);
      }
    });
    if (uniq.length < 3) return { vertices: uniq, centroid: [0, 0, 0] };

    const centroid = [0, 0, 0];
    uniq.forEach(p => {
      centroid[0] += p[0];
      centroid[1] += p[1];
      centroid[2] += p[2];
    });
    centroid[0] /= uniq.length;
    centroid[1] /= uniq.length;
    centroid[2] /= uniq.length;

    const nHat = n.map(c => c / vecNorm(n));
    const ref = Math.abs(nHat[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const uRaw = vecCross(nHat, ref);
    const uAxis = uRaw.map(c => c / vecNorm(uRaw));
    const vAxis = vecCross(nHat, uAxis);

    uniq.sort((a, b) => {
      const ra = [a[0] - centroid[0], a[1] - centroid[1], a[2] - centroid[2]];
      const rb = [b[0] - centroid[0], b[1] - centroid[1], b[2] - centroid[2]];
      return (
        Math.atan2(vecDot(ra, vAxis), vecDot(ra, uAxis)) -
        Math.atan2(vecDot(rb, vAxis), vecDot(rb, uAxis))
      );
    });

    return { vertices: uniq, centroid };
  }

  function getUnitCellAtoms(struct) {
    const atoms = [];
    for (const x of [-0.5, 0.5]) {
      for (const y of [-0.5, 0.5]) {
        for (const z of [-0.5, 0.5]) {
          atoms.push([x, y, z]);
        }
      }
    }
    if (struct === 'FCC') {
      atoms.push(
        [0, 0, 0.5], [0, 0, -0.5],
        [0, 0.5, 0], [0, -0.5, 0],
        [0.5, 0, 0], [-0.5, 0, 0]
      );
    } else {
      atoms.push([0, 0, 0]);
    }
    return atoms;
  }

  // -------------------- Difusión: erf, Arrhenius y Fick --------------------

  function erfAccurate(z) {
    if (z <= 0) return 0;
    const t = 1 / (1 + 0.3275911 * z);
    const poly =
      ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
        0.254829592) *
      t;
    return 1 - poly * Math.exp(-z * z);
  }

  function erfFromTable(data, z) {
    const tbl = (data && data.tabla_erf) || [];
    if (z <= 0) return 0;
    if (!tbl.length) return erfAccurate(z);
    const last = tbl[tbl.length - 1];
    if (z >= last.z) return 1.0;
    for (let i = 0; i < tbl.length - 1; i++) {
      const a = tbl[i];
      const b = tbl[i + 1];
      if (z >= a.z && z <= b.z) {
        const frac = (z - a.z) / (b.z - a.z);
        return a.erf + frac * (b.erf - a.erf);
      }
    }
    return erfAccurate(z);
  }

  function erfInvFromTable(data, y) {
    const tbl = (data && data.tabla_erf) || [];
    if (y <= 0) return 0;
    if (!tbl.length) return erfInvAccurate(y);
    const last = tbl[tbl.length - 1];
    if (y >= last.erf) return last.z;
    for (let i = 0; i < tbl.length - 1; i++) {
      const a = tbl[i];
      const b = tbl[i + 1];
      if (y >= a.erf && y <= b.erf) {
        const frac = (y - a.erf) / (b.erf - a.erf);
        return a.z + frac * (b.z - a.z);
      }
    }
    return last.z;
  }

  function erfInvAccurate(y) {
    if (y <= 0) return 0;
    if (y >= 0.999999) return 3.6;
    let lo = 0;
    let hi = 3.6;
    for (let i = 0; i < 40; i++) {
      const mid = 0.5 * (lo + hi);
      if (erfAccurate(mid) < y) lo = mid;
      else hi = mid;
    }
    return 0.5 * (lo + hi);
  }

  function computeDiffusionD(constanteR, mech, T_c) {
    const R = constanteR || 8.314;
    const T_k = T_c + 273.15;
    return mech.D0 * Math.exp(-mech.Qd / (R * T_k));
  }

  function computeCaseDepth(data, mech, T_c, time_h, Cs, C0, targetC) {
    const R = (data && data.constante_R) || 8.314;
    const D = computeDiffusionD(R, mech, T_c);
    const Dplus50 = computeDiffusionD(R, mech, T_c + 50);
    const boost50 = D > 0 ? Dplus50 / D : 1;
    const t_s = Math.max(1, time_h * 3600);
    const charLenM = 2 * Math.sqrt(D * t_s);
    const scale = mech.unidad_prof === 'µm' ? 1e6 : 1e3;
    const charLenUnit = charLenM * scale;

    if (Cs <= C0 + 1e-6) {
      return {
        depth: 0,
        z: 0,
        erfVal: 0,
        D,
        boost50,
        charLen: charLenUnit,
        fluxSurface: 0,
        validTarget: false,
        effectiveTarget: targetC
      };
    }

    let effectiveTarget = targetC;
    let validTarget = true;
    if (targetC >= Cs || targetC <= C0) {
      effectiveTarget = (Cs + C0) / 2;
      validTarget = false;
    }

    const rhs = (Cs - effectiveTarget) / (Cs - C0);
    const z = erfInvFromTable(data, rhs);
    const depth = z * charLenUnit;
    // Flujo instantáneo en x = 0: J(0, t) = (Cs - C0) * sqrt(D / (pi * t))
    const fluxSurface = (Cs - C0) * Math.sqrt(D / (Math.PI * t_s));

    return {
      depth,
      z,
      erfVal: rhs,
      D,
      boost50,
      charLen: charLenUnit,
      fluxSurface,
      validTarget,
      effectiveTarget
    };
  }

  // -------------------- Reglas de Hume-Rothery y Hägg --------------------

  const KNOWN_ALLOY_NOTES = {
    'Cu|Ni': 'Sistema isomorfo clásico: Cu y Ni forman solución sólida sustitucional continua en todo rango de composición (aleaciones Monel y Cuproníquel).',
    'Ni|Cu': 'Sistema isomorfo clásico: Ni y Cu exhiben solubilidad total en estado sólido gracias a idéntica red FCC y radios casi iguales.',
    'Cu|Zn': 'Base de los latones industriales: el Cu FCC disuelve hasta ~38% at. de Zn HCP antes de formar fases ordenadas β, γ.',
    'Cu|Ag': 'Sistema eutéctico con solubilidad limitada (~8% máx.) debido a que Δr ≈ 13.1% está muy cerca del límite crítico de Hume-Rothery.',
    'Fe-γ|C': 'Fundamento de todos los aceros: el C cabe en huecos octaédricos de la austenita FCC hasta 2.14% en peso (9.2% at.).',
    'Fe-α|C': 'La ferrita BCC tiene huecos octaédricos más estrechos, limitando drásticamente la solubilidad del C a apenas 0.022% en peso.',
    'Fe-α|N': 'Base de la nitruración: el N ocupa sitios intersticiales en Fe-α y forma nitruros superficiales de altísima dureza.',
    'W|Mo': 'Aleación refractaria isomorfa BCC con solubilidad total y extraordinaria estabilidad mecánica a más de 2000 °C.',
    'Mg|Au': 'Diferencia enorme de electronegatividad (Δχ = 1.23): los electrones se transfieren fuertemente y forman compuestos intermetálicos frágiles (Mg₃Au, MgAu).',
    'Al|Mg': 'Base de aleaciones aeroespaciales/navales serie 5xxx: solubilidad sustitucional parcial (~15% at. Mg a 450 °C) limitada por tamaño y estructura distinta.'
  };

  function evaluateHumeRothery(solvent, solute) {
    const rA = solvent.radio_atomico_nm;
    const rB = solute.radio_atomico_nm;
    const ratio = rB / rA;
    const deltaR = Math.abs(rB - rA) / rA;
    const deltaRPct = deltaR * 100;
    const deltaChi = Math.abs(solute.electronegatividad - solvent.electronegatividad);
    const sameCrystal = solvent.estructura === solute.estructura;
    const valA = solvent.valencia;
    const valB = solute.valencia;
    const valDiff = Math.abs(valB - valA);

    const isSameElement = solvent.simbolo === solute.simbolo;
    const isInterstitialCandidate = ratio <= 0.59 || solute.tipo === 'intersticial';

    let mechanism = 'limited_substitutional';
    let titleExp = '';
    let titleEng = '';
    let badgeColor = 'amber';
    let score = 50;

    const rules = [];

    if (isSameElement) {
      return {
        mechanism: 'pure',
        score: 100,
        badgeColor: 'cyan',
        titleExp: 'Elemento puro (autodifusión / red homogénea)',
        titleEng: 'Fase elemental pura — Sin soluto extraño',
        summaryExp: `Seleccionaste ${solvent.nombre} consigo mismo. Todos los átomos son idénticos y encajan sin tensión.`,
        summaryEng: `Mismo elemento (${solvent.simbolo}): Δr = 0%, Δχ = 0. Selecciona dos elementos distintos para predecir la solubilidad de aleación.`,
        deltaRPct: 0,
        ratio: 1,
        deltaChi: 0,
        sameCrystal: true,
        valDiff: 0,
        octaRatio: solvent.estructura === 'FCC' ? 0.414 : 0.155,
        rules: [
          { id: 'size', label: 'Factor de Tamaño', status: 'pass', metric: 'Δr = 0.0%', exp: 'Átomos idénticos.', eng: 'Sin energía de deformación elástica.' },
          { id: 'crystal', label: 'Estructura Cristalina', status: 'pass', metric: solvent.estructura, exp: 'Misma red.', eng: `Red ${solvent.estructura} idéntica.` },
          { id: 'electro', label: 'Electronegatividad', status: 'pass', metric: 'Δχ = 0.00', exp: 'Sin atracción iónica.', eng: 'Enlace puramente metálico/covalente homogéneo.' },
          { id: 'valence', label: 'Valencia', status: 'pass', metric: `${valA} vs ${valB}`, exp: 'Misma valencia.', eng: 'Razón e/a constante.' }
        ],
        knownNote: null
      };
    }

    if (isInterstitialCandidate && ratio <= 0.62) {
      // Evaluación intersticial (Regla de Hägg: rB / rA <= 0.59)
      const haggPass = ratio <= 0.59;
      const octaLimit = solvent.estructura === 'FCC' ? 0.414 : solvent.estructura === 'BCC' ? 0.155 : 0.414;
      const tetraLimit = solvent.estructura === 'FCC' ? 0.225 : solvent.estructura === 'BCC' ? 0.291 : 0.225;

      rules.push({
        id: 'size',
        label: 'Razón de Radios (Hägg)',
        status: haggPass ? 'pass' : 'warn',
        metric: `r_B/r_A = ${ratio.toFixed(3)}`,
        exp: haggPass
          ? `El átomo ${solute.simbolo} es lo bastante pequeño para colarse en los huecos internos del ${solvent.simbolo}.`
          : `Un poco grande para ser intersticial puro (${ratio.toFixed(2)} > 0.59); distorsiona bastante la red.`,
        eng: `Regla de Hägg (≤ 0.59): r_B/r_A = ${ratio.toFixed(3)}. Intersticio octaédrico ≈ ${octaLimit.toFixed(3)}·r_A y tetraédrico ≈ ${tetraLimit.toFixed(3)}·r_A.`
      });

      rules.push({
        id: 'crystal',
        label: 'Geometría de Intersticios',
        status: solvent.estructura === 'FCC' ? 'pass' : 'warn',
        metric: `${solvent.estructura} ← ${solute.simbolo}`,
        exp: solvent.estructura === 'FCC'
          ? `La red FCC tiene huecos octaédricos amplios donde el ${solute.simbolo} se aloja con comodidad.`
          : `Los huecos en ${solvent.estructura} son más estrechos; el soluto entra pero genera distorsión local y endurecimiento.`,
        eng: solvent.estructura === 'FCC'
          ? `Hueco octaédrico FCC (0.414 r_A = ${(octaLimit * rA).toFixed(4)} nm) favorece mayor solubilidad intersticial.`
          : `En ${solvent.estructura}, los sitios octaédricos asimétricos (0.155 r_A) restringen la solubilidad máxima pero elevan la dureza.`
      });

      const elecOk = deltaChi <= 1.1;
      rules.push({
        id: 'electro',
        label: 'Afinidad Química (Δχ)',
        status: deltaChi <= 0.8 ? 'pass' : elecOk ? 'warn' : 'fail',
        metric: `Δχ = ${deltaChi.toFixed(2)}`,
        exp: deltaChi > 1.1
          ? `Gran diferencia química: además de meterse en huecos, tiende a formar compuestos duros (carburos/nitruros).`
          : `Afinidad moderada: puede disolverse como soluto intersticial a alta temperatura.`,
        eng: `Δχ = |${solute.electronegatividad} - ${solvent.electronegatividad}| = ${deltaChi.toFixed(2)}. Valores altos favorecen fases cerámicas/intersticiales (carburos, nitruros).`
      });

      rules.push({
        id: 'valence',
        label: 'Valencia y Carga',
        status: 'warn',
        metric: `${valA} → ${valB}`,
        exp: `El ${solute.simbolo} aporta electrones distintos, endureciendo la matriz metálica.`,
        eng: `Diferencia de valencia (${valA} vs ${valB}) contribuye a enlaces locales direccionales y fijación de dislocaciones (atmósferas de Cottrell).`
      });

      mechanism = deltaChi > 1.35 && ratio > 0.56 ? 'intermetallic' : 'interstitial';
      score = Math.round(Math.max(45, Math.min(94, 88 - Math.max(0, ratio - 0.55) * 80 - Math.max(0, deltaChi - 0.8) * 18)));
      badgeColor = 'emerald';
      titleExp = 'Solución Sólida Intersticial (Átomos en Huecos)';
      titleEng = `Solución Sólida Intersticial (Hägg r_B/r_A = ${ratio.toFixed(3)} ≤ 0.59)`;
    } else {
      // Evaluación sustitucional (4 reglas clásicas de Hume-Rothery)
      const sizePass = deltaRPct <= 15.0;
      const sizeBorder = deltaRPct > 15.0 && deltaRPct <= 22.0;
      rules.push({
        id: 'size',
        label: '1. Factor de Tamaño (Δr < 15%)',
        status: sizePass ? 'pass' : sizeBorder ? 'warn' : 'fail',
        metric: `Δr = ${deltaRPct.toFixed(1)}%`,
        exp: sizePass
          ? `¡Tamaño compatible! Los átomos de ${solute.simbolo} tienen casi el mismo tamaño que ${solvent.simbolo} y pueden reemplazarlos sin apretar la red.`
          : `Diferencia de tamaño grande (${deltaRPct.toFixed(1)}%): meter átomos tan distintos deforma fuertemente la red cristalina.`,
        eng: `Δr = |${rB.toFixed(4)} - ${rA.toFixed(4)}| / ${rA.toFixed(4)} = ${deltaRPct.toFixed(2)}% ${sizePass ? '< 15% (Favorable)' : '≥ 15% (Alta energía elástica)'}.`
      });

      rules.push({
        id: 'crystal',
        label: '2. Estructura Cristalina',
        status: sameCrystal ? 'pass' : 'warn',
        metric: `${solvent.estructura} vs ${solute.estructura}`,
        exp: sameCrystal
          ? `Ambos ordenan sus átomos igual (${solvent.estructura}): requisito clave para mezclarse sin límite.`
          : `Tienen redes distintas (${solvent.estructura} vs ${solute.estructura}), así que solo pueden mezclarse hasta cierto porcentaje.`,
        eng: sameCrystal
          ? `Misma red (${solvent.estructura}): permite solubilidad sustitucional continua si se cumplen las demás reglas.`
          : `Redes incompatibles (${solvent.estructura} ≠ ${solute.estructura}): impide solubilidad total al 100%, limitando la mezcla a soluciones terminales.`
      });

      const elecPass = deltaChi <= 0.4;
      const elecWarn = deltaChi > 0.4 && deltaChi <= 0.7;
      rules.push({
        id: 'electro',
        label: '3. Electronegatividad (Δχ)',
        status: elecPass ? 'pass' : elecWarn ? 'warn' : 'fail',
        metric: `Δχ = ${deltaChi.toFixed(2)}`,
        exp: elecPass
          ? `Se llevan bien eléctricamente: prefieren mezclarse como vecinos metálicos iguales.`
          : elecWarn
            ? `Atracción eléctrica moderada: reduce la cantidad máxima que se puede disolver.`
            : `Demasiado distintos eléctricamente: en lugar de disolverse, reaccionan formando un compuesto químico rígido.`,
        eng: `Δχ = ${deltaChi.toFixed(2)} ${elecPass ? '(< 0.40, enlace metálico homogéneo)' : elecWarn ? '(0.40–0.70, tendencia a ordenamiento)' : '(> 0.70, alta afinidad para formar intermetálicos)'}.`
      });

      const valPass = valDiff === 0;
      const valFavorable = valB >= valA && valDiff <= 2;
      rules.push({
        id: 'valence',
        label: '4. Valencia Relativa',
        status: valPass ? 'pass' : valFavorable ? 'warn' : 'fail',
        metric: `v_A=${valA}, v_B=${valB}`,
        exp: valPass
          ? `Misma valencia (${valA}): los electrones de enlace encajan en equilibrio perfecto.`
          : valB > valA
            ? `El ${solute.simbolo} tiene mayor valencia (${valB} > ${valA}): suele disolverse mejor en ${solvent.simbolo} que al revés.`
            : `Menor valencia del soluto (${valB} < ${valA}): restringe la solubilidad sustitucional.`,
        eng: `Regla de valencia relativa: un metal suele disolver mejor a un soluto de valencia mayor o igual (v_B=${valB} vs v_A=${valA}; Δv=${valDiff}).`
      });

      // Puntuación y veredicto sustitucional
      let pts = 0;
      pts += sizePass ? 35 : sizeBorder ? 14 : 0;
      pts += sameCrystal ? 25 : 8;
      pts += elecPass ? 25 : elecWarn ? 12 : 0;
      pts += valPass ? 15 : valFavorable ? 10 : 4;
      score = Math.max(5, Math.min(100, pts));

      if (deltaChi >= 0.72 || (!sizePass && deltaChi >= 0.52 && deltaRPct > 18)) {
        mechanism = 'intermetallic';
        badgeColor = 'rose';
        titleExp = 'Tendencia a Compuestos Intermetálicos';
        titleEng = 'Baja Solubilidad · Formación de Fases Intermetálicas';
      } else if (sizePass && sameCrystal && elecPass && valDiff <= 1) {
        mechanism = 'complete_substitutional';
        badgeColor = 'cyan';
        titleExp = 'Solución Sólida Sustitucional Completa (Ilimitada)';
        titleEng = 'Solubilidad Sustitucional Completa / Isomorfa (4/4 Hume-Rothery)';
      } else if (sizePass && deltaChi <= 0.65) {
        mechanism = 'limited_substitutional';
        badgeColor = 'amber';
        titleExp = 'Solución Sólida Sustitucional Limitada (Parcial)';
        titleEng = 'Solución Sólida Sustitucional Terminal (Solubilidad Limitada)';
      } else {
        mechanism = 'intermetallic';
        badgeColor = 'rose';
        titleExp = 'Solubilidad Muy Baja / Fases Intermedias';
        titleEng = 'Incompatibilidad Sustitucional (Δr o Δχ fuera de rango)';
      }
    }

    const pairKey = `${solvent.simbolo}|${solute.simbolo}`;
    const knownNote = KNOWN_ALLOY_NOTES[pairKey] || null;

    let summaryExp = '';
    let summaryEng = '';
    if (mechanism === 'complete_substitutional') {
      summaryExp = `El ${solute.simbolo} reemplaza átomos de ${solvent.simbolo} en cualquier proporción sin romper la red.`;
      summaryEng = `Cumple simultáneamente Δr < 15% (${deltaRPct.toFixed(1)}%), misma red (${solvent.estructura}) y Δχ bajo (${deltaChi.toFixed(2)}): diagrama isomorfo favorable.`;
    } else if (mechanism === 'limited_substitutional') {
      summaryExp = `El ${solute.simbolo} sustituye átomos de ${solvent.simbolo} hasta cierto límite antes de segregar otra fase.`;
      summaryEng = `Solubilidad sustitucional parcial gobernada por ${!sameCrystal ? 'cambio de estructura cristalina' : 'diferencia moderada de valencia/Δχ'}.`;
    } else if (mechanism === 'interstitial') {
      summaryExp = `Por su radio reducido (${(rB * 100).toFixed(1)} pm vs ${(rA * 100).toFixed(1)} pm), el ${solute.simbolo} se aloja en los huecos intersticiales de ${solvent.simbolo}.`;
      summaryEng = `Razón r_B/r_A = ${ratio.toFixed(3)} permite ocupación intersticial, induciendo endurecimiento por solución sólida y gradientes de difusión rápidos.`;
    } else {
      summaryExp = `La incompatibilidad de tamaño o afinidad química impide una mezcla uniforme y favorece compuestos ordenados frágiles.`;
      summaryEng = `La elevada energía elástica (Δr = ${deltaRPct.toFixed(1)}%) o transferencia electrónica (Δχ = ${deltaChi.toFixed(2)}) desplaza el equilibrio hacia compuestos intermetálicos estequiométricos.`;
    }

    return {
      mechanism,
      score,
      badgeColor,
      titleExp,
      titleEng,
      summaryExp,
      summaryEng,
      deltaRPct,
      ratio,
      deltaChi,
      sameCrystal,
      valDiff,
      octaRatio: solvent.estructura === 'FCC' ? 0.414 : solvent.estructura === 'BCC' ? 0.155 : 0.414,
      rules,
      knownNote
    };
  }

  // -------------------- Simulador XRD / Ley de Bragg --------------------

  function atomicFormFactor(Z, sInvNm) {
    // Aproximación suave de factor de dispersión atómica f(sinθ/λ) en Å^-1
    const sAng = sInvNm / 10;
    const decay = Math.exp(-0.38 * sAng * sAng);
    return Math.max(1, Z * (0.22 + 0.78 * decay));
  }

  function gcd2(a, b) {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x || 1;
  }

  function multiplicityCubic(h, k, l) {
    const abs = [Math.abs(h), Math.abs(k), Math.abs(l)].sort((a, b) => b - a);
    const [a, b, c] = abs;
    const nz = (a > 0 ? 1 : 0) + (b > 0 ? 1 : 0) + (c > 0 ? 1 : 0);
    const signFactor = Math.pow(2, nz);
    let perms = 6;
    if (a === b && b === c) perms = 1;
    else if (a === b || b === c || a === c) perms = 3;
    return perms * signFactor;
  }

  function multiplicityHCP(h, k, l) {
    const absH = Math.abs(h);
    const absK = Math.abs(k);
    const lFactor = l === 0 ? 1 : 2;
    let basal = 6;
    if (absH === 0 && absK === 0) basal = 1;
    else if (absH === absK || absK === 0 || absH === 0) basal = 6;
    else basal = 12;
    return basal * lFactor;
  }

  /**
   * Calcula difractograma teórico I vs 2θ, picos permitidos (hkl) y extinciones.
   */
  function computeXRD(params) {
    const {
      structure = 'FCC',
      a_nm = 0.3615,
      c_nm = 0.4684,
      lambda_nm = 0.15406,
      Z = 29,
      crystallite_nm = 35,
      twoThetaMin = 15,
      twoThetaMax = 120
    } = params;

    const rawAllowed = [];
    const forbidden = [];
    const seenForbidden = new Set();

    if (structure === 'HCP') {
      for (let h = 0; h <= 4; h++) {
        for (let k = 0; k <= 4; k++) {
          for (let l = 0; l <= 6; l++) {
            if (h === 0 && k === 0 && l === 0) continue;
            // Evitar duplicados simétricos en basal hexagonal (h >= k)
            if (k > h) continue;
            const term = (4 / 3) * ((h * h + h * k + k * k) / (a_nm * a_nm)) + (l * l) / (c_nm * c_nm);
            const d = 1 / Math.sqrt(term);
            const sinTheta = lambda_nm / (2 * d);
            if (sinTheta >= 0.995) continue;
            const twoTheta = (2 * Math.asin(sinTheta) * 180) / Math.PI;
            if (twoTheta < twoThetaMin || twoTheta > twoThetaMax) continue;

            // Regla de extinción HCP: (h + 2k) % 3 === 0 y l impar => |F|^2 = 0
            const mod3 = (h + 2 * k) % 3;
            let f2Factor = 0;
            if (mod3 === 0) {
              f2Factor = l % 2 === 0 ? 4 : 0;
            } else {
              f2Factor = l % 2 === 0 ? 1 : 3;
            }

            if (f2Factor === 0) {
              const label = `(${h} ${k} ${l})`;
              if (!seenForbidden.has(label) && forbidden.length < 10) {
                seenForbidden.add(label);
                forbidden.push({
                  hkl: [h, k, l],
                  label,
                  twoTheta,
                  reason: 'h + 2k = 3n con l impar → |F|² = 0'
                });
              }
              continue;
            }

            const mult = multiplicityHCP(h, k, l);
            const fAtom = atomicFormFactor(Z, sinTheta / lambda_nm);
            const thetaRad = Math.asin(sinTheta);
            const cos2T = Math.cos(2 * thetaRad);
            const lp = (1 + cos2T * cos2T) / (Math.sin(thetaRad) * Math.sin(thetaRad) * Math.cos(thetaRad));
            const rawI = f2Factor * fAtom * fAtom * mult * lp;

            rawAllowed.push({
              hkl: [h, k, l],
              label: `(${h}${k}${l})`,
              d_nm: d,
              thetaDeg: (thetaRad * 180) / Math.PI,
              twoTheta,
              mult,
              f2: f2Factor,
              rawI
            });
          }
        }
      }
    } else {
      // Cúbicas: FCC, BCC, Diamante
      const seenHkl = new Set();
      for (let h = 1; h <= 6; h++) {
        for (let k = 0; k <= h; k++) {
          for (let l = 0; l <= k; l++) {
            const h2k2l2 = h * h + k * k + l * l;
            const key = `${h}${k}${l}`;
            if (seenHkl.has(key)) continue;
            seenHkl.add(key);

            const d = a_nm / Math.sqrt(h2k2l2);
            const sinTheta = lambda_nm / (2 * d);
            if (sinTheta >= 0.995) continue;
            const twoTheta = (2 * Math.asin(sinTheta) * 180) / Math.PI;
            if (twoTheta < twoThetaMin || twoTheta > twoThetaMax) continue;

            const allEven = h % 2 === 0 && k % 2 === 0 && l % 2 === 0;
            const allOdd = h % 2 === 1 && k % 2 === 1 && l % 2 === 1;
            const sumHKL = h + k + l;

            let f2Factor = 0;
            let forbidReason = '';

            if (structure === 'FCC') {
              if (allEven || allOdd) {
                f2Factor = 16;
              } else {
                forbidReason = 'Paridad mixta (h, k, l pares e impares)';
              }
            } else if (structure === 'BCC') {
              if (sumHKL % 2 === 0) {
                f2Factor = 4;
              } else {
                forbidReason = `h + k + l = ${sumHKL} (impar → |F|² = 0)`;
              }
            } else if (structure === 'Diamante') {
              if (allOdd) {
                f2Factor = 32;
              } else if (allEven) {
                if (sumHKL % 4 === 0) {
                  f2Factor = 64;
                } else {
                  forbidReason = `Todos pares pero h+k+l = ${sumHKL} ≠ 4n`;
                }
              } else {
                forbidReason = 'Paridad mixta (prohibido en red FCC base)';
              }
            }

            if (f2Factor === 0) {
              if (forbidden.length < 10) {
                forbidden.push({
                  hkl: [h, k, l],
                  label: `(${h}${k}${l})`,
                  twoTheta,
                  reason: forbidReason
                });
              }
              continue;
            }

            const mult = multiplicityCubic(h, k, l);
            const fAtom = atomicFormFactor(Z, sinTheta / lambda_nm);
            const thetaRad = Math.asin(sinTheta);
            const cos2T = Math.cos(2 * thetaRad);
            const lp = (1 + cos2T * cos2T) / (Math.sin(thetaRad) * Math.sin(thetaRad) * Math.cos(thetaRad));
            const rawI = f2Factor * fAtom * fAtom * mult * lp;

            rawAllowed.push({
              hkl: [h, k, l],
              label: `(${h}${k}${l})`,
              d_nm: d,
              thetaDeg: (thetaRad * 180) / Math.PI,
              twoTheta,
              mult,
              f2: f2Factor,
              rawI
            });
          }
        }
      }
    }

    // Ordenar y agrupar reflexiones degeneradas (ej. (511) y (333) en cúbica)
    rawAllowed.sort((a, b) => a.twoTheta - b.twoTheta);
    const merged = [];
    rawAllowed.forEach(pk => {
      const last = merged[merged.length - 1];
      if (last && Math.abs(last.twoTheta - pk.twoTheta) < 0.05) {
        last.rawI += pk.rawI;
        last.mult += pk.mult;
        last.label = `${last.label}/${pk.label}`;
      } else {
        merged.push({ ...pk });
      }
    });

    const maxRaw = merged.reduce((mx, p) => Math.max(mx, p.rawI), 1e-9);
    merged.forEach(p => {
      p.relI = (p.rawI / maxRaw) * 100;
      const scherrerDeg = (0.9 * lambda_nm) / (Math.max(5, crystallite_nm) * Math.cos((p.thetaDeg * Math.PI) / 180)) * (180 / Math.PI);
      p.fwhmDeg = Math.sqrt(0.18 * 0.18 + scherrerDeg * scherrerDeg);
    });

    // Generar perfil continuo con función Pseudo-Voigt
    const N = 850;
    const xGrid = [];
    const yGrid = [];
    for (let i = 0; i < N; i++) {
      const x = twoThetaMin + ((twoThetaMax - twoThetaMin) * i) / (N - 1);
      let y = 1.6; // fondo instrumental sutil
      for (let j = 0; j < merged.length; j++) {
        const pk = merged[j];
        const dx = x - pk.twoTheta;
        if (Math.abs(dx) > pk.fwhmDeg * 6) continue;
        const sigma = pk.fwhmDeg / 2.35482;
        const gamma = pk.fwhmDeg / 2;
        const gauss = Math.exp(-(dx * dx) / (2 * sigma * sigma));
        const lorentz = 1 / (1 + (dx * dx) / (gamma * gamma));
        y += pk.relI * (0.68 * gauss + 0.32 * lorentz);
      }
      xGrid.push(Number(x.toFixed(3)));
      yGrid.push(Number(y.toFixed(3)));
    }

    // Normalizar perfil continuo a máx 100%
    const maxProfile = yGrid.reduce((mx, v) => Math.max(mx, v), 1);
    const yNorm = yGrid.map(v => Number(((v / maxProfile) * 100).toFixed(2)));

    return {
      peaks: merged,
      forbidden: forbidden.sort((a, b) => a.twoTheta - b.twoTheta),
      xGrid,
      yGrid: yNorm
    };
  }

  AF.Physics = {
    vecNorm,
    vecDot,
    vecCross,
    fmtIdx,
    gcd2,
    computeSchmid,
    getPlaneCubePolygon,
    getUnitCellAtoms,
    erfAccurate,
    erfFromTable,
    erfInvFromTable,
    erfInvAccurate,
    computeDiffusionD,
    computeCaseDepth,
    evaluateHumeRothery,
    computeXRD
  };
})(window);
