(function (global) {
  'use strict';

  const AF = (global.AtomForge = global.AtomForge || {});
  const P = AF.Physics;

  let prevYielding = null;
  let animRunning = false;
  let animPhase = 0;
  let animTimer = null;

  function syncInputs() {
    const cs = AF.state.crystal;
    const isFCC = cs.structure === 'FCC';
    const btnFCC = document.getElementById('btn-struct-FCC');
    const btnBCC = document.getElementById('btn-struct-BCC');
    if (btnFCC) {
      btnFCC.className = isFCC
        ? 'px-3 py-2.5 rounded-lg border text-sm font-semibold transition bg-sky-500/20 border-sky-400 text-sky-200'
        : 'px-3 py-2.5 rounded-lg border text-sm font-semibold transition bg-[#0F172A] border-[#1E293B] text-slate-400 hover:border-slate-600';
    }
    if (btnBCC) {
      btnBCC.className = !isFCC
        ? 'px-3 py-2.5 rounded-lg border text-sm font-semibold transition bg-amber-500/20 border-amber-400 text-amber-200'
        : 'px-3 py-2.5 rounded-lg border text-sm font-semibold transition bg-[#0F172A] border-[#1E293B] text-slate-400 hover:border-slate-600';
    }

    document.getElementById('input-u').value = cs.uvw[0];
    document.getElementById('input-v').value = cs.uvw[1];
    document.getElementById('input-w').value = cs.uvw[2];
    document.getElementById('slider-sigma').value = cs.sigma;
    document.getElementById('val-sigma').textContent = cs.sigma;
    document.getElementById('slider-crss').value = cs.crss;
    document.getElementById('val-crss').textContent = Number(cs.crss).toFixed(1).replace(/\.0$/, '');

    const hexWrap = document.getElementById('crystal-hex-toggle-wrap');
    if (hexWrap) hexWrap.classList.toggle('hidden', !isFCC);
  }

  function renderCardsAnalogy(mMax, isYielding) {
    const svg = document.getElementById('cards-analogy-svg');
    if (!svg) return;
    const tilt = Math.min(26, Math.round(mMax * 48));
    const shift = isYielding ? 9 : 1.5;
    const strokeCol = isYielding ? '#F43F5E' : '#10B981';
    let cardsHtml = '';
    for (let i = 0; i < 5; i++) {
      const y = 52 - i * 9;
      const x = 18 + i * shift;
      const fill = i >= 3 && isYielding ? 'rgba(244,63,94,0.35)' : 'rgba(56,189,248,0.22)';
      cardsHtml += `<rect x="${x}" y="${y}" width="54" height="7" rx="2" fill="${fill}" stroke="${i >= 3 ? strokeCol : '#38BDF8'}" stroke-width="1.2" transform="rotate(${-tilt * 0.25} 60 36)" />`;
    }
    cardsHtml += `<line x1="8" y1="12" x2="${isYielding ? 34 : 24}" y2="12" stroke="#F59E0B" stroke-width="2.2" />`;
    cardsHtml += `<polygon points="${isYielding ? '34,8 42,12 34,16' : '24,8 32,12 24,16'}" fill="#F59E0B" />`;
    svg.innerHTML = cardsHtml;

    const txt = document.getElementById('cards-analogy-text');
    if (!txt) return;
    if (isYielding) {
      txt.innerHTML = '<strong>¡Las cartas resbalaron!</strong> El ángulo de empuje favoreció el deslizamiento y venció la fricción entre planos atómicos.';
    } else if (mMax < 0.30) {
      txt.innerHTML = '<strong>Ángulo muy resistente:</strong> Empujar así es como apretar la baraja casi de frente; a las cartas les cuesta muchísimo deslizarse.';
    } else {
      txt.innerHTML = '<strong>Aún resiste firme:</strong> Las cartas sienten el empuje inclinado, pero la fricción interna del metal todavía las mantiene en su sitio.';
    }
  }

  function renderSchmidBars(rows, crss, inspectedId) {
    const el = document.getElementById('plot-crystal-bars');
    if (!el || typeof Plotly === 'undefined' || AF.state.mode !== 'ingeniero') return;

    const labels = rows.map(r => `${P.fmtIdx(r.plano, '()')}${P.fmtIdx(r.direccion, '[]')}`);
    const values = rows.map(r => Number(r.tauR.toFixed(2)));
    const colors = rows.map(r => {
      if (r.id === inspectedId) return '#FBBF24';
      return r.active ? '#F43F5E' : '#38BDF8';
    });

    const traces = [
      {
        type: 'bar',
        x: labels,
        y: values,
        marker: { color: colors, opacity: 0.9 },
        hovertemplate: '<b>%{x}</b><br>τ_R = %{y:.2f} MPa<extra></extra>'
      },
      {
        type: 'scatter',
        mode: 'lines',
        name: 'τ_CRSS',
        x: [labels[0], labels[labels.length - 1]],
        y: [crss, crss],
        line: { color: '#F59E0B', width: 2, dash: 'dash' },
        hoverinfo: 'skip'
      }
    ];

    const layout = {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(11,18,34,0.6)',
      margin: { l: 48, r: 16, t: 18, b: 68 },
      showlegend: false,
      font: { color: '#CBD5E1', family: 'JetBrains Mono, monospace', size: 10 },
      xaxis: { tickangle: -35, gridcolor: '#1E293B', color: '#94A3B8' },
      yaxis: {
        title: 'τ_R (MPa)',
        gridcolor: '#1E293B',
        zerolinecolor: '#334155',
        range: [0, Math.max(crss * 1.25, Math.max(...values) * 1.15, 10)]
      },
      annotations: [
        {
          x: labels[labels.length - 1],
          y: crss,
          text: `τ_CRSS = ${crss} MPa`,
          showarrow: false,
          yshift: 10,
          xanchor: 'right',
          font: { color: '#FBBF24', size: 10 }
        }
      ]
    };

    Plotly.react(el, traces, layout, { displayModeBar: false, responsive: true });
  }

  function renderCrystal3D(structure, uvw, inspectedSys, isYielding, crss, slipScaleFactor = 1.0) {
    const c = [
      [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5],
      [-0.5, -0.5,  0.5], [0.5, -0.5,  0.5], [0.5, 0.5,  0.5], [-0.5, 0.5,  0.5]
    ];
    const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
    const wx = [];
    const wy = [];
    const wz = [];
    edges.forEach(([i, j]) => {
      wx.push(c[i][0], c[j][0], null);
      wy.push(c[i][1], c[j][1], null);
      wz.push(c[i][2], c[j][2], null);
    });

    const traces = [
      {
        type: 'scatter3d',
        mode: 'lines',
        name: 'Celda unitaria',
        x: wx,
        y: wy,
        z: wz,
        line: { color: '#475569', width: 3.2 },
        hoverinfo: 'skip'
      }
    ];

    // Enlaces opcionales al átomo central en BCC o entre esquinas cercanas
    if (AF.state.crystal.showBonds) {
      const atomsAll = P.getUnitCellAtoms(structure);
      const bx = [];
      const by = [];
      const bz = [];
      const maxDist = structure === 'FCC' ? 0.72 : 0.88;
      for (let i = 0; i < atomsAll.length; i++) {
        for (let j = i + 1; j < atomsAll.length; j++) {
          const d = P.vecNorm([
            atomsAll[i][0] - atomsAll[j][0],
            atomsAll[i][1] - atomsAll[j][1],
            atomsAll[i][2] - atomsAll[j][2]
          ]);
          if (d <= maxDist) {
            bx.push(atomsAll[i][0], atomsAll[j][0], null);
            by.push(atomsAll[i][1], atomsAll[j][1], null);
            bz.push(atomsAll[i][2], atomsAll[j][2], null);
          }
        }
      }
      traces.push({
        type: 'scatter3d',
        mode: 'lines',
        name: 'Enlaces atómicos',
        x: bx,
        y: by,
        z: bz,
        line: { color: 'rgba(148,163,184,0.22)', width: 1.5 },
        hoverinfo: 'skip'
      });
    }

    // Geometría cristalográfica exacta del plano:
    // FCC {111}: d = 0.5 * sign(nx+ny+nz || 1) -> triángulo equilátero compacto (o sección hexagonal d=0 opcional)
    // BCC {110}: d = 0 -> rectángulo diagonal por esquinas y átomo central
    const nVec = inspectedSys.plano;
    const planeD =
      structure === 'FCC'
        ? AF.state.crystal.fccSection === 'hex'
          ? 0
          : 0.5 * Math.sign(nVec[0] + nVec[1] + nVec[2] || 1)
        : 0;

    const { vertices: poly, centroid: planeCenter } = P.getPlaneCubePolygon(nVec, planeD);
    const atoms = P.getUnitCellAtoms(structure);
    const sHat = inspectedSys.direccion.map(v => v / P.vecNorm(inspectedSys.direccion));
    const nHat = nVec.map(v => v / P.vecNorm(nVec));

    const sysYields = inspectedSys.tauR > crss;
    const baseSlip = sysYields
      ? Math.min(0.28, 0.10 + 0.18 * ((inspectedSys.tauR - crss) / Math.max(crss, 10)))
      : animRunning
        ? 0.025
        : 0;
    const slipMag = baseSlip * slipScaleFactor;

    const fixedX = [], fixedY = [], fixedZ = [];
    const onPlaneX = [], onPlaneY = [], onPlaneZ = [];
    const movedX = [], movedY = [], movedZ = [];
    const ghostX = [], ghostY = [], ghostZ = [];
    const trailX = [], trailY = [], trailZ = [];

    const EPS = 1e-6;
    atoms.forEach(a => {
      const signedVal = P.vecDot(nVec, a) - planeD;
      const isOnOrAbove = signedVal >= -EPS;
      const isOnPlane = Math.abs(signedVal) < EPS;

      if ((sysYields || animRunning) && slipMag > 0.002 && isOnOrAbove) {
        const m = [a[0] + sHat[0] * slipMag, a[1] + sHat[1] * slipMag, a[2] + sHat[2] * slipMag];
        movedX.push(m[0]); movedY.push(m[1]); movedZ.push(m[2]);
        ghostX.push(a[0]); ghostY.push(a[1]); ghostZ.push(a[2]);
        trailX.push(a[0], m[0], null);
        trailY.push(a[1], m[1], null);
        trailZ.push(a[2], m[2], null);
      } else if (!sysYields && isOnPlane) {
        onPlaneX.push(a[0]); onPlaneY.push(a[1]); onPlaneZ.push(a[2]);
      } else {
        fixedX.push(a[0]); fixedY.push(a[1]); fixedZ.push(a[2]);
      }
    });

    traces.push({
      type: 'scatter3d',
      mode: 'markers',
      name: 'Átomos base',
      x: fixedX,
      y: fixedY,
      z: fixedZ,
      marker: {
        size: 10,
        color: '#38BDF8',
        line: { color: '#070D1A', width: 2 },
        opacity: 0.94
      },
      hovertemplate: 'Átomo fijo (n·r < d)<extra></extra>'
    });

    if (!sysYields && onPlaneX.length > 0 && !(animRunning && slipMag > 0.002)) {
      traces.push({
        type: 'scatter3d',
        mode: 'markers',
        name: 'Átomos en el plano',
        x: onPlaneX,
        y: onPlaneY,
        z: onPlaneZ,
        marker: {
          size: 11.5,
          color: '#FBBF24',
          line: { color: '#FEF3C7', width: 2 },
          opacity: 1
        },
        hovertemplate: 'Átomo compacto en el plano (n·r = d)<extra></extra>'
      });
    }

    if ((sysYields || animRunning) && movedX.length > 0) {
      traces.push({
        type: 'scatter3d',
        mode: 'markers',
        name: 'Posición original',
        x: ghostX,
        y: ghostY,
        z: ghostZ,
        marker: { size: 7, color: '#94A3B8', opacity: 0.36 },
        hoverinfo: 'skip'
      });
      traces.push({
        type: 'scatter3d',
        mode: 'lines',
        name: 'Estela de deslizamiento',
        x: trailX,
        y: trailY,
        z: trailZ,
        line: { color: '#F59E0B', width: 3.8, dash: 'dot' },
        hoverinfo: 'skip'
      });
      traces.push({
        type: 'scatter3d',
        mode: 'markers',
        name: 'Átomos desplazados',
        x: movedX,
        y: movedY,
        z: movedZ,
        marker: {
          size: 11,
          color: sysYields ? '#F59E0B' : '#38BDF8',
          line: { color: '#FEF3C7', width: 1.8 },
          opacity: 1
        },
        hovertemplate: 'Átomo desplazado paralelamente a s (n·r ≥ d)<extra></extra>'
      });
    }

    // Plano cristalográfico sombreado con iluminación 3D
    if (poly.length >= 3) {
      const mi = [];
      const mj = [];
      const mk = [];
      for (let k = 1; k < poly.length - 1; k++) {
        mi.push(0);
        mj.push(k);
        mk.push(k + 1);
      }
      traces.push({
        type: 'mesh3d',
        name: `Plano ${P.fmtIdx(inspectedSys.plano, '()')}`,
        x: poly.map(p => p[0]),
        y: poly.map(p => p[1]),
        z: poly.map(p => p[2]),
        i: mi,
        j: mj,
        k: mk,
        color: sysYields ? '#F43F5E' : '#F59E0B',
        opacity: sysYields ? 0.44 : 0.32,
        flatshading: false,
        lighting: { ambient: 0.65, diffuse: 0.75, specular: 0.45, roughness: 0.35 },
        lightposition: { x: 1.8, y: 1.6, z: 2.2 },
        hoverinfo: 'name'
      });

      const bx = [...poly.map(p => p[0]), poly[0][0]];
      const by = [...poly.map(p => p[1]), poly[0][1]];
      const bz = [...poly.map(p => p[2]), poly[0][2]];
      traces.push({
        type: 'scatter3d',
        mode: 'lines',
        x: bx,
        y: by,
        z: bz,
        line: { color: sysYields ? '#FB7185' : '#FBBF24', width: 4.5 },
        hoverinfo: 'skip',
        showlegend: false
      });
    }

    // Vector dirección de deslizamiento s + cono 3D
    const sLen = structure === 'FCC' ? 0.36 : 0.44;
    const sTip = [
      planeCenter[0] + sHat[0] * sLen,
      planeCenter[1] + sHat[1] * sLen,
      planeCenter[2] + sHat[2] * sLen
    ];
    traces.push({
      type: 'scatter3d',
      mode: 'lines+text',
      name: `Dirección ${P.fmtIdx(inspectedSys.direccion, '[]')}`,
      x: [planeCenter[0] - sHat[0] * sLen, sTip[0]],
      y: [planeCenter[1] - sHat[1] * sLen, sTip[1]],
      z: [planeCenter[2] - sHat[2] * sLen, sTip[2]],
      text: ['', `s ${P.fmtIdx(inspectedSys.direccion, '[]')}`],
      textposition: 'top center',
      textfont: { color: '#34D399', size: 11, family: 'JetBrains Mono' },
      line: { color: '#10B981', width: 6.5 },
      hovertemplate: `Dirección de deslizamiento s = ${P.fmtIdx(inspectedSys.direccion, '[]')}<extra></extra>`
    });
    traces.push({
      type: 'cone',
      x: [sTip[0]],
      y: [sTip[1]],
      z: [sTip[2]],
      u: [sHat[0] * 0.14],
      v: [sHat[1] * 0.14],
      w: [sHat[2] * 0.14],
      sizemode: 'absolute',
      sizeref: 0.13,
      anchor: 'tail',
      showscale: false,
      colorscale: [[0, '#10B981'], [1, '#34D399']],
      hoverinfo: 'skip'
    });

    // Vector normal al plano n (hkl) opcional
    if (AF.state.crystal.showNormal) {
      const nLen = 0.46;
      const nTip = [
        planeCenter[0] + nHat[0] * nLen,
        planeCenter[1] + nHat[1] * nLen,
        planeCenter[2] + nHat[2] * nLen
      ];
      traces.push({
        type: 'scatter3d',
        mode: 'lines+text',
        name: `Normal ${P.fmtIdx(inspectedSys.plano, '()')}`,
        x: [planeCenter[0], nTip[0]],
        y: [planeCenter[1], nTip[1]],
        z: [planeCenter[2], nTip[2]],
        text: ['', `n ${P.fmtIdx(inspectedSys.plano, '()')}`],
        textposition: 'top center',
        textfont: { color: '#FCD34D', size: 11, family: 'JetBrains Mono' },
        line: { color: '#F59E0B', width: 4.5, dash: 'dash' },
        hovertemplate: `Normal del plano φ = ${inspectedSys.phiDeg.toFixed(1)}°<extra></extra>`
      });
      traces.push({
        type: 'cone',
        x: [nTip[0]],
        y: [nTip[1]],
        z: [nTip[2]],
        u: [nHat[0] * 0.12],
        v: [nHat[1] * 0.12],
        w: [nHat[2] * 0.12],
        sizemode: 'absolute',
        sizeref: 0.11,
        anchor: 'tail',
        showscale: false,
        colorscale: [[0, '#F59E0B'], [1, '#FCD34D']],
        hoverinfo: 'skip'
      });
    }

    // Vector Fuerza Aplicada [u v w] + cono 3D
    const fHat = uvw.map(v => v / P.vecNorm(uvw));
    const fTip = [fHat[0] * 0.74, fHat[1] * 0.74, fHat[2] * 0.74];
    traces.push({
      type: 'scatter3d',
      mode: 'lines+text',
      name: `Fuerza ${P.fmtIdx(uvw, '[]')}`,
      x: [-fHat[0] * 0.74, fTip[0]],
      y: [-fHat[1] * 0.74, fTip[1]],
      z: [-fHat[2] * 0.74, fTip[2]],
      text: ['', `F ${P.fmtIdx(uvw, '[]')}`],
      textposition: 'top center',
      textfont: { color: '#FB7185', size: 12, family: 'JetBrains Mono' },
      line: { color: '#F43F5E', width: 7 },
      hovertemplate: `Eje de fuerza ${P.fmtIdx(uvw, '[]')}<extra></extra>`
    });
    traces.push({
      type: 'cone',
      x: [fTip[0]],
      y: [fTip[1]],
      z: [fTip[2]],
      u: [fHat[0] * 0.16],
      v: [fHat[1] * 0.16],
      w: [fHat[2] * 0.16],
      sizemode: 'absolute',
      sizeref: 0.15,
      anchor: 'tail',
      showscale: false,
      colorscale: [[0, '#F43F5E'], [1, '#FB7185']],
      hoverinfo: 'skip'
    });

    const layout = {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(11,18,34,0.65)',
      margin: { l: 0, r: 0, t: 8, b: 0 },
      showlegend: false,
      uirevision: 'crystal-cam-v1',
      font: { color: '#CBD5E1', family: 'Inter, sans-serif' },
      scene: {
        bgcolor: 'rgba(11,18,34,0.65)',
        aspectmode: 'cube',
        camera: { eye: { x: 1.55, y: 1.45, z: 1.15 } },
        xaxis: {
          title: 'X [100]',
          range: [-0.92, 0.92],
          color: '#CBD5E1',
          gridcolor: '#1E293B',
          zerolinecolor: '#334155',
          showbackground: true,
          backgroundcolor: 'rgba(7,13,26,0.65)',
          tickfont: { size: 10, color: '#94A3B8' }
        },
        yaxis: {
          title: 'Y [010]',
          range: [-0.92, 0.92],
          color: '#CBD5E1',
          gridcolor: '#1E293B',
          zerolinecolor: '#334155',
          showbackground: true,
          backgroundcolor: 'rgba(7,13,26,0.65)',
          tickfont: { size: 10, color: '#94A3B8' }
        },
        zaxis: {
          title: 'Z [001]',
          range: [-0.92, 0.92],
          color: '#CBD5E1',
          gridcolor: '#1E293B',
          zerolinecolor: '#334155',
          showbackground: true,
          backgroundcolor: 'rgba(7,13,26,0.65)',
          tickfont: { size: 10, color: '#94A3B8' }
        }
      }
    };

    Plotly.react('plot-crystal-3d', traces, layout, { displayModeBar: false, responsive: true });
  }

  function setCameraPreset(mode) {
    const plotEl = document.getElementById('plot-crystal-3d');
    if (!plotEl || typeof Plotly === 'undefined') return;
    let eye = { x: 1.55, y: 1.45, z: 1.15 };
    if (mode === '100') eye = { x: 2.35, y: 0.15, z: 0.15 };
    else if (mode === '111') eye = { x: 1.38, y: 1.38, z: 1.38 };
    else if (mode === 'plane') {
      const rows = P.computeSchmid(AF.state.data, AF.state.crystal.structure, AF.state.crystal.uvw, AF.state.crystal.sigma, AF.state.crystal.crss);
      const sys = rows[AF.state.crystal.selectedSysIndex] || rows[0];
      if (sys) {
        const n = sys.plano;
        const nn = P.vecNorm(n) || 1;
        eye = { x: (n[0] / nn) * 2.25 + 0.15, y: (n[1] / nn) * 2.25 + 0.1, z: (n[2] / nn) * 2.25 + 0.1 };
      }
    }
    Plotly.relayout(plotEl, { 'scene.camera.eye': eye });
  }

  function update(slipScaleFactor = 1.0, silentAudio = false) {
    const cs = AF.state.crystal;
    const fNorm = P.vecNorm(cs.uvw);
    const warn = document.getElementById('dir-warning');
    if (fNorm < 1e-9) {
      if (warn) warn.classList.remove('hidden');
      return;
    }
    if (warn) warn.classList.add('hidden');

    const rows = P.computeSchmid(AF.state.data, cs.structure, cs.uvw, cs.sigma, cs.crss);
    if (!rows.length) return;
    if (cs.selectedSysIndex >= rows.length) cs.selectedSysIndex = 0;

    const best = rows[0];
    const inspected = rows[cs.selectedSysIndex] || best;
    const isYielding = best.tauR > cs.crss;
    const ratio = cs.crss > 0 ? best.tauR / cs.crss : 0;

    // Audio en flanco ascendente de fluencia
    if (!silentAudio && prevYielding === false && isYielding === true) {
      AF.Audio.playSlip();
    }
    prevYielding = isYielding;

    // Explorador
    const badgeExp = document.getElementById('slip-badge-exp');
    const barFill = document.getElementById('slip-bar-fill');
    const limitMarker = document.getElementById('slip-bar-limit-marker');
    const verdictExp = document.getElementById('slip-exp-verdict');

    document.getElementById('slip-exp-current').textContent = best.tauR.toFixed(1);
    document.getElementById('slip-exp-limit').textContent = Number(cs.crss).toFixed(1);

    const pct = Math.min(100, (ratio / 1.5) * 100);
    limitMarker.style.left = '66.7%';
    barFill.style.width = `${pct.toFixed(1)}%`;

    if (isYielding) {
      badgeExp.textContent = '🔴 ¡EL METAL CEDE!';
      badgeExp.className = 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40';
      barFill.className = 'h-full rounded-full transition-all duration-300 bg-gradient-to-r from-amber-500 to-rose-500';
      verdictExp.innerHTML = `<strong class="text-rose-300">Deformación permanente activa:</strong> El empuje de corte (${best.tauR.toFixed(1)} MPa) superó el límite del cristal (${cs.crss} MPa). Los átomos sobre el plano naranja están resbalando.`;
    } else if (ratio >= 0.8) {
      badgeExp.textContent = '🟡 AL LÍMITE';
      badgeExp.className = 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40';
      barFill.className = 'h-full rounded-full transition-all duration-300 bg-gradient-to-r from-emerald-400 to-amber-400';
      verdictExp.innerHTML = `<strong class="text-amber-300">Zona de alerta:</strong> El cristal aguanta por poco (${Math.round(ratio * 100)}% de su límite). Un pequeño aumento de carga activará el deslizamiento.`;
    } else {
      badgeExp.textContent = '🟢 RESISTE FIRME';
      badgeExp.className = 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
      barFill.className = 'h-full rounded-full transition-all duration-300 bg-gradient-to-r from-sky-400 to-emerald-400';
      verdictExp.innerHTML = `<strong class="text-emerald-300">Zona elástica segura:</strong> El empuje interno es menor al límite del metal (${Math.round(ratio * 100)}%). Si sueltas la fuerza, los átomos vuelven a su lugar.`;
    }
    renderCardsAnalogy(best.m, isYielding);

    // Ingeniero
    const badgeEng = document.getElementById('slip-badge-eng');
    badgeEng.textContent = isYielding ? 'FLUENCIA (τ_R > τ_CRSS)' : 'ELÁSTICO (τ_R ≤ τ_CRSS)';
    badgeEng.className = isYieldsClass(isYielding);

    document.getElementById('eng-active-sys').textContent = `${P.fmtIdx(inspected.plano, '()')}${P.fmtIdx(inspected.direccion, '[]')}`;
    document.getElementById('eng-cosphi').textContent = `${inspected.cosPhi.toFixed(4)} (${inspected.phiDeg.toFixed(1)}°)`;
    document.getElementById('eng-coslam').textContent = `${inspected.cosLam.toFixed(4)} (${inspected.lamDeg.toFixed(1)}°)`;
    document.getElementById('eng-mmax').textContent = inspected.m.toFixed(4);
    document.getElementById('eng-taur').textContent = inspected.tauR.toFixed(2);
    document.getElementById('table-struct-label').textContent = `${cs.structure} ${cs.structure === 'FCC' ? '{111}<110>' : '{110}<111>'}`;

    const resetSysBtn = document.getElementById('btn-crystal-reset-sys');
    if (resetSysBtn) {
      resetSysBtn.classList.toggle('hidden', cs.selectedSysIndex === 0);
    }

    const activeCount = rows.filter(r => r.active).length;
    const activeBadge = document.getElementById('crystal-active-count');
    if (activeBadge) {
      activeBadge.textContent = `${activeCount}/12 sistemas activos`;
    }

    // Tabla de los 12 sistemas (clickeable)
    const tbody = document.getElementById('schmid-table-body');
    if (tbody) {
      tbody.innerHTML = rows
        .map((r, idx) => {
          const isTop = Math.abs(r.m - best.m) < 1e-4;
          const isInspected = idx === cs.selectedSysIndex;
          const rowBg = isInspected
            ? 'bg-amber-500/15 text-amber-100 ring-1 ring-inset ring-amber-400/50'
            : r.active
              ? 'bg-rose-500/10 text-rose-100'
              : isTop
                ? 'bg-sky-500/10 text-sky-100'
                : 'text-slate-300';
          const statusBadge = r.active
            ? '<span class="px-2 py-0.5 rounded bg-rose-500/25 text-rose-300 text-[10px] font-bold">DESLIZA</span>'
            : isTop
              ? '<span class="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10px]">MÁX m</span>'
              : '<span class="text-slate-500 text-[10px]">Inactivo</span>';
          return `
            <tr data-sys-idx="${idx}" class="${rowBg} hover:bg-slate-800/70 transition cursor-pointer" title="Clic para inspeccionar este sistema en 3D">
              <td class="py-1.5 px-2 text-slate-400">${r.id}</td>
              <td class="py-1.5 px-2 font-semibold">${P.fmtIdx(r.plano, '()')}</td>
              <td class="py-1.5 px-2 font-semibold">${P.fmtIdx(r.direccion, '[]')}</td>
              <td class="py-1.5 px-2 text-right">${r.cosPhi.toFixed(4)}</td>
              <td class="py-1.5 px-2 text-right">${r.cosLam.toFixed(4)}</td>
              <td class="py-1.5 px-2 text-right font-bold ${isTop ? 'text-sky-300' : ''}">${r.m.toFixed(4)}</td>
              <td class="py-1.5 px-2 text-right font-bold ${r.active ? 'text-rose-300' : 'text-amber-300'}">${r.tauR.toFixed(2)}</td>
              <td class="py-1.5 px-2 text-center">${statusBadge}</td>
            </tr>
          `;
        })
        .join('');

      tbody.querySelectorAll('tr[data-sys-idx]').forEach(tr => {
        tr.addEventListener('click', () => {
          cs.selectedSysIndex = Number(tr.dataset.sysIdx);
          update(1.0, true);
        });
      });
    }

    if (AF.state.activeTab === 'tab-crystal') {
      renderCrystal3D(cs.structure, cs.uvw, inspected, isYielding, cs.crss, slipScaleFactor);
      renderSchmidBars(rows, cs.crss, inspected.id);
    }
  }

  function isYieldsClass(isYielding) {
    return isYielding
      ? 'px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40'
      : 'px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
  }

  function toggleAnimation() {
    animRunning = !animRunning;
    const btn = document.getElementById('btn-crystal-anim');
    if (btn) {
      btn.textContent = animRunning ? '⏸ Pausar deslizamiento' : '▶ Animar deslizamiento';
      btn.className = animRunning
        ? 'px-3 py-1.5 rounded-lg bg-amber-500 text-[#070D1A] font-bold text-xs transition shadow-md shadow-amber-500/25'
        : 'px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 border border-[#334155] text-sky-300 font-semibold text-xs transition';
    }
    if (animRunning) {
      if (animTimer) clearInterval(animTimer);
      animTimer = setInterval(() => {
        if (!animRunning || AF.state.activeTab !== 'tab-crystal') return;
        animPhase += 0.28;
        const factor = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(animPhase));
        update(factor, true);
      }, 130);
    } else {
      if (animTimer) {
        clearInterval(animTimer);
        animTimer = null;
      }
      update(1.0, true);
    }
  }

  function init() {
    const selPreset = document.getElementById('select-preset-dir');
    if (selPreset) {
      (AF.state.data.direcciones_preset || []).forEach((d, idx) => {
        const opt = document.createElement('option');
        opt.value = idx;
        opt.textContent = d.etiqueta;
        if (d.uvw.join(',') === '3,2,1') opt.selected = true;
        selPreset.appendChild(opt);
      });
      selPreset.addEventListener('change', e => {
        const preset = AF.state.data.direcciones_preset[Number(e.target.value)];
        if (preset) {
          AF.state.crystal.uvw = [...preset.uvw];
          AF.state.crystal.selectedSysIndex = 0;
          syncInputs();
          update();
        }
      });
    }

    document.getElementById('btn-struct-FCC').addEventListener('click', () => {
      AF.state.crystal.structure = 'FCC';
      AF.state.crystal.selectedSysIndex = 0;
      syncInputs();
      update();
    });
    document.getElementById('btn-struct-BCC').addEventListener('click', () => {
      AF.state.crystal.structure = 'BCC';
      AF.state.crystal.selectedSysIndex = 0;
      syncInputs();
      update();
    });

    ['input-u', 'input-v', 'input-w'].forEach((id, i) => {
      document.getElementById(id).addEventListener('input', e => {
        AF.state.crystal.uvw[i] = Number(e.target.value) || 0;
        AF.state.crystal.selectedSysIndex = 0;
        update();
      });
    });

    document.getElementById('slider-sigma').addEventListener('input', e => {
      AF.state.crystal.sigma = Number(e.target.value);
      document.getElementById('val-sigma').textContent = AF.state.crystal.sigma;
      update();
    });

    document.getElementById('slider-crss').addEventListener('input', e => {
      AF.state.crystal.crss = Number(e.target.value);
      document.getElementById('val-crss').textContent = Number(AF.state.crystal.crss)
        .toFixed(1)
        .replace(/\.0$/, '');
      update();
    });

    const chkNormal = document.getElementById('chk-crystal-normal');
    if (chkNormal) {
      chkNormal.addEventListener('change', e => {
        AF.state.crystal.showNormal = e.target.checked;
        update(1.0, true);
      });
    }

    const chkBonds = document.getElementById('chk-crystal-bonds');
    if (chkBonds) {
      chkBonds.addEventListener('change', e => {
        AF.state.crystal.showBonds = e.target.checked;
        update(1.0, true);
      });
    }

    const selFccSection = document.getElementById('select-fcc-plane-mode');
    if (selFccSection) {
      selFccSection.addEventListener('change', e => {
        AF.state.crystal.fccSection = e.target.value;
        update(1.0, true);
      });
    }

    const btnAnim = document.getElementById('btn-crystal-anim');
    if (btnAnim) btnAnim.addEventListener('click', toggleAnimation);

    const btnResetSys = document.getElementById('btn-crystal-reset-sys');
    if (btnResetSys) {
      btnResetSys.addEventListener('click', () => {
        AF.state.crystal.selectedSysIndex = 0;
        update(1.0, true);
      });
    }

    document.querySelectorAll('.crystal-cam-btn').forEach(btn => {
      btn.addEventListener('click', () => setCameraPreset(btn.dataset.cam));
    });

    syncInputs();
  }

  AF.Crystal = {
    init,
    syncInputs,
    update: () => update(1.0, true),
    resize: () => {
      const p3 = document.getElementById('plot-crystal-3d');
      const pb = document.getElementById('plot-crystal-bars');
      if (p3 && typeof Plotly !== 'undefined') Plotly.Plots.resize(p3);
      if (pb && typeof Plotly !== 'undefined' && AF.state.mode === 'ingeniero') Plotly.Plots.resize(pb);
    }
  };
})(window);
