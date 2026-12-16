(function (global) {
  'use strict';

  const AF = (global.AtomForge = global.AtomForge || {});
  const P = AF.Physics;

  let canvasW = 600;
  let canvasH = 240;
  let interstitials = [];
  let animTime = 0;

  function currentMech() {
    const mechs = AF.state.data.mecanismos_difusion || [];
    return mechs[AF.state.diffusion.mechIndex] || mechs[0];
  }

  function configureMechanism(idx) {
    const mechs = AF.state.data.mecanismos_difusion || [];
    if (!mechs[idx]) return;
    AF.state.diffusion.mechIndex = idx;
    const mech = mechs[idx];

    AF.state.diffusion.T_c = mech.T_default_c;
    AF.state.diffusion.time_h = mech.t_default_h || 6.0;
    AF.state.diffusion.Cs = mech.Cs_default;
    AF.state.diffusion.C0 = mech.C0_default;
    AF.state.diffusion.targetC = mech.target_default;
    AF.state.diffusion.reference = null;

    const sT = document.getElementById('slider-temp');
    sT.min = mech.T_min_c;
    sT.max = mech.T_max_c;
    sT.step = 5;
    sT.value = mech.T_default_c;
    document.getElementById('temp-min-lbl').textContent = `${mech.T_min_c} °C`;
    document.getElementById('temp-max-lbl').textContent = `${mech.T_max_c} °C`;

    const sTime = document.getElementById('slider-time');
    sTime.value = AF.state.diffusion.time_h;

    const sCs = document.getElementById('slider-cs');
    sCs.min = mech.cs_min;
    sCs.max = mech.cs_max;
    sCs.step = mech.cs_step;
    sCs.value = mech.Cs_default;

    const sC0 = document.getElementById('slider-c0');
    sC0.min = mech.c0_min;
    sC0.max = mech.c0_max;
    sC0.step = mech.c0_step;
    sC0.value = mech.C0_default;

    const sTarget = document.getElementById('slider-target-c');
    if (sTarget) {
      sTarget.min = mech.c0_min + mech.c0_step;
      sTarget.max = mech.cs_max;
      sTarget.step = mech.c0_step;
      sTarget.value = mech.target_default;
    }

    document.getElementById('select-mechanism').value = idx;
    document.getElementById('mechanism-desc').textContent = mech.descripcion;
    document.querySelectorAll('.diff-preset-btn').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.mechIdx) === idx);
    });

    resetInterstitialAtoms();
    update();
  }

  function renderFickPlot(mech, Cs, C0, res, decimals) {
    const el = document.getElementById('plot-fick');
    if (!el || typeof Plotly === 'undefined') return;

    const unit = mech.unidad_prof || 'mm';
    const concUnit = mech.unidad_conc || '%';
    const maxDepth = Math.max(mech.unidad_prof === 'µm' ? 3.0 : 1.5, Math.ceil(res.charLen * 2.5 * 2) / 2);
    const steps = 95;
    const xs = [];
    const cs = [];
    const denom = Math.max(1e-6, res.charLen);

    for (let i = 0; i <= steps; i++) {
      const x = (maxDepth * i) / steps;
      const z = x / denom;
      const val = Cs - (Cs - C0) * P.erfFromTable(AF.state.data, z);
      xs.push(x);
      cs.push(val);
    }

    const targetY = res.validTarget ? AF.state.diffusion.targetC : res.effectiveTarget;
    const traces = [
      {
        type: 'scatter',
        mode: 'lines',
        name: 'Perfil actual C(x, t)',
        x: xs,
        y: cs,
        line: { color: '#38BDF8', width: 3.5 },
        fill: 'tozeroy',
        fillcolor: 'rgba(56, 189, 248, 0.13)',
        hovertemplate: `Profundidad: %{x:.2f} ${unit}<br>C: %{y:.${decimals}f} ${concUnit}<extra></extra>`
      }
    ];

    // Curva fantasma comparativa si el usuario fijó referencia
    const ref = AF.state.diffusion.reference;
    if (ref && ref.mechId === mech.id) {
      const refCs = [];
      for (let i = 0; i <= steps; i++) {
        const x = (maxDepth * i) / steps;
        const z = x / Math.max(1e-6, ref.charLen);
        refCs.push(ref.Cs - (ref.Cs - ref.C0) * P.erfFromTable(AF.state.data, z));
      }
      traces.push({
        type: 'scatter',
        mode: 'lines',
        name: `Referencia (${ref.T_c}°C, ${ref.time_h}h)`,
        x: xs,
        y: refCs,
        line: { color: '#94A3B8', width: 2, dash: 'dash' },
        hovertemplate: `Ref (${ref.T_c}°C): %{y:.${decimals}f}<extra></extra>`
      });
    }

    traces.push(
      {
        type: 'scatter',
        mode: 'lines',
        name: `Umbral (${targetY.toFixed(decimals)})`,
        x: [0, maxDepth],
        y: [targetY, targetY],
        line: { color: '#F59E0B', width: 1.8, dash: 'dash' },
        hoverinfo: 'skip'
      },
      {
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Profundidad efectiva',
        x: [res.depth, res.depth],
        y: [0, targetY],
        line: { color: '#10B981', width: 2.2, dash: 'dot' },
        marker: { size: [0, 10], color: '#10B981', line: { color: '#070D1A', width: 2 } },
        hovertemplate: `Profundidad efectiva: ${res.depth.toFixed(2)} ${unit}<extra></extra>`
      }
    );

    const layout = {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(11,18,34,0.62)',
      margin: { l: 58, r: 18, t: 22, b: 44 },
      showlegend: Boolean(ref && ref.mechId === mech.id),
      legend: { orientation: 'h', y: 1.12, x: 0, font: { size: 10, color: '#CBD5E1' } },
      font: { color: '#CBD5E1', family: 'Inter, sans-serif', size: 11 },
      xaxis: {
        title: `Profundidad desde la superficie x (${unit})`,
        range: [0, maxDepth],
        gridcolor: '#1E293B',
        zerolinecolor: '#334155',
        color: '#CBD5E1'
      },
      yaxis: {
        title: `Concentración (${concUnit})`,
        range: [0, Math.max(Cs * 1.15, targetY * 1.25)],
        gridcolor: '#1E293B',
        zerolinecolor: '#334155',
        color: '#CBD5E1'
      },
      annotations: [
        {
          x: res.depth,
          y: targetY,
          text: `  x_eff = ${res.depth.toFixed(2)} ${unit}`,
          showarrow: true,
          arrowhead: 2,
          ax: 42,
          ay: -28,
          font: { color: '#10B981', size: 11, family: 'JetBrains Mono' },
          arrowcolor: '#10B981',
          bgcolor: 'rgba(7,13,26,0.9)',
          bordercolor: '#10B981',
          borderpad: 4
        }
      ]
    };

    Plotly.react(el, traces, layout, { displayModeBar: false, responsive: true });
  }

  function renderArrheniusPlot(activeMech, T_c, activeD) {
    const el = document.getElementById('plot-arrhenius');
    if (!el || typeof Plotly === 'undefined') return;

    const R = AF.state.data.constante_R || 8.314;
    const mechs = AF.state.data.mecanismos_difusion || [];
    const traces = [];

    mechs.forEach(m => {
      const isAct = m.id === activeMech.id;
      const xs = [];
      const ys = [];
      const steps = 18;
      for (let i = 0; i <= steps; i++) {
        const tc = m.T_min_c + ((m.T_max_c - m.T_min_c) * i) / steps;
        const tk = tc + 273.15;
        const d = P.computeDiffusionD(R, m, tc);
        xs.push(1000 / tk);
        ys.push(Math.log10(d));
      }
      traces.push({
        type: 'scatter',
        mode: 'lines',
        name: m.preset_tag || m.id,
        x: xs,
        y: ys,
        line: {
          color: isAct ? '#F59E0B' : 'rgba(148,163,184,0.32)',
          width: isAct ? 3.2 : 1.5,
          dash: isAct ? 'solid' : 'dot'
        },
        hovertemplate: `<b>${m.preset_tag || m.nombre}</b><br>1000/T: %{x:.3f} K⁻¹<br>log₁₀(D): %{y:.2f}<extra></extra>`
      });
    });

    const curInvT = 1000 / (T_c + 273.15);
    traces.push({
      type: 'scatter',
      mode: 'markers+text',
      name: 'Punto actual',
      x: [curInvT],
      y: [Math.log10(activeD)],
      text: [`${T_c}°C`],
      textposition: 'top right',
      textfont: { color: '#34D399', size: 11, family: 'JetBrains Mono' },
      marker: {
        size: 11,
        color: '#10B981',
        line: { color: '#ECFDF5', width: 2 }
      },
      hovertemplate: `Operación: ${T_c} °C<br>D(T) = ${activeD.toExponential(2)} m²/s<extra></extra>`
    });

    const layout = {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(11,18,34,0.62)',
      margin: { l: 55, r: 16, t: 18, b: 44 },
      showlegend: false,
      font: { color: '#CBD5E1', family: 'Inter, sans-serif', size: 11 },
      xaxis: {
        title: '1000 / T (K⁻¹)  [← Más caliente]',
        gridcolor: '#1E293B',
        zerolinecolor: '#334155',
        color: '#CBD5E1'
      },
      yaxis: {
        title: 'log₁₀ D (m²/s)',
        gridcolor: '#1E293B',
        zerolinecolor: '#334155',
        color: '#CBD5E1'
      }
    };

    Plotly.react(el, traces, layout, { displayModeBar: false, responsive: true });
  }

  function update() {
    const mech = currentMech();
    if (!mech) return;
    const { T_c, time_h, Cs, C0, targetC, reference } = AF.state.diffusion;
    const decimals = mech.id === 'C_en_Fe_alpha' ? 3 : 2;
    const unit = mech.unidad_prof || 'mm';
    const concUnit = mech.unidad_conc || '%';

    document.getElementById('val-temp').textContent = T_c;
    document.getElementById('val-time').textContent = Number(time_h).toFixed(1);
    document.getElementById('val-cs').textContent = `${Number(Cs).toFixed(decimals)} ${concUnit}`;
    document.getElementById('val-c0').textContent = `${Number(C0).toFixed(decimals)} ${concUnit}`;
    const valTargetEl = document.getElementById('val-target-c');
    if (valTargetEl) valTargetEl.textContent = `${Number(targetC).toFixed(decimals)} ${concUnit}`;

    const res = P.computeCaseDepth(AF.state.data, mech, T_c, time_h, Cs, C0, targetC);
    const tNorm = (T_c - mech.T_min_c) / Math.max(1, mech.T_max_c - mech.T_min_c);

    // Explorador
    const speedPct = Math.round(18 + tNorm * 82);
    document.getElementById('diff-exp-speed-bar').style.width = `${speedPct}%`;
    const speedLabel = document.getElementById('diff-exp-speed-label');
    const speedNote = document.getElementById('diff-exp-speed-note');
    if (tNorm < 0.33) {
      speedLabel.textContent = 'Salto moderado';
      speedLabel.className = 'font-bold text-sky-300';
      speedNote.textContent = 'A esta temperatura los átomos vibran despacio; necesitan muchas horas para avanzar.';
    } else if (tNorm < 0.72) {
      speedLabel.textContent = 'Agitación intensa';
      speedLabel.className = 'font-bold text-emerald-300';
      speedNote.textContent = 'Zona óptima industrial: los átomos saltan ágilmente entre los huecos de la red.';
    } else {
      speedLabel.textContent = 'Difusión acelerada (Turbo)';
      speedLabel.className = 'font-bold text-amber-400';
      speedNote.textContent = `El calor extremo dispara la velocidad exponencialmente: +50 °C multiplica D ×${res.boost50.toFixed(1)}.`;
    }

    document.getElementById('diff-exp-depth').textContent = res.depth.toFixed(2);
    const depthUnitEl = document.getElementById('diff-exp-depth-unit');
    if (depthUnitEl) depthUnitEl.textContent = unit;
    const depthNote = document.getElementById('diff-exp-depth-note');
    if (unit === 'µm') {
      depthNote.textContent = `Penetración microscópica de ${res.depth.toFixed(2)} µm (una fracción de cabello humano, ~70 µm), ideal para electrónica o recubrimientos finos.`;
    } else if (res.validTarget) {
      const sheets = Math.max(1, Math.round(res.depth / 0.1));
      depthNote.textContent = `Equivalente al grosor de ~${sheets} hojas de papel apiladas (zona que alcanza al menos ${targetC.toFixed(decimals)} ${concUnit}).`;
    } else {
      depthNote.textContent = `La zona enriquecida (punto medio ${res.effectiveTarget.toFixed(decimals)} ${concUnit}) penetra ~${res.depth.toFixed(2)} mm.`;
    }

    // Ingeniero
    document.getElementById('eng-d0').textContent = mech.D0.toExponential(2);
    document.getElementById('eng-qd').textContent = (mech.Qd / 1000).toFixed(1);
    document.getElementById('eng-dt').textContent = res.D.toExponential(2);
    document.getElementById('eng-charlen').textContent = `${res.charLen.toFixed(3)} ${unit}`;
    document.getElementById('eng-target-c-lbl').textContent = `${res.effectiveTarget.toFixed(decimals)} ${concUnit}`;
    document.getElementById('eng-eff-depth').textContent = `${res.depth.toFixed(3)} ${unit}`;
    document.getElementById('eng-erf-check').textContent = `z = ${res.z.toFixed(3)} → erf = ${res.erfVal.toFixed(4)}`;

    const boostEl = document.getElementById('eng-boost-50');
    if (boostEl) boostEl.textContent = `×${res.boost50.toFixed(2)} por +50 °C`;

    const refBadge = document.getElementById('diff-ref-delta');
    if (refBadge) {
      if (reference && reference.mechId === mech.id) {
        const delta = res.depth - reference.depth;
        const sign = delta >= 0 ? '+' : '';
        refBadge.textContent = `Δ vs ref: ${sign}${delta.toFixed(2)} ${unit}`;
        refBadge.classList.remove('hidden');
      } else {
        refBadge.classList.add('hidden');
      }
    }

    document.getElementById('fick-chart-badge').textContent = `x_eff (${res.effectiveTarget.toFixed(decimals)} ${concUnit}): ${res.depth.toFixed(2)} ${unit}`;

    if (AF.state.activeTab === 'tab-diffusio') {
      renderFickPlot(mech, Cs, C0, res, decimals);
      renderArrheniusPlot(mech, T_c, res.D);
    }
  }

  // -------------------- Canvas 2D Microscópico --------------------

  function resizeDiffusionCanvas() {
    const canvas = document.getElementById('diffusion-canvas');
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width < 10) return;
    const dpr = global.devicePixelRatio || 1;
    canvasW = rect.width;
    canvasH = 240;
    canvas.width = Math.round(canvasW * dpr);
    canvas.height = Math.round(canvasH * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resetInterstitialAtoms() {
    interstitials = [];
    for (let i = 0; i < 66; i++) {
      const startLeft = i < 44;
      interstitials.push({
        x: startLeft ? 8 + Math.random() * 28 : 35 + Math.random() * 145,
        y: 22 + Math.random() * (canvasH - 54),
        vx: 0,
        vy: 0
      });
    }
  }

  function animateCanvas() {
    global.requestAnimationFrame(animateCanvas);
    if (AF.state.activeTab !== 'tab-diffusio') return;

    const canvas = document.getElementById('diffusion-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (canvasW < 50) resizeDiffusionCanvas();

    const mech = currentMech();
    if (!mech) return;
    const tNorm = (AF.state.diffusion.T_c - mech.T_min_c) / Math.max(1, mech.T_max_c - mech.T_min_c);
    const vibAmp = 0.9 + tNorm * 3.8;
    const hopSpeed = 0.65 + Math.pow(Math.max(0, tNorm), 1.65) * 3.9;
    const targetReach = Math.min(0.92, 0.22 + tNorm * 0.44 + (AF.state.diffusion.time_h / 24) * 0.34);

    animTime += 0.08 + tNorm * 0.14;
    ctx.clearRect(0, 0, canvasW, canvasH);

    // Gradiente de concentración térmica
    const grad = ctx.createLinearGradient(0, 0, canvasW * targetReach, 0);
    grad.addColorStop(0, 'rgba(16, 185, 129, 0.24)');
    grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.10)');
    grad.addColorStop(1, 'rgba(7, 13, 26, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Superficie x = 0
    ctx.fillStyle = 'rgba(16, 185, 129, 0.42)';
    ctx.fillRect(0, 0, 5, canvasH);

    // Red vibrante del huésped
    const spacing = 36;
    const cols = Math.ceil(canvasW / spacing) + 1;
    const rows = Math.floor((canvasH - 44) / spacing) + 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = 22 + c * spacing;
        const by = 22 + r * spacing;
        const ox = Math.sin(animTime + c * 1.7 + r * 2.3) * vibAmp;
        const oy = Math.cos(animTime * 1.15 + c * 2.1 - r * 1.4) * vibAmp;

        ctx.beginPath();
        ctx.arc(bx + ox, by + oy, 9, 0, Math.PI * 2);
        ctx.fillStyle = mech.tipo_difusion === 'sustitucional' ? '#1E293B' : '#17253B';
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = tNorm > 0.65 ? 'rgba(245, 158, 11, 0.48)' : 'rgba(100, 116, 139, 0.55)';
        ctx.stroke();
      }
    }

    // Átomos difundiéndose
    const maxAllowedX = canvasW * targetReach;
    const soluteColor = mech.tipo_difusion === 'sustitucional' ? '#A78BFA' : '#F59E0B';
    interstitials.forEach(p => {
      if (Math.random() < 0.08 + tNorm * 0.18) {
        const biasRight = p.x < maxAllowedX * 0.65 ? 0.52 : -0.15;
        p.vx = (Math.random() - 0.5 + biasRight) * hopSpeed * 2.4;
        p.vy = (Math.random() - 0.5) * hopSpeed * 2.2;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.88;
      p.vy *= 0.88;

      if (p.x < 7) p.x = 7 + Math.random() * 8;
      if (p.x > maxAllowedX) {
        if (Math.random() < 0.25) {
          p.x = 8 + Math.random() * 14;
          p.y = 20 + Math.random() * (canvasH - 52);
        } else {
          p.x = maxAllowedX;
          p.vx = -Math.abs(p.vx);
        }
      }
      if (p.y < 16) {
        p.y = 16;
        p.vy = Math.abs(p.vy);
      }
      if (p.y > canvasH - 34) {
        p.y = canvasH - 34;
        p.vy = -Math.abs(p.vy);
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, mech.tipo_difusion === 'sustitucional' ? 5.2 : 4.2, 0, Math.PI * 2);
      ctx.fillStyle = soluteColor;
      ctx.shadowColor = soluteColor;
      ctx.shadowBlur = 7;
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    // Regla inferior de profundidad sincronizada
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(6, canvasH - 22);
    ctx.lineTo(canvasW - 10, canvasH - 22);
    ctx.stroke();

    const unit = mech.unidad_prof || 'mm';
    const res = P.computeCaseDepth(
      AF.state.data,
      mech,
      AF.state.diffusion.T_c,
      AF.state.diffusion.time_h,
      AF.state.diffusion.Cs,
      AF.state.diffusion.C0,
      AF.state.diffusion.targetC
    );
    const maxScale = Math.max(unit === 'µm' ? 3.0 : 1.5, Math.ceil(res.charLen * 2.5 * 2) / 2);
    const effX = Math.min(canvasW - 18, Math.max(12, (res.depth / maxScale) * (canvasW - 20)));
    ctx.fillStyle = '#10B981';
    ctx.fillRect(effX - 1, 6, 2, canvasH - 28);
  }

  function init() {
    const mechs = AF.state.data.mecanismos_difusion || [];
    const selMech = document.getElementById('select-mechanism');
    const presetsWrap = document.getElementById('diff-presets-bar');

    mechs.forEach((m, idx) => {
      const opt = document.createElement('option');
      opt.value = idx;
      opt.textContent = m.nombre;
      selMech.appendChild(opt);

      if (presetsWrap) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.mechIdx = idx;
        btn.className =
          'diff-preset-btn filter-pill px-2.5 py-1 rounded-lg border border-[#1E293B] bg-[#0F172A] text-[11px] font-medium text-slate-300 hover:border-emerald-400/50 transition';
        btn.textContent = m.preset_tag || m.id;
        btn.addEventListener('click', () => configureMechanism(idx));
        presetsWrap.appendChild(btn);
      }
    });

    selMech.addEventListener('change', e => configureMechanism(Number(e.target.value)));

    document.getElementById('slider-temp').addEventListener('input', e => {
      AF.state.diffusion.T_c = Number(e.target.value);
      update();
    });
    document.getElementById('slider-time').addEventListener('input', e => {
      AF.state.diffusion.time_h = Number(e.target.value);
      update();
    });
    document.getElementById('slider-cs').addEventListener('input', e => {
      AF.state.diffusion.Cs = Number(e.target.value);
      update();
    });
    document.getElementById('slider-c0').addEventListener('input', e => {
      AF.state.diffusion.C0 = Number(e.target.value);
      update();
    });

    const sTarget = document.getElementById('slider-target-c');
    if (sTarget) {
      sTarget.addEventListener('input', e => {
        AF.state.diffusion.targetC = Number(e.target.value);
        update();
      });
    }

    document.getElementById('btn-reset-canvas').addEventListener('click', resetInterstitialAtoms);

    const btnRef = document.getElementById('btn-diff-pin-ref');
    if (btnRef) {
      btnRef.addEventListener('click', () => {
        const mech = currentMech();
        const res = P.computeCaseDepth(
          AF.state.data,
          mech,
          AF.state.diffusion.T_c,
          AF.state.diffusion.time_h,
          AF.state.diffusion.Cs,
          AF.state.diffusion.C0,
          AF.state.diffusion.targetC
        );
        AF.state.diffusion.reference = {
          mechId: mech.id,
          T_c: AF.state.diffusion.T_c,
          time_h: AF.state.diffusion.time_h,
          Cs: AF.state.diffusion.Cs,
          C0: AF.state.diffusion.C0,
          charLen: res.charLen,
          depth: res.depth
        };
        const clr = document.getElementById('btn-diff-clear-ref');
        if (clr) clr.classList.remove('hidden');
        AF.App.showToast(`Curva de referencia fijada (${AF.state.diffusion.T_c} °C · ${AF.state.diffusion.time_h} h)`);
        update();
      });
    }

    const btnClr = document.getElementById('btn-diff-clear-ref');
    if (btnClr) {
      btnClr.addEventListener('click', () => {
        AF.state.diffusion.reference = null;
        btnClr.classList.add('hidden');
        update();
      });
    }

    configureMechanism(0);
    animateCanvas();
  }

  AF.Diffusio = {
    init,
    configureMechanism,
    update,
    resize: () => {
      resizeDiffusionCanvas();
      const pf = document.getElementById('plot-fick');
      const pa = document.getElementById('plot-arrhenius');
      if (pf && typeof Plotly !== 'undefined') Plotly.Plots.resize(pf);
      if (pa && typeof Plotly !== 'undefined') Plotly.Plots.resize(pa);
    }
  };
})(window);
