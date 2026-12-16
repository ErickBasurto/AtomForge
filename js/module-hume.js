(function (global) {
  'use strict';

  const AF = (global.AtomForge = global.AtomForge || {});
  const P = AF.Physics;

  const BADGE_CLASSES = {
    cyan: 'bg-sky-500/20 text-sky-300 border-sky-400/50',
    emerald: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
    amber: 'bg-amber-500/20 text-amber-300 border-amber-400/50',
    rose: 'bg-rose-500/20 text-rose-300 border-rose-400/50'
  };

  const RULE_BADGE = {
    pass: { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35', txt: 'CUMPLE' },
    warn: { cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35', txt: 'PARCIAL' },
    fail: { cls: 'bg-rose-500/15 text-rose-300 border-rose-500/35', txt: 'DESFAVORABLE' }
  };

  function getElements() {
    return (AF.state.data && AF.state.data.elementos) || [];
  }

  function findElement(sym) {
    return getElements().find(e => e.simbolo === sym) || getElements()[0];
  }

  function drawLatticeCanvas(solvent, solute, evalRes) {
    const canvas = document.getElementById('hume-lattice-canvas');
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(280, rect.width || 460);
    const h = 210;
    const dpr = global.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Fondo sutil
    ctx.fillStyle = '#070D1A';
    ctx.fillRect(0, 0, w, h);

    const spacing = 42;
    const cols = Math.floor((w - 30) / spacing);
    const rows = 4;
    const startX = (w - (cols - 1) * spacing) / 2;
    const startY = (h - (rows - 1) * spacing) / 2;

    const rHost = 13;
    const ratio = evalRes.ratio;
    const isInterstitial = evalRes.mechanism === 'interstitial';
    const isIntermetallic = evalRes.mechanism === 'intermetallic';
    const rSolute = isInterstitial ? Math.max(4.5, rHost * Math.min(0.55, ratio)) : Math.min(18, Math.max(8, rHost * ratio));

    // Sitios sustitucionales elegidos determinísticamente
    const subSet = new Set(['1,2', '2,4', '0,5', '3,3', '2,1']);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let cx = startX + c * spacing;
        let cy = startY + r * spacing;

        // Si es sustitucional y vecino de soluto grande, aplica ligera distorsión radial
        if (!isInterstitial && evalRes.deltaRPct > 8) {
          const dist = Math.hypot(c - 2, r - 1);
          if (dist > 0.2 && dist < 1.6) {
            const push = Math.min(4.5, (evalRes.deltaRPct - 6) * 0.16) * Math.sign(solute.radio_atomico_nm - solvent.radio_atomico_nm);
            cx += ((c - 2) / dist) * push;
            cy += ((r - 1) / dist) * push;
          }
        }

        const isSub = !isInterstitial && !evalRes.mechanism.includes('pure') && subSet.has(`${r},${c % 6}`);

        if (isSub) {
          // Halo de tensión elástica si Δr > 10%
          if (evalRes.deltaRPct > 10) {
            ctx.beginPath();
            ctx.arc(cx, cy, rSolute + 5, 0, Math.PI * 2);
            ctx.strokeStyle = isIntermetallic ? 'rgba(244, 63, 94, 0.45)' : 'rgba(245, 158, 11, 0.4)';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([3, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          ctx.beginPath();
          ctx.arc(cx, cy, rSolute, 0, Math.PI * 2);
          ctx.fillStyle = isIntermetallic ? '#F43F5E' : '#A78BFA';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = '#F8FAFC';
          ctx.stroke();

          ctx.fillStyle = '#070D1A';
          ctx.font = 'bold 9px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(solute.simbolo, cx, cy);
        } else {
          ctx.beginPath();
          ctx.arc(cx, cy, rHost, 0, Math.PI * 2);
          ctx.fillStyle = '#1E3A5F';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = '#38BDF8';
          ctx.stroke();

          ctx.fillStyle = '#E0F2FE';
          ctx.font = 'bold 9px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(solvent.simbolo, cx, cy);
        }
      }
    }

    // Si es intersticial, dibujar átomos pequeños en huecos entre 4 átomos huésped
    if (isInterstitial) {
      const holes = [
        [1, 1],
        [3, 0],
        [2, 2],
        [4, 1],
        [5, 2]
      ];
      holes.forEach(([hc, hr]) => {
        if (hc >= cols - 1 || hr >= rows - 1) return;
        const ix = startX + (hc + 0.5) * spacing;
        const iy = startY + (hr + 0.5) * spacing;

        ctx.beginPath();
        ctx.arc(ix, iy, rSolute + 3.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(ix, iy, rSolute, 0, Math.PI * 2);
        ctx.fillStyle = '#10B981';
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = '#ECFDF5';
        ctx.stroke();

        ctx.fillStyle = '#070D1A';
        ctx.font = 'bold 8px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(solute.simbolo, ix, iy);
      });
    }
  }

  function renderDarkenGurryPlot(solvent, solute) {
    const el = document.getElementById('plot-darken-gurry');
    if (!el || typeof Plotly === 'undefined') return;

    const all = getElements();
    const others = all.filter(e => e.simbolo !== solvent.simbolo && e.simbolo !== solute.simbolo);

    // Elipse de Hume-Rothery: ±15% radio y ±0.40 electronegatividad centrada en solvente
    const rA = solvent.radio_atomico_nm;
    const xA = solvent.electronegatividad;
    const dr = rA * 0.15;
    const dx = 0.4;
    const ex = [];
    const ey = [];
    for (let i = 0; i <= 60; i++) {
      const ang = (i / 60) * Math.PI * 2;
      ex.push(rA + dr * Math.cos(ang));
      ey.push(xA + dx * Math.sin(ang));
    }

    const traces = [
      {
        type: 'scatter',
        mode: 'lines',
        name: 'Zona Hume-Rothery (±15% r, ±0.4 χ)',
        x: ex,
        y: ey,
        fill: 'toself',
        fillcolor: 'rgba(16, 185, 129, 0.12)',
        line: { color: '#10B981', width: 2, dash: 'dash' },
        hoverinfo: 'name'
      },
      {
        type: 'scatter',
        mode: 'markers+text',
        name: 'Otros elementos',
        x: others.map(e => e.radio_atomico_nm),
        y: others.map(e => e.electronegatividad),
        text: others.map(e => e.simbolo),
        textposition: 'top center',
        textfont: { color: '#94A3B8', size: 10, family: 'JetBrains Mono' },
        marker: { size: 8, color: '#475569', line: { color: '#070D1A', width: 1 } },
        hovertemplate: '<b>%{text}</b><br>r = %{x:.4f} nm<br>χ = %{y:.2f}<extra></extra>'
      },
      {
        type: 'scatter',
        mode: 'lines',
        name: 'Distancia',
        x: [rA, solute.radio_atomico_nm],
        y: [xA, solute.electronegatividad],
        line: { color: 'rgba(167,139,250,0.65)', width: 2, dash: 'dot' },
        hoverinfo: 'skip',
        showlegend: false
      },
      {
        type: 'scatter',
        mode: 'markers+text',
        name: `Solvente: ${solvent.simbolo}`,
        x: [rA],
        y: [xA],
        text: [`A: ${solvent.simbolo}`],
        textposition: 'bottom center',
        textfont: { color: '#38BDF8', size: 12, family: 'JetBrains Mono' },
        marker: { size: 14, color: '#38BDF8', line: { color: '#F8FAFC', width: 2 } },
        hovertemplate: `<b>Solvente ${solvent.simbolo}</b><br>r = %{x:.4f} nm<br>χ = %{y:.2f}<extra></extra>`
      },
      {
        type: 'scatter',
        mode: 'markers+text',
        name: `Soluto: ${solute.simbolo}`,
        x: [solute.radio_atomico_nm],
        y: [solute.electronegatividad],
        text: [`B: ${solute.simbolo}`],
        textposition: 'top center',
        textfont: { color: '#C4B5FD', size: 12, family: 'JetBrains Mono' },
        marker: { size: 14, color: '#A78BFA', symbol: 'diamond', line: { color: '#F8FAFC', width: 2 } },
        hovertemplate: `<b>Soluto ${solute.simbolo}</b><br>r = %{x:.4f} nm<br>χ = %{y:.2f}<extra></extra>`
      }
    ];

    const layout = {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(11,18,34,0.62)',
      margin: { l: 52, r: 18, t: 18, b: 44 },
      showlegend: false,
      font: { color: '#CBD5E1', family: 'Inter, sans-serif', size: 11 },
      xaxis: {
        title: 'Radio atómico r (nm)',
        gridcolor: '#1E293B',
        zerolinecolor: '#334155',
        color: '#CBD5E1'
      },
      yaxis: {
        title: 'Electronegatividad Pauling (χ)',
        gridcolor: '#1E293B',
        zerolinecolor: '#334155',
        color: '#CBD5E1'
      }
    };

    Plotly.react(el, traces, layout, { displayModeBar: false, responsive: true });
  }

  function update() {
    const solvent = findElement(AF.state.hume.solvent);
    const solute = findElement(AF.state.hume.solute);
    if (!solvent || !solute) return;

    document.getElementById('select-hume-solvent').value = solvent.simbolo;
    document.getElementById('select-hume-solute').value = solute.simbolo;

    const res = P.evaluateHumeRothery(solvent, solute);
    const isExp = AF.state.mode === 'explorador';

    // Veredicto
    const badge = document.getElementById('hume-verdict-badge');
    badge.className = `px-3 py-1 rounded-full text-xs font-bold border ${BADGE_CLASSES[res.badgeColor] || BADGE_CLASSES.amber}`;
    badge.textContent = `${res.score}/100 pts`;

    document.getElementById('hume-verdict-title').textContent = isExp ? res.titleExp : res.titleEng;
    document.getElementById('hume-verdict-summary').textContent = isExp ? res.summaryExp : res.summaryEng;

    const scoreBar = document.getElementById('hume-score-bar');
    scoreBar.style.width = `${res.score}%`;
    scoreBar.className =
      res.badgeColor === 'rose'
        ? 'h-full rounded-full transition-all duration-500 bg-gradient-to-r from-amber-500 to-rose-500'
        : res.badgeColor === 'amber'
          ? 'h-full rounded-full transition-all duration-500 bg-gradient-to-r from-amber-400 to-sky-400'
          : 'h-full rounded-full transition-all duration-500 bg-gradient-to-r from-sky-400 to-emerald-400';

    const knownBox = document.getElementById('hume-known-note');
    if (res.knownNote) {
      knownBox.textContent = `Nota metalúrgica: ${res.knownNote}`;
      knownBox.classList.remove('hidden');
    } else {
      knownBox.classList.add('hidden');
    }

    // 4 tarjetas de reglas
    const rulesContainer = document.getElementById('hume-rules-grid');
    rulesContainer.innerHTML = res.rules
      .map(r => {
        const rb = RULE_BADGE[r.status] || RULE_BADGE.warn;
        return `
          <div class="lab-subcard p-3.5 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-slate-200">${r.label}</span>
              <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${rb.cls}">${rb.txt}</span>
            </div>
            <div class="font-mono text-sm font-bold text-violet-300">${r.metric}</div>
            <p class="text-[11px] text-slate-300 leading-relaxed">${isExp ? r.exp : r.eng}</p>
          </div>
        `;
      })
      .join('');

    if (AF.state.activeTab === 'tab-hume') {
      drawLatticeCanvas(solvent, solute, res);
      renderDarkenGurryPlot(solvent, solute);
    }
  }

  function init() {
    const elements = getElements();
    const selSolvent = document.getElementById('select-hume-solvent');
    const selSolute = document.getElementById('select-hume-solute');

    elements.forEach(el => {
      if (el.tipo !== 'intersticial') {
        const optA = document.createElement('option');
        optA.value = el.simbolo;
        optA.textContent = `${el.simbolo} — ${el.nombre} (${el.estructura}, r=${el.radio_atomico_nm} nm)`;
        selSolvent.appendChild(optA);
      }
      const optB = document.createElement('option');
      optB.value = el.simbolo;
      optB.textContent = `${el.simbolo} — ${el.nombre} (${el.estructura}, r=${el.radio_atomico_nm} nm)`;
      selSolute.appendChild(optB);
    });

    selSolvent.addEventListener('change', e => {
      AF.state.hume.solvent = e.target.value;
      update();
    });
    selSolute.addEventListener('change', e => {
      AF.state.hume.solute = e.target.value;
      update();
    });

    document.getElementById('btn-hume-swap').addEventListener('click', () => {
      const curSolute = findElement(AF.state.hume.solute);
      if (curSolute && curSolute.tipo === 'intersticial') {
        AF.App.showToast('Un elemento intersticial puro (C, N, B) no puede usarse como matriz metálica solvente.');
        return;
      }
      const prevA = AF.state.hume.solvent;
      AF.state.hume.solvent = AF.state.hume.solute;
      AF.state.hume.solute = prevA;
      update();
    });

    const presetsBar = document.getElementById('hume-presets-bar');
    (AF.state.data.presets_aleaciones || []).forEach(p => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'px-2.5 py-1 rounded-lg border border-[#1E293B] bg-[#0F172A] hover:border-violet-400/60 text-[11px] font-medium text-slate-300 transition';
      btn.textContent = p.etiqueta;
      btn.addEventListener('click', () => {
        AF.state.hume.solvent = p.solvente;
        AF.state.hume.solute = p.soluto;
        update();
      });
      presetsBar.appendChild(btn);
    });

    update();
  }

  AF.Hume = {
    init,
    update,
    resize: () => {
      const solvent = findElement(AF.state.hume.solvent);
      const solute = findElement(AF.state.hume.solute);
      if (solvent && solute) {
        drawLatticeCanvas(solvent, solute, P.evaluateHumeRothery(solvent, solute));
      }
      const pd = document.getElementById('plot-darken-gurry');
      if (pd && typeof Plotly !== 'undefined') Plotly.Plots.resize(pd);
    }
  };
})(window);
