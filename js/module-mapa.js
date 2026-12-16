(function (global) {
  'use strict';

  const AF = (global.AtomForge = global.AtomForge || {});

  const AXIS_META = {
    radio_atomico_nm: { label: 'Radio atómico (nm)', short: 'r (nm)' },
    parametro_red_nm: { label: 'Parámetro de red a (nm)', short: 'a (nm)' },
    electronegatividad: { label: 'Electronegatividad (Pauling χ)', short: 'χ' },
    Z: { label: 'Número atómico Z', short: 'Z' },
    densidad_g_cm3: { label: 'Densidad (g/cm³)', short: 'ρ (g/cm³)' },
    punto_fusion_c: { label: 'Punto de fusión (°C)', short: 'Tm (°C)' },
    modulo_young_gpa: { label: 'Módulo de Young E (GPa)', short: 'E (GPa)' },
    tau_crss_mpa: { label: 'Cortante crítico τ_CRSS (MPa)', short: 'τ_CRSS (MPa)' },
    masa_atomica: { label: 'Masa atómica (u)', short: 'M (u)' }
  };

  const STRUCT_COLORS = {
    FCC: '#38BDF8',
    BCC: '#F59E0B',
    HCP: '#10B981',
    Diamante: '#A78BFA',
    Intersticial: '#FB7185'
  };

  let currentFilter = 'ALL';
  let selectedSymbol = 'Ni';

  function getElements() {
    return (AF.state.data && AF.state.data.elementos) || [];
  }

  function renderAshbyPlot() {
    const container = document.getElementById('plot-mapa-ashby');
    if (!container || typeof Plotly === 'undefined') return;

    const xKey = document.getElementById('mapa-axis-x').value;
    const yKey = document.getElementById('mapa-axis-y').value;
    const elements = getElements().filter(el => el[xKey] != null && el[yKey] != null);

    const groups = {};
    elements.forEach(el => {
      if (!groups[el.estructura]) groups[el.estructura] = [];
      groups[el.estructura].push(el);
    });

    const traces = Object.keys(groups).map(struct => {
      const list = groups[struct];
      return {
        type: 'scatter',
        mode: 'markers+text',
        name: struct,
        x: list.map(e => e[xKey]),
        y: list.map(e => e[yKey]),
        text: list.map(e => e.simbolo),
        customdata: list.map(e => e.simbolo),
        textposition: 'top center',
        textfont: { color: '#E2E8F0', size: 11, family: 'JetBrains Mono, monospace' },
        marker: {
          size: list.map(e => (e.simbolo === selectedSymbol ? 16 : 11)),
          color: STRUCT_COLORS[struct] || '#94A3B8',
          line: {
            color: list.map(e => (e.simbolo === selectedSymbol ? '#F8FAFC' : '#070D1A')),
            width: list.map(e => (e.simbolo === selectedSymbol ? 2.5 : 1.5))
          },
          opacity: 0.92
        },
        hovertemplate:
          '<b>%{text}</b> (' +
          struct +
          ')<br>' +
          `${AXIS_META[xKey].short}: %{x}<br>${AXIS_META[yKey].short}: %{y}<extra></extra>`
      };
    });

    const layout = {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(11,18,34,0.68)',
      margin: { l: 58, r: 18, t: 18, b: 48 },
      font: { color: '#CBD5E1', family: 'Inter, sans-serif', size: 11 },
      legend: {
        orientation: 'h',
        y: 1.12,
        x: 0,
        font: { size: 11, color: '#CBD5E1' }
      },
      xaxis: {
        title: AXIS_META[xKey].label,
        gridcolor: '#1E293B',
        zerolinecolor: '#334155',
        color: '#CBD5E1'
      },
      yaxis: {
        title: AXIS_META[yKey].label,
        gridcolor: '#1E293B',
        zerolinecolor: '#334155',
        color: '#CBD5E1'
      }
    };

    Plotly.react(container, traces, layout, { displayModeBar: false, responsive: true }).then(() => {
      if (container._ashbyBound) return;
      container._ashbyBound = true;
      container.on('plotly_click', ev => {
        const pt = ev && ev.points && ev.points[0];
        if (!pt || !pt.customdata) return;
        selectedSymbol = pt.customdata;
        renderInspectorCard(selectedSymbol);
        renderAshbyPlot();
      });
    });
  }

  function renderInspectorCard(symbol) {
    const el = getElements().find(e => e.simbolo === symbol) || getElements()[0];
    const card = document.getElementById('mapa-inspector-card');
    if (!el || !card) return;

    const isExp = AF.state.mode === 'explorador';
    const badgeColor = STRUCT_COLORS[el.estructura] || '#94A3B8';
    const canSlip = el.estructura === 'FCC' || el.estructura === 'BCC';
    const canXrd = el.estructura !== 'Intersticial';

    card.innerHTML = `
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 rounded-xl flex items-center justify-center font-mono font-extrabold text-lg border"
               style="background:${badgeColor}20; border-color:${badgeColor}60; color:${badgeColor}">
            ${el.simbolo}
          </div>
          <div>
            <div class="text-sm font-bold text-[#F1F5F9]">${el.nombre_largo}</div>
            <div class="text-[11px] text-slate-400 font-mono">Z=${el.Z} · Red ${el.estructura} · ${el.masa_atomica} u</div>
          </div>
        </div>
        <span class="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border"
              style="background:${badgeColor}18; border-color:${badgeColor}50; color:${badgeColor}">
          ${el.estructura}
        </span>
      </div>
      <p class="text-xs text-slate-300 leading-relaxed mt-3">${el.uso}</p>
      <div class="grid grid-cols-3 gap-2 mt-3 font-mono text-[11px]">
        <div class="lab-subcard p-2">
          <span class="text-slate-500 block text-[10px]">${isExp ? 'Radio' : 'r (nm)'}</span>
          <span class="text-slate-100 font-bold">${el.radio_atomico_nm}</span>
        </div>
        <div class="lab-subcard p-2">
          <span class="text-slate-500 block text-[10px]">${isExp ? 'Fusión' : 'Tm (°C)'}</span>
          <span class="text-amber-300 font-bold">${el.punto_fusion_c}°C</span>
        </div>
        <div class="lab-subcard p-2">
          <span class="text-slate-500 block text-[10px]">${isExp ? 'Rigidez' : 'E (GPa)'}</span>
          <span class="text-sky-300 font-bold">${el.modulo_young_gpa != null ? el.modulo_young_gpa + ' GPa' : 'N/A'}</span>
        </div>
      </div>
      <div class="flex flex-wrap gap-2 mt-3 pt-3 border-t border-[#1E293B]">
        ${
          canSlip
            ? `<button type="button" data-action="slip" data-sym="${el.simbolo}" class="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#070D1A] text-xs font-bold transition">CrystalSlip 3D →</button>`
            : ''
        }
        ${
          canXrd
            ? `<button type="button" data-action="xrd" data-sym="${el.simbolo}" class="px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/50 text-indigo-200 text-xs font-semibold transition">Ver XRD Bragg</button>`
            : ''
        }
        <button type="button" data-action="hume" data-sym="${el.simbolo}" class="px-3 py-1.5 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/50 text-violet-200 text-xs font-semibold transition">
          Probar Hume-Rothery
        </button>
      </div>
    `;

    card.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', () => handleQuickAction(btn.dataset.action, btn.dataset.sym));
    });
  }

  function handleQuickAction(action, symbol) {
    const el = getElements().find(e => e.simbolo === symbol);
    if (!el) return;

    if (action === 'slip') {
      AF.App.loadElementInCrystal(el);
    } else if (action === 'xrd') {
      AF.App.loadElementInXRD(el);
    } else if (action === 'hume') {
      AF.App.loadElementInHume(el);
    }
  }

  function renderCatalogGrid() {
    const grid = document.getElementById('metales-grid');
    if (!grid) return;

    const isExp = AF.state.mode === 'explorador';
    const elements = getElements().filter(el => {
      if (currentFilter === 'ALL') return true;
      if (currentFilter === 'OTHER') return el.estructura === 'Diamante' || el.estructura === 'Intersticial';
      return el.estructura === currentFilter;
    });

    grid.innerHTML = '';
    elements.forEach(el => {
      const col = STRUCT_COLORS[el.estructura] || '#94A3B8';
      const canSlip = el.estructura === 'FCC' || el.estructura === 'BCC';
      const canXrd = el.estructura !== 'Intersticial';

      const card = document.createElement('div');
      card.className =
        'lab-card lab-card-interactive p-4 flex flex-col justify-between gap-3 group cursor-pointer';
      card.innerHTML = `
        <div>
          <div class="flex items-center justify-between gap-2 mb-2">
            <div class="flex items-center gap-2">
              <span class="text-xl font-extrabold font-mono text-[#F1F5F9] group-hover:text-sky-400 transition">${el.simbolo}</span>
              <span class="text-[10px] font-mono text-slate-500">Z=${el.Z}</span>
            </div>
            <span class="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border"
                  style="background:${col}1A; border-color:${col}55; color:${col}">${el.estructura}</span>
          </div>
          <div class="text-xs font-semibold text-slate-200 mb-1">${el.nombre_largo}</div>
          <p class="text-[11px] text-slate-400 leading-relaxed line-clamp-3">${el.uso}</p>
        </div>

        <div class="space-y-2.5">
          <div class="pt-2.5 border-t border-[#1E293B] text-[11px]">
            ${
              isExp
                ? `
              <div class="flex justify-between text-slate-300">
                <span class="text-slate-400">Empaquetamiento:</span>
                <span class="font-semibold" style="color:${col}">
                  ${el.fea ? `${Math.round(el.fea * 100)}% compacto` : 'Soluto ligero'}
                </span>
              </div>
              <div class="flex justify-between text-slate-300 mt-1">
                <span class="text-slate-400">Punto de fusión:</span>
                <span class="font-semibold text-amber-300">${el.punto_fusion_c} °C</span>
              </div>
            `
                : `
              <div class="grid grid-cols-3 gap-1 font-mono text-[10px]">
                <div><span class="text-slate-500 block">a (nm)</span><span class="text-slate-200">${el.parametro_red_nm ?? '—'}</span></div>
                <div><span class="text-slate-500 block">r (nm)</span><span class="text-sky-300">${el.radio_atomico_nm}</span></div>
                <div><span class="text-slate-500 block">χ</span><span class="text-amber-300">${el.electronegatividad}</span></div>
              </div>
            `
            }
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${
              canSlip
                ? `<button type="button" data-action="slip" class="flex-1 px-2 py-1 rounded bg-sky-500/15 hover:bg-sky-500/30 border border-sky-500/30 text-sky-300 text-[10px] font-semibold transition">3D</button>`
                : ''
            }
            ${
              canXrd
                ? `<button type="button" data-action="xrd" class="flex-1 px-2 py-1 rounded bg-indigo-500/15 hover:bg-indigo-500/30 border border-indigo-500/30 text-indigo-300 text-[10px] font-semibold transition">XRD</button>`
                : ''
            }
            <button type="button" data-action="hume" class="flex-1 px-2 py-1 rounded bg-violet-500/15 hover:bg-violet-500/30 border border-violet-500/30 text-violet-300 text-[10px] font-semibold transition">Aleación</button>
          </div>
        </div>
      `;

      card.addEventListener('click', ev => {
        const btn = ev.target.closest('button[data-action]');
        if (btn) {
          ev.stopPropagation();
          handleQuickAction(btn.dataset.action, el.simbolo);
          return;
        }
        selectedSymbol = el.simbolo;
        renderInspectorCard(el.simbolo);
        renderAshbyPlot();
      });

      grid.appendChild(card);
    });
  }

  function update() {
    renderCatalogGrid();
    renderInspectorCard(selectedSymbol);
    if (AF.state.activeTab === 'tab-mapa') {
      renderAshbyPlot();
    }
  }

  function init() {
    document.querySelectorAll('.mapa-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        currentFilter = btn.dataset.filter;
        document.querySelectorAll('.mapa-filter-btn').forEach(b => {
          b.classList.toggle('active', b.dataset.filter === currentFilter);
        });
        renderCatalogGrid();
      });
    });

    ['mapa-axis-x', 'mapa-axis-y'].forEach(id => {
      const sel = document.getElementById(id);
      if (sel) sel.addEventListener('change', renderAshbyPlot);
    });

    const aeroBtn = document.getElementById('btn-case-aero');
    if (aeroBtn) {
      aeroBtn.addEventListener('click', () => {
        AF.state.crystal.structure = 'FCC';
        AF.state.crystal.uvw = [0, 0, 1];
        AF.state.crystal.sigma = 70;
        AF.state.crystal.crss = 32;
        AF.state.crystal.selectedSysIndex = 0;
        AF.Crystal.syncInputs();
        AF.App.switchTab('tab-crystal');
      });
    }

    const bioDiffBtn = document.getElementById('btn-case-bio-diff');
    if (bioDiffBtn) {
      bioDiffBtn.addEventListener('click', () => {
        const mechs = AF.state.data.mecanismos_difusion || [];
        const nitrIdx = mechs.findIndex(m => m.id === 'N_en_Fe_alpha');
        AF.Diffusio.configureMechanism(nitrIdx >= 0 ? nitrIdx : 0);
        AF.state.diffusion.time_h = 8.0;
        const sl = document.getElementById('slider-time');
        if (sl) sl.value = 8.0;
        AF.App.switchTab('tab-diffusio');
      });
    }

    const bioSlipBtn = document.getElementById('btn-case-bio-slip');
    if (bioSlipBtn) {
      bioSlipBtn.addEventListener('click', () => {
        AF.state.crystal.structure = 'BCC';
        AF.state.crystal.uvw = [1, 1, 1];
        AF.state.crystal.sigma = 95;
        AF.state.crystal.crss = 35;
        AF.state.crystal.selectedSysIndex = 0;
        AF.Crystal.syncInputs();
        AF.App.switchTab('tab-crystal');
      });
    }

    const bioXrdBtn = document.getElementById('btn-case-bio-xrd');
    if (bioXrdBtn) {
      bioXrdBtn.addEventListener('click', () => {
        const ti = getElements().find(e => e.simbolo === 'Ti-α');
        if (ti) AF.App.loadElementInXRD(ti);
      });
    }

    update();
  }

  AF.Mapa = {
    init,
    update,
    resize: () => {
      const el = document.getElementById('plot-mapa-ashby');
      if (el && typeof Plotly !== 'undefined') Plotly.Plots.resize(el);
    }
  };
})(window);
