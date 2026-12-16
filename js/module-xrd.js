(function (global) {
  'use strict';

  const AF = (global.AtomForge = global.AtomForge || {});
  const P = AF.Physics;

  let braggWavePhase = 0;
  let lastResult = null;

  function getCrystalElements() {
    return ((AF.state.data && AF.state.data.elementos) || []).filter(
      el => el.estructura !== 'Intersticial' && el.parametro_red_nm != null
    );
  }

  function getSources() {
    return (AF.state.data && AF.state.data.fuentes_xrd) || [{ id: 'CuKa', nombre: 'Cu Kα', lambda_nm: 0.15406 }];
  }

  function selectElement(symbol) {
    const el = getCrystalElements().find(e => e.simbolo === symbol) || getCrystalElements()[0];
    if (!el) return;
    AF.state.xrd.symbol = el.simbolo;
    AF.state.xrd.structure = el.estructura;
    AF.state.xrd.a_nm = el.parametro_red_nm;
    AF.state.xrd.c_nm = el.c_nm || el.parametro_red_nm * 1.633;
    AF.state.xrd.Z = el.Z;
    AF.state.xrd.selectedPeakIndex = 0;
    syncInputs();
    update();
  }

  function syncInputs() {
    const xr = AF.state.xrd;
    document.getElementById('select-xrd-element').value = xr.symbol;
    document.getElementById('select-xrd-source').value = xr.sourceId;
    document.getElementById('slider-xrd-a').value = xr.a_nm;
    document.getElementById('val-xrd-a').textContent = Number(xr.a_nm).toFixed(4);
    document.getElementById('slider-xrd-d').value = xr.crystallite_nm;
    document.getElementById('val-xrd-d').textContent = `${xr.crystallite_nm} nm`;

    const cWrap = document.getElementById('xrd-c-wrap');
    if (cWrap) {
      cWrap.classList.toggle('hidden', xr.structure !== 'HCP');
      if (xr.structure === 'HCP') {
        document.getElementById('slider-xrd-c').value = xr.c_nm;
        document.getElementById('val-xrd-c').textContent = Number(xr.c_nm).toFixed(4);
      }
    }
  }

  function renderXRDPlot(res, selectedPeak) {
    const el = document.getElementById('plot-xrd');
    if (!el || typeof Plotly === 'undefined') return;

    const traces = [
      {
        type: 'scatter',
        mode: 'lines',
        name: 'Perfil XRD',
        x: res.xGrid,
        y: res.yGrid,
        line: { color: '#818CF8', width: 2.5 },
        fill: 'tozeroy',
        fillcolor: 'rgba(129, 140, 248, 0.14)',
        hovertemplate: '2θ = %{x:.2f}°<br>Intensidad = %{y:.1f}%<extra></extra>'
      },
      {
        type: 'scatter',
        mode: 'markers',
        name: 'Picos permitidos',
        x: res.peaks.map(p => p.twoTheta),
        y: res.peaks.map(p => Math.min(100, p.relI + 1.5)),
        customdata: res.peaks.map((_, idx) => idx),
        marker: {
          size: res.peaks.map((p, idx) => (selectedPeak && idx === AF.state.xrd.selectedPeakIndex ? 11 : 7)),
          color: res.peaks.map((p, idx) => (selectedPeak && idx === AF.state.xrd.selectedPeakIndex ? '#F59E0B' : '#38BDF8')),
          symbol: 'triangle-down'
        },
        hovertemplate: res.peaks.map(
          p => `<b>${p.label}</b><br>2θ = ${p.twoTheta.toFixed(2)}°<br>d = ${p.d_nm.toFixed(4)} nm<br>I = ${p.relI.toFixed(1)}%<extra></extra>`
        )
      }
    ];

    // Etiquetar hasta los 7 picos más intensos con separación mínima en 2θ para evitar solape
    const sortedByI = [...res.peaks].sort((a, b) => b.relI - a.relI);
    const labeled = [];
    sortedByI.forEach(pk => {
      if (labeled.length >= 8) return;
      if (labeled.some(prev => Math.abs(prev.twoTheta - pk.twoTheta) < 5.2)) return;
      labeled.push(pk);
    });

    const annotations = labeled.map(pk => ({
      x: pk.twoTheta,
      y: Math.min(104, pk.relI + 5),
      text: pk.label,
      showarrow: false,
      font: {
        color: selectedPeak && pk.label === selectedPeak.label ? '#FCD34D' : '#CBD5E1',
        size: 10,
        family: 'JetBrains Mono'
      }
    }));

    const layout = {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(11,18,34,0.65)',
      margin: { l: 52, r: 16, t: 24, b: 44 },
      showlegend: false,
      font: { color: '#CBD5E1', family: 'Inter, sans-serif', size: 11 },
      xaxis: {
        title: 'Ángulo de difracción 2θ (°)',
        range: [15, 120],
        gridcolor: '#1E293B',
        zerolinecolor: '#334155',
        color: '#CBD5E1'
      },
      yaxis: {
        title: 'Intensidad relativa I (%)',
        range: [0, 114],
        gridcolor: '#1E293B',
        zerolinecolor: '#334155',
        color: '#CBD5E1'
      },
      annotations
    };

    Plotly.react(el, traces, layout, { displayModeBar: false, responsive: true }).then(() => {
      if (el._xrdBound) return;
      el._xrdBound = true;
      el.on('plotly_click', ev => {
        const pt = ev && ev.points && ev.points[0];
        if (!pt || pt.customdata == null) return;
        AF.state.xrd.selectedPeakIndex = Number(pt.customdata);
        AF.Audio.playXrdPing();
        update();
      });
    });
  }

  function animateBraggCanvas() {
    global.requestAnimationFrame(animateBraggCanvas);
    if (AF.state.activeTab !== 'tab-xrd') return;

    const canvas = document.getElementById('xrd-bragg-canvas');
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(260, rect.width || 440);
    const h = 190;
    const dpr = global.devicePixelRatio || 1;
    if (canvas.width !== Math.round(w * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#070D1A';
    ctx.fillRect(0, 0, w, h);

    const pk = lastResult && lastResult.peaks[AF.state.xrd.selectedPeakIndex];
    const thetaDeg = pk ? pk.thetaDeg : 22;
    const thetaRad = (thetaDeg * Math.PI) / 180;
    const dVis = pk ? Math.min(44, Math.max(24, pk.d_nm * 145)) : 32;

    braggWavePhase += 0.09;

    // 3 planos atómicos horizontales separados por d_hkl
    const yTop = h * 0.56;
    const yMid = yTop + dVis;
    const yBot = yMid + dVis;
    const centerX = w * 0.5;

    [yTop, yMid].forEach((py, idx) => {
      ctx.strokeStyle = idx === 0 ? '#38BDF8' : 'rgba(56, 189, 248, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(28, py);
      ctx.lineTo(w - 28, py);
      ctx.stroke();

      for (let ax = 44; ax <= w - 44; ax += 28) {
        ctx.beginPath();
        ctx.arc(ax, py, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = idx === 0 ? '#38BDF8' : '#1E3A5F';
        ctx.fill();
        ctx.strokeStyle = '#7DD3FC';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    });

    // Haces incidentes y reflejados con ángulo θ respecto a la horizontal
    const rayLen = 115;
    const dx = Math.cos(thetaRad) * rayLen;
    const dy = Math.sin(thetaRad) * rayLen;

    function drawWaveRay(x1, y1, x2, y2, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Onda sinusoidal superpuesta
      const len = Math.hypot(x2 - x1, y2 - y1);
      const ux = (x2 - x1) / len;
      const uy = (y2 - y1) / len;
      const nx = -uy;
      const ny = ux;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 1.1;
      for (let t = 0; t <= len; t += 3) {
        const amp = Math.sin(t * 0.24 - braggWavePhase) * 4;
        const px = x1 + ux * t + nx * amp;
        const py = y1 + uy * t + ny * amp;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Haz 1 en plano superior
    drawWaveRay(centerX - dx, yTop - dy, centerX, yTop, '#F59E0B');
    drawWaveRay(centerX, yTop, centerX + dx, yTop - dy, '#10B981');

    // Haz 2 en plano inferior (desfasado por 2 d sin θ)
    const shiftX = 18;
    drawWaveRay(centerX + shiftX - dx, yMid - dy, centerX + shiftX, yMid, 'rgba(245,158,11,0.7)');
    drawWaveRay(centerX + shiftX, yMid, centerX + shiftX + dx, yMid - dy, 'rgba(16,185,129,0.7)');

    // Cotas de ángulo y distancia d
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    if (pk) {
      ctx.fillStyle = '#FCD34D';
      ctx.fillText(`Pico ${pk.label} · θ = ${pk.thetaDeg.toFixed(2)}° · 2θ = ${pk.twoTheta.toFixed(2)}°`, 14, 20);
      ctx.fillStyle = '#34D399';
      ctx.fillText(`d_hkl = ${pk.d_nm.toFixed(4)} nm · FWHM = ${pk.fwhmDeg.toFixed(2)}°`, 14, 36);
    }
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(`d = ${(pk ? pk.d_nm : 0.2).toFixed(4)} nm`, w - 130, (yTop + yMid) / 2 + 3);
  }

  function update() {
    const xr = AF.state.xrd;
    const sources = getSources();
    const src = sources.find(s => s.id === xr.sourceId) || sources[0];
    const isExp = AF.state.mode === 'explorador';

    const res = P.computeXRD({
      structure: xr.structure,
      a_nm: xr.a_nm,
      c_nm: xr.c_nm,
      lambda_nm: src.lambda_nm,
      Z: xr.Z,
      crystallite_nm: xr.crystallite_nm
    });
    lastResult = res;

    if (xr.selectedPeakIndex >= res.peaks.length) xr.selectedPeakIndex = 0;
    const selectedPeak = res.peaks[xr.selectedPeakIndex] || res.peaks[0];

    document.getElementById('xrd-struct-badge').textContent = `${xr.symbol} · ${xr.structure}`;
    document.getElementById('xrd-lambda-badge').textContent = `λ = ${src.lambda_nm} nm (${src.id})`;

    // Resumen Explorador / Ingeniero
    const ruleSummary = document.getElementById('xrd-extinction-rule');
    if (ruleSummary) {
      if (xr.structure === 'FCC') {
        ruleSummary.textContent = isExp
          ? 'En FCC solo brillan los planos donde los 3 números (h, k, l) son todos pares o todos impares.'
          : 'Regla de selección FCC: h, k, l sin paridad mixta (todos pares o todos impares → |F|² = 16f²).';
      } else if (xr.structure === 'BCC') {
        ruleSummary.textContent = isExp
          ? 'En BCC solo aparecen los planos cuya suma h + k + l da un número par.'
          : 'Regla de selección BCC: h + k + l = 2n (pares → |F|² = 4f²; suma impar → extinguido).';
      } else if (xr.structure === 'Diamante') {
        ruleSummary.textContent = isExp
          ? 'El Silicio (Diamante) es tan exigente que además cancela reflexiones pares como (200).'
          : 'Diamante: todos impares (|F|² = 32f²) o todos pares con h+k+l = 4n (|F|² = 64f²). Se extingue (200).';
      } else {
        ruleSummary.textContent = isExp
          ? 'En red hexagonal HCP algunos planos con l impar desaparecen por simetría del apilamiento ABAB.'
          : 'Extinción HCP: prohibido cuando h + 2k = 3n y l es impar simultáneamente.';
      }
    }

    // Tabla de picos permitidos
    const tbody = document.getElementById('xrd-peaks-body');
    tbody.innerHTML = res.peaks
      .slice(0, 12)
      .map((p, idx) => {
        const active = idx === xr.selectedPeakIndex;
        return `
          <tr data-peak-idx="${idx}" class="${
            active ? 'bg-indigo-500/20 text-indigo-100 ring-1 ring-inset ring-indigo-400/50' : 'text-slate-300'
          } hover:bg-slate-800/70 cursor-pointer transition">
            <td class="py-1.5 px-2 font-bold ${active ? 'text-amber-300' : 'text-sky-300'}">${p.label}</td>
            <td class="py-1.5 px-2 text-right">${p.d_nm.toFixed(4)}</td>
            <td class="py-1.5 px-2 text-right font-semibold">${p.twoTheta.toFixed(2)}°</td>
            <td class="py-1.5 px-2 text-right">${p.mult}</td>
            <td class="py-1.5 px-2 text-right">${p.fwhmDeg.toFixed(2)}°</td>
            <td class="py-1.5 px-2 text-right font-bold ${p.relI > 80 ? 'text-emerald-300' : ''}">${p.relI.toFixed(1)}%</td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('tr[data-peak-idx]').forEach(tr => {
      tr.addEventListener('click', () => {
        AF.state.xrd.selectedPeakIndex = Number(tr.dataset.peakIdx);
        AF.Audio.playXrdPing();
        update();
      });
    });

    // Lista de planos extinguidos
    const forbBox = document.getElementById('xrd-forbidden-list');
    forbBox.innerHTML = res.forbidden.length
      ? res.forbidden
          .slice(0, 6)
          .map(
            f => `
          <div class="flex items-center justify-between gap-2 text-[11px] py-1 border-b border-[#1E293B]/60 last:border-0">
            <span class="font-mono font-bold text-rose-300">${f.label} <span class="text-slate-500">(${f.twoTheta.toFixed(1)}°)</span></span>
            <span class="text-slate-400 text-right">${f.reason}</span>
          </div>
        `
          )
          .join('')
      : '<div class="text-xs text-slate-400">Sin extinciones en este rango angular.</div>';

    if (AF.state.activeTab === 'tab-xrd') {
      renderXRDPlot(res, selectedPeak);
    }
  }

  function init() {
    const selEl = document.getElementById('select-xrd-element');
    getCrystalElements().forEach(el => {
      const opt = document.createElement('option');
      opt.value = el.simbolo;
      opt.textContent = `${el.simbolo} — ${el.nombre} (${el.estructura}, a=${el.parametro_red_nm} nm)`;
      selEl.appendChild(opt);
    });
    selEl.addEventListener('change', e => selectElement(e.target.value));

    const selSrc = document.getElementById('select-xrd-source');
    getSources().forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = `${s.nombre} (λ = ${s.lambda_nm} nm)`;
      selSrc.appendChild(opt);
    });
    selSrc.addEventListener('change', e => {
      AF.state.xrd.sourceId = e.target.value;
      update();
    });

    document.getElementById('slider-xrd-a').addEventListener('input', e => {
      AF.state.xrd.a_nm = Number(e.target.value);
      document.getElementById('val-xrd-a').textContent = AF.state.xrd.a_nm.toFixed(4);
      update();
    });

    document.getElementById('slider-xrd-c').addEventListener('input', e => {
      AF.state.xrd.c_nm = Number(e.target.value);
      document.getElementById('val-xrd-c').textContent = AF.state.xrd.c_nm.toFixed(4);
      update();
    });

    document.getElementById('slider-xrd-d').addEventListener('input', e => {
      AF.state.xrd.crystallite_nm = Number(e.target.value);
      document.getElementById('val-xrd-d').textContent = `${AF.state.xrd.crystallite_nm} nm`;
      update();
    });

    syncInputs();
    update();
    animateBraggCanvas();
  }

  AF.XRD = {
    init,
    selectElement,
    update,
    resize: () => {
      const px = document.getElementById('plot-xrd');
      if (px && typeof Plotly !== 'undefined') Plotly.Plots.resize(px);
    }
  };
})(window);
