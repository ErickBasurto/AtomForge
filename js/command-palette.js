(function (global) {
  'use strict';

  const AF = (global.AtomForge = global.AtomForge || {});

  let items = [];
  let filtered = [];
  let selectedIdx = 0;
  let isOpen = false;

  function buildIndex() {
    const data = AF.state.data || {};
    items = [
      { category: 'Módulo', title: '1. Mapa Atómico', subtitle: 'Defectos, gráfica Ashby y casos reales', keywords: 'mapa atomico defectos ashby casos', action: () => AF.App.switchTab('tab-mapa') },
      { category: 'Módulo', title: '2. CrystalSlip 3D', subtitle: 'Deslizamiento plástico y Ley de Schmid', keywords: 'crystalslip 3d schmid planos fcc bcc', action: () => AF.App.switchTab('tab-crystal') },
      { category: 'Módulo', title: '3. DiffusioLab', subtitle: 'Arrhenius, Segunda Ley de Fick y difusión', keywords: 'diffusiolab fick arrhenius horno cementacion', action: () => AF.App.switchTab('tab-diffusio') },
      { category: 'Módulo', title: '4. Hume-Rothery', subtitle: 'Predictor de solubilidad sólida y Darken-Gurry', keywords: 'hume rothery hagg solubilidad aleaciones', action: () => AF.App.switchTab('tab-hume') },
      { category: 'Módulo', title: '5. Difracción XRD', subtitle: 'Ley de Bragg, extinciones y Scherrer', keywords: 'xrd rayos x bragg difractograma scherrer', action: () => AF.App.switchTab('tab-xrd') },
      { category: 'Módulo', title: '6. Desafíos', subtitle: '4 minijuegos interactivos de cristalografía', keywords: 'minijuegos desafios retos', action: () => AF.App.switchTab('tab-juegos') },
      { category: 'Acción', title: 'Alternar Modo Explorador / Ingeniero', subtitle: 'Adapta fórmulas y explicaciones al instante', keywords: 'modo explorador ingeniero formulas', action: () => AF.App.applyMode(AF.state.mode === 'explorador' ? 'ingeniero' : 'explorador') },
      { category: 'Acción', title: 'Abrir Fundamentos y Metodología', subtitle: 'Ecuaciones y validación del simulador', keywords: 'metodologia fundamentos ecuaciones', action: () => AF.App.openMethodology() },
      { category: 'Acción', title: 'Exportar Reporte Técnico (.md)', subtitle: 'Compila resultados actuales de todos los módulos', keywords: 'reporte exportar markdown descargar', action: () => AF.App.openReportModal() },
      { category: 'Acción', title: 'Activar / Silenciar Audio Web API', subtitle: 'Sonidos sutiles al ocurrir deslizamiento plástico', keywords: 'audio sonido silenciar', action: () => AF.App.toggleAudio() },
      { category: 'Caso Real', title: 'Álabes Monocristalinos de Turbina [001]', subtitle: 'Superaleación base Ni en CrystalSlip 3D', keywords: 'aeroespacial turbina alabe ni 001', action: () => document.getElementById('btn-case-aero').click() },
      { category: 'Caso Real', title: 'Implantes de Titanio y Nitruración Biomédica', subtitle: 'Simulación de nitruración a baja temperatura', keywords: 'biomedico protesis titanio nitruracion', action: () => document.getElementById('btn-case-bio-diff').click() }
    ];

    (data.elementos || []).forEach(el => {
      items.push({
        category: 'Elemento',
        title: `${el.simbolo} — ${el.nombre} (${el.estructura})`,
        subtitle: `r=${el.radio_atomico_nm} nm · Tm=${el.punto_fusion_c}°C · ${el.uso.slice(0, 60)}...`,
        keywords: `${el.simbolo} ${el.nombre} ${el.estructura} ${el.uso}`,
        action: () => {
          if (el.estructura !== 'Intersticial') {
            AF.App.loadElementInXRD(el);
          } else {
            AF.App.loadElementInHume(el);
          }
        }
      });
    });

    (data.direcciones_preset || []).forEach(d => {
      items.push({
        category: 'Dirección [uvw]',
        title: d.etiqueta,
        subtitle: 'Cargar dirección de esfuerzo en CrystalSlip 3D',
        keywords: `schmid direccion ${d.etiqueta} ${d.uvw.join('')}`,
        action: () => {
          AF.state.crystal.uvw = [...d.uvw];
          AF.state.crystal.selectedSysIndex = 0;
          AF.Crystal.syncInputs();
          AF.App.switchTab('tab-crystal');
        }
      });
    });

    (data.mecanismos_difusion || []).forEach((m, idx) => {
      items.push({
        category: 'Difusión',
        title: m.preset_tag || m.nombre,
        subtitle: m.nombre,
        keywords: `difusion fick ${m.nombre} ${m.preset_tag}`,
        action: () => {
          AF.Diffusio.configureMechanism(idx);
          AF.App.switchTab('tab-diffusio');
        }
      });
    });
  }

  function renderList(query = '') {
    const q = query.trim().toLowerCase();
    filtered = !q
      ? items.slice(0, 14)
      : items
          .filter(it => `${it.category} ${it.title} ${it.subtitle} ${it.keywords}`.toLowerCase().includes(q))
          .slice(0, 16);

    if (selectedIdx >= filtered.length) selectedIdx = 0;

    const listEl = document.getElementById('cmd-palette-list');
    if (!listEl) return;

    if (!filtered.length) {
      listEl.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">No se encontraron coincidencias para "${query}".</div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (it, idx) => `
      <button type="button" data-cmd-idx="${idx}" class="cmd-item ${
          idx === selectedIdx ? 'selected' : ''
        } w-full text-left px-3.5 py-2.5 rounded-xl border border-transparent flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="text-xs sm:text-sm font-semibold text-[#F1F5F9] truncate">${it.title}</div>
          <div class="text-[11px] text-slate-400 truncate">${it.subtitle}</div>
        </div>
        <span class="px-2 py-0.5 rounded-md bg-[#0F172A] border border-[#1E293B] text-[10px] font-mono text-sky-300 shrink-0">${it.category}</span>
      </button>
    `
      )
      .join('');

    listEl.querySelectorAll('button[data-cmd-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const chosen = filtered[Number(btn.dataset.cmdIdx)];
        close();
        if (chosen) chosen.action();
      });
    });
  }

  function open() {
    if (!items.length) buildIndex();
    const modal = document.getElementById('modal-command-palette');
    const input = document.getElementById('cmd-palette-input');
    if (!modal || !input) return;
    isOpen = true;
    selectedIdx = 0;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    input.value = '';
    renderList('');
    setTimeout(() => input.focus(), 20);
  }

  function close() {
    const modal = document.getElementById('modal-command-palette');
    if (!modal) return;
    isOpen = false;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function init() {
    buildIndex();
    const modal = document.getElementById('modal-command-palette');
    const input = document.getElementById('cmd-palette-input');
    const trigger = document.getElementById('btn-open-cmd');

    if (trigger) trigger.addEventListener('click', open);
    if (modal) {
      modal.addEventListener('click', e => {
        if (e.target === modal) close();
      });
    }
    if (input) {
      input.addEventListener('input', e => {
        selectedIdx = 0;
        renderList(e.target.value);
      });
      input.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          selectedIdx = (selectedIdx + 1) % Math.max(1, filtered.length);
          renderList(input.value);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          selectedIdx = (selectedIdx - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length);
          renderList(input.value);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const chosen = filtered[selectedIdx];
          close();
          if (chosen) chosen.action();
        } else if (e.key === 'Escape') {
          close();
        }
      });
    }

    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) close();
        else open();
      } else if (e.key === 'Escape' && isOpen) {
        close();
      }
    });
  }

  AF.CommandPalette = { init, open, close };
})(window);
