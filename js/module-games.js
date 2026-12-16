(function (global) {
  'use strict';

  const AF = (global.AtomForge = global.AtomForge || {});
  const P = AF.Physics;
  const SCORE_KEY = 'atomforge_games_stars_v2';

  const MISSIONS = {
    turbine: { name: 'Álabe de Turbina (95 MPa)', structure: 'FCC', sigma: 95, crss: 40 },
    implant: { name: 'Implante Ortopédico (110 MPa)', structure: 'BCC', sigma: 110, crss: 46 },
    cryo: { name: 'Tanque Criogénico Al (68 MPa)', structure: 'FCC', sigma: 68, crss: 28 }
  };

  const ALLOY_CHALLENGES = [
    {
      solvent: 'Cu',
      prompt: 'Necesitas una aleación marina resistente a corrosión con solubilidad sustitucional total (100% miscible) en Cobre.',
      options: ['Ni', 'Ag', 'C', 'Mg'],
      expectedMech: 'complete_substitutional',
      bestSolute: 'Ni'
    },
    {
      solvent: 'Fe-γ',
      prompt: 'Debes diseñar un acero de alta dureza superficial alojando átomos en huecos octaédricos sin reemplazar átomos de hierro.',
      options: ['C', 'Cu', 'W', 'Al'],
      expectedMech: 'interstitial',
      bestSolute: 'C'
    },
    {
      solvent: 'W',
      prompt: 'Elige el aleante BCC que forma solución sólida continua con Tungsteno para soportar > 2000 °C en una tobera.',
      options: ['Mo', 'Mg', 'Zn', 'B'],
      expectedMech: 'complete_substitutional',
      bestSolute: 'Mo'
    },
    {
      solvent: 'Mg',
      prompt: 'Identifica qué elemento tiende a formar compuestos intermetálicos frágiles con Magnesio por alta diferencia Δχ.',
      options: ['Au', 'Al', 'Ti-α', 'Zn'],
      expectedMech: 'intermetallic',
      bestSolute: 'Au'
    }
  ];

  const XRD_MYSTERIES = [
    { symbol: 'Cu', hint: 'Metal FCC rojizo usado en conductores (a = 0.3615 nm).' },
    { symbol: 'Al', hint: 'Metal FCC ultraligero con picos desplazados a ángulos menores (a = 0.4049 nm).' },
    { symbol: 'Fe-α', hint: 'Acero ferrítico BCC a temperatura ambiente (a = 0.2866 nm).' },
    { symbol: 'W', hint: 'Metal refractario BCC muy denso (a = 0.3165 nm).' },
    { symbol: 'Si', hint: 'Semiconductor estructura Diamante con extinción en (200) (a = 0.5431 nm).' }
  ];

  function renderStars(count) {
    return (
      '<span class="text-amber-400">' +
      '★'.repeat(count) +
      '</span><span class="text-slate-600">' +
      '★'.repeat(Math.max(0, 3 - count)) +
      '</span>'
    );
  }

  function updateTotalStars() {
    const g = AF.state.games;
    const total = g.g1Best + g.g2Best + g.g3Best + g.g4Best;
    document.getElementById('games-total-stars').textContent = `${total} / 12 ★`;

    let rank = 'Aprendiz Atómico';
    if (total >= 11) rank = 'Maestro Cristalógrafo';
    else if (total >= 8) rank = 'Ingeniero de Materiales';
    else if (total >= 4) rank = 'Técnico Metalúrgico';
    const rankEl = document.getElementById('games-rank-label');
    if (rankEl) rankEl.textContent = rank;

    try {
      localStorage.setItem(
        SCORE_KEY,
        JSON.stringify({ g1: g.g1Best, g2: g.g2Best, g3: g.g3Best, g4: g.g4Best })
      );
    } catch (_) {}
  }

  // -------------------- Minijuego 1: Orienta el Cristal --------------------
  function runGame1() {
    const m = MISSIONS[AF.state.games.g1Mission];
    const ori = AF.state.games.g1Ori;
    const rows = P.computeSchmid(AF.state.data, m.structure, ori, m.sigma, m.crss);
    const best = rows[0];
    const yields = best.tauR > m.crss;

    const bar = document.getElementById('g1-bar');
    const limitLine = document.getElementById('g1-limit-line');
    const statusTag = document.getElementById('g1-status-tag');
    const feedback = document.getElementById('g1-feedback');

    bar.style.transition = 'none';
    bar.style.width = '0%';
    void bar.offsetWidth;
    bar.style.transition = 'width 0.75s cubic-bezier(0.22, 1, 0.36, 1)';

    const maxScale = m.crss * 1.38;
    const limitPct = (m.crss / maxScale) * 100;
    const valPct = Math.min(100, (best.tauR / maxScale) * 100);
    limitLine.style.left = `${limitPct.toFixed(1)}%`;

    let stars = 1;
    let title = '';
    let desc = '';

    if (yields) {
      stars = 1;
      bar.className = 'h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500';
      statusTag.textContent = '❌ CEDE Y SE DEFORMA';
      statusTag.className = 'font-mono font-bold text-rose-400';
      title = '¡El cristal cedió bajo la carga!';
      desc =
        AF.state.mode === 'explorador'
          ? `Con [${ori.join('')}] los planos quedaron inclinados a favor del empuje (${best.tauR.toFixed(1)} MPa > ${m.crss} MPa). Prueba una orientación simétrica como [111].`
          : `Falla plástica: m_max = ${best.m.toFixed(4)} genera τ_R = ${best.tauR.toFixed(2)} MPa > τ_CRSS (${m.crss} MPa). Orienta hacia [111] para minimizar el factor de Schmid.`;
      AF.Audio.playFail();
    } else if (best.tauR <= m.crss * 0.78) {
      stars = 3;
      bar.className = 'h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400';
      statusTag.textContent = '✅ RESISTENCIA ÓPTIMA';
      statusTag.className = 'font-mono font-bold text-emerald-400';
      title = '¡Excelente ingeniería cristalina!';
      desc =
        AF.state.mode === 'explorador'
          ? `¡Sobrevivió con enorme margen! [${ori.join('')}] bloquea el deslizamiento (${best.tauR.toFixed(1)} MPa vs límite ${m.crss} MPa).`
          : `Diseño óptimo: m_max = ${best.m.toFixed(4)}, τ_R = ${best.tauR.toFixed(2)} MPa (FS = ${(m.crss / best.tauR).toFixed(2)}x).`;
      AF.Audio.playSuccess();
    } else {
      stars = 2;
      bar.className = 'h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-400';
      statusTag.textContent = '⚠️ RESISTE AL LÍMITE';
      statusTag.className = 'font-mono font-bold text-amber-300';
      title = 'Sobrevivió, pero con margen estrecho';
      desc =
        AF.state.mode === 'explorador'
          ? `La pieza resistió (${best.tauR.toFixed(1)} MPa vs ${m.crss} MPa), aunque muy cerca del límite.`
          : `Fluencia evitada por poco: m_max = ${best.m.toFixed(4)}, τ_R = ${best.tauR.toFixed(2)} MPa ≤ ${m.crss} MPa.`;
      AF.Audio.playSuccess();
    }

    global.requestAnimationFrame(() => {
      bar.style.width = `${valPct.toFixed(1)}%`;
    });
    document.getElementById('g1-tau-val').textContent = `${best.tauR.toFixed(1)} MPa`;
    document.getElementById('g1-crss-val').textContent = `${m.crss.toFixed(1)} MPa`;
    document.getElementById('g1-verdict-title').textContent = title;
    document.getElementById('g1-verdict-title').className = `font-bold text-sm ${
      stars === 3 ? 'text-emerald-300' : stars === 2 ? 'text-amber-300' : 'text-rose-300'
    }`;
    document.getElementById('g1-stars-result').innerHTML = renderStars(stars);
    document.getElementById('g1-verdict-desc').textContent = desc;
    feedback.classList.remove('hidden');

    if (stars > AF.state.games.g1Best) {
      AF.state.games.g1Best = stars;
      document.getElementById('g1-best-stars').innerHTML = renderStars(stars);
      updateTotalStars();
    }
  }

  // -------------------- Minijuego 2: Maestro del Horno --------------------
  function renderGame2Order() {
    const { mode, target, tol, maxTime } = AF.state.games.g2Order;
    const isNitr = mode === 'nitruracion';
    document.getElementById('g2-order-header').textContent = isNitr
      ? '📋 Nitruración Fe-α (C₀=0.01% N, Cs=0.60% N, umbral 0.25% N)'
      : '📋 Cementación Fe-γ (C₀=0.15% C, Cs=1.00% C, umbral 0.40% C)';
    document.getElementById('g2-target-text').textContent = `${target.toFixed(2)} mm ± ${tol.toFixed(2)} mm`;
    document.getElementById('g2-maxtime-text').textContent = `${maxTime.toFixed(1)} h`;

    const sT = document.getElementById('g2-slider-t');
    if (isNitr) {
      sT.min = 480;
      sT.max = 580;
      sT.value = 530;
      document.getElementById('g2-t-min').textContent = '480 °C';
      document.getElementById('g2-t-mid').textContent = '530 °C';
      document.getElementById('g2-t-max').textContent = '580 °C';
    } else {
      sT.min = 850;
      sT.max = 1000;
      sT.value = 910;
      document.getElementById('g2-t-min').textContent = '850 °C';
      document.getElementById('g2-t-mid').textContent = '925 °C';
      document.getElementById('g2-t-max').textContent = '1000 °C';
    }
    document.getElementById('g2-val-temp').textContent = sT.value;

    const maxScale = 1.4;
    const leftPct = Math.max(0, ((target - tol) / maxScale) * 100);
    const widthPct = Math.min(100 - leftPct, ((2 * tol) / maxScale) * 100);
    const centerPct = (target / maxScale) * 100;

    document.getElementById('g2-target-band').style.left = `${leftPct.toFixed(1)}%`;
    document.getElementById('g2-target-band').style.width = `${widthPct.toFixed(1)}%`;
    document.getElementById('g2-target-center').style.left = `${centerPct.toFixed(1)}%`;
    document.getElementById('g2-result-marker').style.opacity = '0';
    document.getElementById('g2-depth-readout').textContent = 'Sin hornear';
    document.getElementById('g2-feedback').classList.add('hidden');
  }

  function generateNewFurnaceOrder() {
    const isNitr = Math.random() < 0.4;
    if (isNitr) {
      AF.state.games.g2Order = {
        mode: 'nitruracion',
        target: Number((0.28 + Math.random() * 0.24).toFixed(2)),
        tol: 0.06,
        maxTime: Number((6 + Math.floor(Math.random() * 5)).toFixed(1))
      };
    } else {
      AF.state.games.g2Order = {
        mode: 'cementacion',
        target: Number((0.48 + Math.random() * 0.44).toFixed(2)),
        tol: 0.08,
        maxTime: Number((6 + Math.floor(Math.random() * 5)).toFixed(1))
      };
    }
    renderGame2Order();
  }

  function runGame2() {
    const order = AF.state.games.g2Order;
    const mechs = AF.state.data.mecanismos_difusion || [];
    const mech =
      order.mode === 'nitruracion'
        ? mechs.find(m => m.id === 'N_en_Fe_alpha') || mechs[1]
        : mechs[0];

    const T = Number(document.getElementById('g2-slider-t').value);
    const t = Number(document.getElementById('g2-slider-time').value);
    const res =
      order.mode === 'nitruracion'
        ? P.computeCaseDepth(AF.state.data, mech, T, t, 0.6, 0.01, 0.25)
        : P.computeCaseDepth(AF.state.data, mech, T, t, 1.0, 0.15, 0.4);

    const err = Math.abs(res.depth - order.target);
    const overTime = t > order.maxTime;
    const marker = document.getElementById('g2-result-marker');
    const pct = Math.min(98, Math.max(2, (res.depth / 1.4) * 100));
    marker.style.opacity = '1';
    marker.style.left = `${pct.toFixed(1)}%`;

    document.getElementById('g2-depth-readout').textContent = `Logrado: ${res.depth.toFixed(2)} mm en ${t.toFixed(1)} h`;

    let stars = 1;
    let title = '';
    let desc = '';

    if (!overTime && err <= order.tol * 0.5) {
      stars = 3;
      marker.className = 'absolute top-1 bottom-1 w-3 -ml-1.5 rounded-full bg-emerald-400 shadow-[0_0_12px_#10B981] transition-all duration-700 ease-out';
      title = '¡Precisión de Maestro Metalúrgico!';
      desc = `Capa exacta de ${res.depth.toFixed(2)} mm (error de solo ${err.toFixed(2)} mm) dentro del límite de ${order.maxTime.toFixed(1)} h.`;
      AF.Audio.playSuccess();
    } else if (!overTime && err <= order.tol) {
      stars = 2;
      marker.className = 'absolute top-1 bottom-1 w-3 -ml-1.5 rounded-full bg-sky-400 shadow-[0_0_12px_#38BDF8] transition-all duration-700 ease-out';
      title = '¡Pieza aprobada en control de calidad!';
      desc = `Quedó dentro de tolerancia (${res.depth.toFixed(2)} mm vs objetivo ${order.target.toFixed(2)} mm). Un ajuste fino de ±10 °C te dará 3★.`;
      AF.Audio.playSuccess();
    } else {
      stars = 1;
      marker.className = 'absolute top-1 bottom-1 w-3 -ml-1.5 rounded-full bg-rose-500 shadow-[0_0_12px_#F43F5E] transition-all duration-700 ease-out';
      if (overTime) {
        title = 'Excediste el tiempo máximo de horno';
        desc = `Usaste ${t.toFixed(1)} h (límite ${order.maxTime.toFixed(1)} h). Sube la temperatura para acelerar Arrhenius.`;
      } else if (res.depth < order.target - order.tol) {
        title = 'Coraza demasiado delgada';
        desc = `Alcanzaste ${res.depth.toFixed(2)} mm y necesitabas al menos ${(order.target - order.tol).toFixed(2)} mm.`;
      } else {
        title = 'Coraza demasiado profunda';
        desc = `Llegaste a ${res.depth.toFixed(2)} mm (máximo ${(order.target + order.tol).toFixed(2)} mm). Reduce temperatura o tiempo.`;
      }
      AF.Audio.playFail();
    }

    document.getElementById('g2-verdict-title').textContent = title;
    document.getElementById('g2-verdict-title').className = `font-bold text-sm ${
      stars === 3 ? 'text-emerald-300' : stars === 2 ? 'text-sky-300' : 'text-rose-300'
    }`;
    document.getElementById('g2-stars-result').innerHTML = renderStars(stars);
    document.getElementById('g2-verdict-desc').textContent = desc;
    document.getElementById('g2-feedback').classList.remove('hidden');

    if (stars > AF.state.games.g2Best) {
      AF.state.games.g2Best = stars;
      document.getElementById('g2-best-stars').innerHTML = renderStars(stars);
      updateTotalStars();
    }
  }

  // -------------------- Minijuego 3: Arquitecto de Aleaciones --------------------
  function renderGame3Challenge() {
    const ch = ALLOY_CHALLENGES[AF.state.games.g3Index];
    const elements = AF.state.data.elementos || [];
    const solv = elements.find(e => e.simbolo === ch.solvent);

    document.getElementById('g3-solvent-badge').textContent = `Matriz: ${solv.simbolo} (${solv.estructura}, r=${solv.radio_atomico_nm} nm, χ=${solv.electronegatividad})`;
    document.getElementById('g3-prompt').textContent = ch.prompt;
    document.getElementById('g3-feedback').classList.add('hidden');

    const optWrap = document.getElementById('g3-options');
    optWrap.innerHTML = ch.options
      .map(sym => {
        const el = elements.find(e => e.simbolo === sym);
        return `
          <button type="button" data-g3-opt="${sym}" class="g3-opt-btn p-3 rounded-xl border border-[#1E293B] bg-[#0F172A] hover:border-violet-400/60 text-left transition">
            <div class="font-mono font-extrabold text-sm text-[#F1F5F9]">${el.simbolo} <span class="text-xs font-normal text-slate-400">(${el.nombre})</span></div>
            <div class="text-[10px] font-mono text-slate-400 mt-1">${el.estructura} · r=${el.radio_atomico_nm} · χ=${el.electronegatividad}</div>
          </button>
        `;
      })
      .join('');

    optWrap.querySelectorAll('.g3-opt-btn').forEach(btn => {
      btn.addEventListener('click', () => evaluateGame3(btn.dataset.g3Opt));
    });
  }

  function evaluateGame3(choiceSym) {
    const ch = ALLOY_CHALLENGES[AF.state.games.g3Index];
    const elements = AF.state.data.elementos || [];
    const solv = elements.find(e => e.simbolo === ch.solvent);
    const sol = elements.find(e => e.simbolo === choiceSym);
    const res = P.evaluateHumeRothery(solv, sol);

    const correct = choiceSym === ch.bestSolute || res.mechanism === ch.expectedMech;
    const stars = choiceSym === ch.bestSolute ? 3 : correct ? 2 : 1;

    const fb = document.getElementById('g3-feedback');
    document.getElementById('g3-verdict-title').textContent =
      stars === 3 ? '¡Aleación diseñada con precisión!' : stars === 2 ? 'Aproximación válida' : 'Combinación inadecuada';
    document.getElementById('g3-verdict-title').className = `font-bold text-sm ${
      stars === 3 ? 'text-emerald-300' : stars === 2 ? 'text-sky-300' : 'text-rose-300'
    }`;
    document.getElementById('g3-stars-result').innerHTML = renderStars(stars);
    document.getElementById('g3-verdict-desc').textContent =
      AF.state.mode === 'explorador'
        ? `${solv.simbolo} + ${sol.simbolo}: ${res.titleExp}. ${res.summaryExp}`
        : `${solv.simbolo} + ${sol.simbolo} → ${res.titleEng} (Δr=${res.deltaRPct.toFixed(1)}%, Δχ=${res.deltaChi.toFixed(2)}).`;
    fb.classList.remove('hidden');

    if (stars >= 2) AF.Audio.playSuccess();
    else AF.Audio.playFail();

    if (stars > AF.state.games.g3Best) {
      AF.state.games.g3Best = stars;
      document.getElementById('g3-best-stars').innerHTML = renderStars(stars);
      updateTotalStars();
    }
  }

  // -------------------- Minijuego 4: Detective de Rayos X --------------------
  function renderGame4Mystery() {
    const m = XRD_MYSTERIES[AF.state.games.g4Index];
    const elements = AF.state.data.elementos || [];
    const el = elements.find(e => e.simbolo === m.symbol);
    if (!el) return;

    const xrd = P.computeXRD({
      structure: el.estructura,
      a_nm: el.parametro_red_nm,
      c_nm: el.c_nm || el.parametro_red_nm * 1.633,
      lambda_nm: 0.15406,
      Z: el.Z,
      crystallite_nm: 45
    });

    document.getElementById('g4-hint-text').textContent = 'Analiza el primer pico en 2θ y la secuencia de reflexiones con Cu Kα (λ = 0.15406 nm).';
    document.getElementById('g4-feedback').classList.add('hidden');
    AF.state.games.g4UsedHint = false;

    const plotEl = document.getElementById('plot-g4-xrd');
    if (plotEl && typeof Plotly !== 'undefined' && AF.state.activeTab === 'tab-juegos') {
      const topPeaks = xrd.peaks.slice(0, 6);
      Plotly.react(
        plotEl,
        [
          {
            type: 'scatter',
            mode: 'lines',
            x: xrd.xGrid,
            y: xrd.yGrid,
            line: { color: '#818CF8', width: 2.2 },
            fill: 'tozeroy',
            fillcolor: 'rgba(129, 140, 248, 0.14)',
            hovertemplate: '2θ = %{x:.2f}°<br>I = %{y:.1f}%<extra></extra>'
          }
        ],
        {
          paper_bgcolor: 'rgba(0,0,0,0)',
          plot_bgcolor: 'rgba(11,18,34,0.65)',
          margin: { l: 42, r: 12, t: 18, b: 36 },
          showlegend: false,
          font: { color: '#CBD5E1', family: 'JetBrains Mono', size: 10 },
          xaxis: { title: '2θ (°)', range: [20, 115], gridcolor: '#1E293B' },
          yaxis: { title: 'I (%)', range: [0, 112], gridcolor: '#1E293B' },
          annotations: topPeaks.slice(0, 4).map(pk => ({
            x: pk.twoTheta,
            y: Math.min(104, pk.relI + 6),
            text: `${pk.twoTheta.toFixed(1)}°`,
            showarrow: false,
            font: { color: '#38BDF8', size: 9 }
          }))
        },
        { displayModeBar: false, responsive: true }
      );
    }

    const optsWrap = document.getElementById('g4-options');
    optsWrap.innerHTML = XRD_MYSTERIES.map(item => {
      const cel = elements.find(e => e.simbolo === item.symbol);
      return `
        <button type="button" data-g4-opt="${item.symbol}" class="px-3 py-2 rounded-lg border border-[#1E293B] bg-[#0F172A] hover:border-indigo-400/60 text-xs font-mono font-semibold text-slate-200 transition">
          ${cel.simbolo} (${cel.estructura})
        </button>
      `;
    }).join('');

    optsWrap.querySelectorAll('button[data-g4-opt]').forEach(btn => {
      btn.addEventListener('click', () => evaluateGame4(btn.dataset.g4Opt));
    });
  }

  function evaluateGame4(guessSym) {
    const m = XRD_MYSTERIES[AF.state.games.g4Index];
    const elements = AF.state.data.elementos || [];
    const targetEl = elements.find(e => e.simbolo === m.symbol);
    const guessEl = elements.find(e => e.simbolo === guessSym);

    let stars = 1;
    if (guessSym === m.symbol) {
      stars = AF.state.games.g4UsedHint ? 2 : 3;
      AF.Audio.playSuccess();
    } else if (guessEl && guessEl.estructura === targetEl.estructura) {
      stars = 2;
      AF.Audio.playXrdPing();
    } else {
      stars = 1;
      AF.Audio.playFail();
    }

    const fb = document.getElementById('g4-feedback');
    document.getElementById('g4-verdict-title').textContent =
      guessSym === m.symbol
        ? `¡Identificado! Es ${targetEl.nombre} (${targetEl.simbolo})`
        : guessEl.estructura === targetEl.estructura
          ? `Acertaste la red (${targetEl.estructura}), pero no el parámetro de red`
          : `No corresponde: era ${targetEl.simbolo} (${targetEl.estructura})`;
    document.getElementById('g4-verdict-title').className = `font-bold text-sm ${
      stars === 3 ? 'text-emerald-300' : stars === 2 ? 'text-amber-300' : 'text-rose-300'
    }`;
    document.getElementById('g4-stars-result').innerHTML = renderStars(stars);
    document.getElementById('g4-verdict-desc').textContent = `${m.hint} Su estructura ${targetEl.estructura} con a = ${targetEl.parametro_red_nm} nm fija la posición exacta de sus picos de Bragg.`;
    fb.classList.remove('hidden');

    if (stars > AF.state.games.g4Best) {
      AF.state.games.g4Best = stars;
      document.getElementById('g4-best-stars').innerHTML = renderStars(stars);
      updateTotalStars();
    }
  }

  function init() {
    // Restaurar estrellas guardadas
    try {
      const saved = JSON.parse(localStorage.getItem(SCORE_KEY) || '{}');
      AF.state.games.g1Best = saved.g1 || 0;
      AF.state.games.g2Best = saved.g2 || 0;
      AF.state.games.g3Best = saved.g3 || 0;
      AF.state.games.g4Best = saved.g4 || 0;
      if (AF.state.games.g1Best) document.getElementById('g1-best-stars').innerHTML = renderStars(AF.state.games.g1Best);
      if (AF.state.games.g2Best) document.getElementById('g2-best-stars').innerHTML = renderStars(AF.state.games.g2Best);
      if (AF.state.games.g3Best) document.getElementById('g3-best-stars').innerHTML = renderStars(AF.state.games.g3Best);
      if (AF.state.games.g4Best) document.getElementById('g4-best-stars').innerHTML = renderStars(AF.state.games.g4Best);
    } catch (_) {}
    updateTotalStars();

    // Minijuego 1
    document.querySelectorAll('.g1-mission-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        AF.state.games.g1Mission = btn.dataset.mission;
        document.querySelectorAll('.g1-mission-btn').forEach(b => {
          const active = b.dataset.mission === AF.state.games.g1Mission;
          b.className = active
            ? 'g1-mission-btn text-left p-3 rounded-xl border border-sky-400 bg-sky-500/15 transition'
            : 'g1-mission-btn text-left p-3 rounded-xl border border-[#1E293B] bg-[#0F172A] hover:border-slate-600 transition';
        });
        const m = MISSIONS[AF.state.games.g1Mission];
        document.getElementById('g1-crss-val').textContent = `${m.crss.toFixed(1)} MPa`;
        document.getElementById('g1-feedback').classList.add('hidden');
        document.getElementById('g1-bar').style.width = '0%';
        document.getElementById('g1-status-tag').textContent = 'Listo para ensayar';
      });
    });

    document.querySelectorAll('.g1-ori-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        AF.state.games.g1Ori = btn.dataset.ori.split(',').map(Number);
        document.querySelectorAll('.g1-ori-btn').forEach(b => {
          const active = b === btn;
          b.className = active
            ? 'g1-ori-btn py-2.5 rounded-lg border border-sky-400 bg-sky-500/20 font-mono font-bold text-sm text-sky-200 transition'
            : 'g1-ori-btn py-2.5 rounded-lg border border-[#1E293B] bg-[#0F172A] font-mono font-bold text-sm text-slate-300 hover:border-slate-500 transition';
        });
      });
    });
    document.getElementById('btn-g1-run').addEventListener('click', runGame1);

    // Minijuego 2
    document.getElementById('g2-slider-t').addEventListener('input', e => {
      document.getElementById('g2-val-temp').textContent = e.target.value;
    });
    document.getElementById('g2-slider-time').addEventListener('input', e => {
      document.getElementById('g2-val-time').textContent = Number(e.target.value).toFixed(1);
    });
    document.getElementById('btn-g2-bake').addEventListener('click', runGame2);
    document.getElementById('btn-g2-new').addEventListener('click', generateNewFurnaceOrder);
    renderGame2Order();

    // Minijuego 3
    document.getElementById('btn-g3-next').addEventListener('click', () => {
      AF.state.games.g3Index = (AF.state.games.g3Index + 1) % ALLOY_CHALLENGES.length;
      renderGame3Challenge();
    });
    renderGame3Challenge();

    // Minijuego 4
    document.getElementById('btn-g4-new').addEventListener('click', () => {
      AF.state.games.g4Index = (AF.state.games.g4Index + 1) % XRD_MYSTERIES.length;
      renderGame4Mystery();
    });
    document.getElementById('btn-g4-hint').addEventListener('click', () => {
      AF.state.games.g4UsedHint = true;
      const m = XRD_MYSTERIES[AF.state.games.g4Index];
      document.getElementById('g4-hint-text').textContent = `Pista: ${m.hint}`;
    });

    const resetBtn = document.getElementById('btn-games-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        AF.state.games.g1Best = 0;
        AF.state.games.g2Best = 0;
        AF.state.games.g3Best = 0;
        AF.state.games.g4Best = 0;
        ['g1-best-stars', 'g2-best-stars', 'g3-best-stars', 'g4-best-stars'].forEach(id => {
          document.getElementById(id).innerHTML = renderStars(0);
        });
        updateTotalStars();
        AF.App.showToast('Marcador de desafíos reiniciado');
      });
    }
  }

  AF.Games = {
    init,
    update: () => {
      if (AF.state.activeTab === 'tab-juegos') renderGame4Mystery();
    },
    resize: () => {
      const p4 = document.getElementById('plot-g4-xrd');
      if (p4 && typeof Plotly !== 'undefined') Plotly.Plots.resize(p4);
    }
  };
})(window);
