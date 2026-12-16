(function (global) {
  'use strict';

  const AF = (global.AtomForge = global.AtomForge || {});

  const TAB_HASH = {
    'tab-mapa': '#mapa',
    'tab-crystal': '#crystal',
    'tab-diffusio': '#diffusio',
    'tab-hume': '#hume',
    'tab-xrd': '#xrd',
    'tab-juegos': '#juegos'
  };

  AF.state = {
    data: null,
    mode: 'explorador',
    activeTab: 'tab-mapa',
    crystal: {
      structure: 'FCC',
      uvw: [3, 2, 1],
      sigma: 80,
      crss: 25,
      selectedSysIndex: 0,
      showNormal: true,
      showBonds: false,
      fccSection: 'compact'
    },
    diffusion: {
      mechIndex: 0,
      T_c: 925,
      time_h: 6.0,
      Cs: 1.0,
      C0: 0.15,
      targetC: 0.4,
      reference: null
    },
    hume: {
      solvent: 'Cu',
      solute: 'Ni'
    },
    xrd: {
      symbol: 'Cu',
      structure: 'FCC',
      a_nm: 0.3615,
      c_nm: 0.4684,
      Z: 29,
      sourceId: 'CuKa',
      crystallite_nm: 35,
      selectedPeakIndex: 0
    },
    games: {
      g1Mission: 'turbine',
      g1Ori: [1, 0, 0],
      g1Best: 0,
      g2Order: { mode: 'cementacion', target: 0.65, tol: 0.08, maxTime: 8.0 },
      g2Best: 0,
      g3Index: 0,
      g3Best: 0,
      g4Index: 0,
      g4UsedHint: false,
      g4Best: 0
    }
  };

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('atomforge-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('opacity-0', 'translate-y-2', 'pointer-events-none');
    el.classList.add('opacity-100', 'translate-y-0');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add('opacity-0', 'translate-y-2', 'pointer-events-none');
      el.classList.remove('opacity-100', 'translate-y-0');
    }, 2600);
  }

  function applyMode(newMode) {
    AF.state.mode = newMode;
    const isExp = newMode === 'explorador';

    document.querySelectorAll('.mode-exp').forEach(el => el.classList.toggle('hidden', !isExp));
    document.querySelectorAll('.mode-eng').forEach(el => el.classList.toggle('hidden', isExp));

    const btnExp = document.getElementById('btn-mode-explorador');
    const btnEng = document.getElementById('btn-mode-ingeniero');
    const banner = document.getElementById('mode-banner');
    const bannerTxt = document.getElementById('mode-banner-text');

    if (isExp) {
      btnExp.className = 'px-3.5 py-1.5 rounded-full text-xs sm:text-sm transition-all mode-pill-active-exp flex items-center gap-1.5';
      btnEng.className = 'px-3.5 py-1.5 rounded-full text-xs sm:text-sm transition-all text-slate-400 hover:text-slate-200 flex items-center gap-1.5';
      banner.className = 'mt-2.5 px-3.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200 flex items-center justify-between gap-2';
      bannerTxt.innerHTML = '<strong>Modo Explorador activo:</strong> Lenguaje cotidiano, analogías visuales e indicadores tipo semáforo sin fórmulas complejas.';
    } else {
      btnEng.className = 'px-3.5 py-1.5 rounded-full text-xs sm:text-sm transition-all mode-pill-active-eng flex items-center gap-1.5';
      btnExp.className = 'px-3.5 py-1.5 rounded-full text-xs sm:text-sm transition-all text-slate-400 hover:text-slate-200 flex items-center gap-1.5';
      banner.className = 'mt-2.5 px-3.5 py-1.5 rounded-lg bg-sky-500/10 border border-sky-500/25 text-xs text-sky-200 flex items-center justify-between gap-2';
      bannerTxt.innerHTML = '<strong>Modo Ingeniero activo:</strong> Ecuaciones de Schmid, tabla de los 12 sistemas, Arrhenius-Fick, Hume-Rothery y factor de estructura XRD.';
    }

    AF.Mapa.update();
    AF.Crystal.update();
    AF.Diffusio.update();
    AF.Hume.update();
    AF.XRD.update();
  }

  function switchTab(tabId) {
    if (!document.getElementById(tabId)) return;
    AF.state.activeTab = tabId;

    document.querySelectorAll('.tab-panel').forEach(p => {
      p.classList.add('hidden');
      p.classList.remove('panel-animate');
    });
    const target = document.getElementById(tabId);
    target.classList.remove('hidden');
    target.classList.add('panel-animate');

    document.querySelectorAll('.tab-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === tabId);
    });

    if (TAB_HASH[tabId] && global.location.hash !== TAB_HASH[tabId]) {
      try {
        history.replaceState(null, '', TAB_HASH[tabId]);
      } catch (_) {}
    }

    setTimeout(() => {
      if (tabId === 'tab-mapa') {
        AF.Mapa.update();
        AF.Mapa.resize();
      } else if (tabId === 'tab-crystal') {
        AF.Crystal.update();
        AF.Crystal.resize();
      } else if (tabId === 'tab-diffusio') {
        AF.Diffusio.update();
        AF.Diffusio.resize();
      } else if (tabId === 'tab-hume') {
        AF.Hume.update();
        AF.Hume.resize();
      } else if (tabId === 'tab-xrd') {
        AF.XRD.update();
        AF.XRD.resize();
      } else if (tabId === 'tab-juegos') {
        AF.Games.update();
        AF.Games.resize();
      }
    }, 35);
  }

  function loadElementInCrystal(el) {
    AF.state.crystal.structure = el.estructura === 'BCC' ? 'BCC' : 'FCC';
    AF.state.crystal.crss = Math.max(1, Math.min(80, el.tau_crss_mpa || 10));
    AF.state.crystal.sigma = Math.min(150, Math.max(10, Math.round(AF.state.crystal.crss * 3)));
    AF.state.crystal.selectedSysIndex = 0;
    AF.Crystal.syncInputs();
    switchTab('tab-crystal');
    showToast(`Cargado ${el.simbolo} (${el.estructura}) en CrystalSlip 3D`);
  }

  function loadElementInXRD(el) {
    AF.XRD.selectElement(el.simbolo);
    switchTab('tab-xrd');
    showToast(`Difractograma XRD calculado para ${el.simbolo}`);
  }

  function loadElementInHume(el) {
    if (el.tipo === 'intersticial') {
      AF.state.hume.solute = el.simbolo;
    } else {
      AF.state.hume.solvent = el.simbolo;
    }
    AF.Hume.update();
    switchTab('tab-hume');
  }

  function toggleAudio() {
    const on = AF.Audio.toggle();
    updateAudioButton(on);
    showToast(on ? 'Audio cristalográfico activado' : 'Audio silenciado');
  }

  function updateAudioButton(on) {
    const btn = document.getElementById('btn-toggle-audio');
    if (!btn) return;
    btn.innerHTML = on
      ? '<span class="text-sky-400">🔊</span><span class="hidden sm:inline">Audio</span>'
      : '<span class="text-slate-500">🔇</span><span class="hidden sm:inline">Silencio</span>';
    btn.title = on ? 'Silenciar audio Web API' : 'Activar audio Web API';
  }

  function openMethodology() {
    const modal = document.getElementById('modal-methodology');
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeMethodology() {
    const modal = document.getElementById('modal-methodology');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  function buildTechnicalReportMarkdown() {
    const P = AF.Physics;
    const cs = AF.state.crystal;
    const rows = P.computeSchmid(AF.state.data, cs.structure, cs.uvw, cs.sigma, cs.crss);
    const best = rows[0];

    const mechs = AF.state.data.mecanismos_difusion || [];
    const mech = mechs[AF.state.diffusion.mechIndex] || mechs[0];
    const diffRes = P.computeCaseDepth(
      AF.state.data,
      mech,
      AF.state.diffusion.T_c,
      AF.state.diffusion.time_h,
      AF.state.diffusion.Cs,
      AF.state.diffusion.C0,
      AF.state.diffusion.targetC
    );

    const els = AF.state.data.elementos || [];
    const solv = els.find(e => e.simbolo === AF.state.hume.solvent) || els[0];
    const sol = els.find(e => e.simbolo === AF.state.hume.solute) || els[1];
    const humeRes = P.evaluateHumeRothery(solv, sol);

    const xr = AF.state.xrd;
    const srcs = AF.state.data.fuentes_xrd || [];
    const src = srcs.find(s => s.id === xr.sourceId) || srcs[0];
    const xrdRes = P.computeXRD({
      structure: xr.structure,
      a_nm: xr.a_nm,
      c_nm: xr.c_nm,
      lambda_nm: src.lambda_nm,
      Z: xr.Z,
      crystallite_nm: xr.crystallite_nm
    });
    const top3 = xrdRes.peaks
      .slice(0, 3)
      .map(p => `${p.label} @ ${p.twoTheta.toFixed(2)}° (d=${p.d_nm.toFixed(4)} nm, I=${p.relI.toFixed(1)}%)`)
      .join('; ');

    const totalStars =
      AF.state.games.g1Best + AF.state.games.g2Best + AF.state.games.g3Best + AF.state.games.g4Best;

    return [
      '# Reporte Técnico — AtomForge',
      `Fecha: ${new Date().toLocaleString('es-MX')}`,
      `Autor del proyecto: Erick Basurto Valdivieso`,
      '',
      '## 1. CrystalSlip 3D (Ley de Schmid)',
      `- Estructura: ${cs.structure}`,
      `- Eje de carga: [${cs.uvw.join(' ')}] | σ = ${cs.sigma} MPa | τ_CRSS = ${cs.crss} MPa`,
      best
        ? `- Sistema más favorable: ${P.fmtIdx(best.plano, '()')}${P.fmtIdx(best.direccion, '[]')} (m = ${best.m.toFixed(4)}, τ_R = ${best.tauR.toFixed(2)} MPa → ${best.tauR > cs.crss ? 'FLUENCIA ACTIVA' : 'ELÁSTICO'})`
        : '',
      '',
      '## 2. DiffusioLab (Arrhenius y 2ª Ley de Fick)',
      `- Mecanismo: ${mech.nombre}`,
      `- Condiciones: T = ${AF.state.diffusion.T_c} °C | t = ${AF.state.diffusion.time_h} h | Cs = ${AF.state.diffusion.Cs} | C₀ = ${AF.state.diffusion.C0}`,
      `- Coeficiente D(T) = ${diffRes.D.toExponential(3)} m²/s | Longitud característica 2√(Dt) = ${diffRes.charLen.toFixed(3)} ${mech.unidad_prof}`,
      `- Profundidad efectiva x_eff = ${diffRes.depth.toFixed(3)} ${mech.unidad_prof}`,
      '',
      '## 3. Predictor Hume-Rothery / Hägg',
      `- Par evaluado: ${solv.simbolo} (solvente) + ${sol.simbolo} (soluto)`,
      `- Veredicto (${humeRes.score}/100): ${humeRes.titleEng}`,
      `- Métricas: Δr = ${humeRes.deltaRPct.toFixed(2)}%, r_B/r_A = ${humeRes.ratio.toFixed(3)}, Δχ = ${humeRes.deltaChi.toFixed(2)}`,
      '',
      '## 4. Simulador XRD (Ley de Bragg)',
      `- Cristal: ${xr.symbol} (${xr.structure}, a = ${xr.a_nm.toFixed(4)} nm) | Fuente: ${src.nombre} | Cristalito D = ${xr.crystallite_nm} nm`,
      `- Primeros picos: ${top3}`,
      '',
      `## 5. Desafíos Completados: ${totalStars} / 12 estrellas`
    ].join('\n');
  }

  function openReportModal() {
    const modal = document.getElementById('modal-report');
    const pre = document.getElementById('report-preview-text');
    if (!modal || !pre) return;
    pre.textContent = buildTechnicalReportMarkdown();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeReportModal() {
    const modal = document.getElementById('modal-report');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  async function loadAtomicData() {
    // En file:// nunca llamamos fetch() para evitar por completo errores CORS en consola.
    if (global.location.protocol !== 'file:' && typeof global.fetch === 'function') {
      try {
        const resp = await global.fetch('./datos_atomicos.json', { cache: 'no-cache' });
        if (resp.ok) {
          return await resp.json();
        }
      } catch (_) {}
    }
    if (global.ATOMFORGE_DATA) {
      return global.ATOMFORGE_DATA;
    }
    throw new Error('No se encontraron datos atómicos ni respaldo inline.');
  }

  async function boot() {
    try {
      AF.state.data = await loadAtomicData();
    } catch (err) {
      showToast('Error al cargar los datos atómicos.');
      return;
    }

    const data = AF.state.data;
    if (Array.isArray(data.autores) && data.autores.length) {
      document.getElementById('header-authors').textContent = data.autores.join(' · ');
    }

    if (data.metodologia) {
      document.getElementById('modal-meth-title').textContent = data.metodologia.titulo || 'Fundamentos y Metodología';
      document.getElementById('modal-meth-summary').textContent = data.metodologia.resumen || '';
      document.getElementById('modal-meth-steps').innerHTML = (data.metodologia.pasos || [])
        .map(
          p => `
        <div class="lab-subcard p-3.5">
          <div class="text-xs sm:text-sm font-bold text-sky-300 mb-1">${p.paso}</div>
          <p class="text-xs text-slate-300 leading-relaxed">${p.descripcion}</p>
        </div>
      `
        )
        .join('');
    }

    // Eventos globales
    const modalMeth = document.getElementById('modal-methodology');
    document.getElementById('btn-open-methodology').addEventListener('click', openMethodology);
    document.getElementById('btn-close-methodology').addEventListener('click', closeMethodology);
    document.getElementById('btn-close-methodology-bottom').addEventListener('click', closeMethodology);
    modalMeth.addEventListener('click', e => {
      if (e.target === modalMeth) closeMethodology();
    });

    const modalRep = document.getElementById('modal-report');
    document.getElementById('btn-open-report').addEventListener('click', openReportModal);
    document.getElementById('btn-close-report').addEventListener('click', closeReportModal);
    modalRep.addEventListener('click', e => {
      if (e.target === modalRep) closeReportModal();
    });

    document.getElementById('btn-copy-report').addEventListener('click', async () => {
      const txt = buildTechnicalReportMarkdown();
      try {
        await navigator.clipboard.writeText(txt);
        showToast('Reporte copiado al portapapeles en Markdown');
      } catch (_) {
        showToast('Usa el botón Descargar .md para guardar el reporte');
      }
    });

    document.getElementById('btn-download-report').addEventListener('click', () => {
      const txt = buildTechnicalReportMarkdown();
      const blob = new Blob([txt], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'AtomForge_Reporte_Tecnico.md';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Reporte descargado: AtomForge_Reporte_Tecnico.md');
    });

    document.getElementById('btn-mode-explorador').addEventListener('click', () => applyMode('explorador'));
    document.getElementById('btn-mode-ingeniero').addEventListener('click', () => applyMode('ingeniero'));

    document.getElementById('btn-toggle-audio').addEventListener('click', toggleAudio);
    updateAudioButton(AF.Audio.isEnabled());

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closeMethodology();
        closeReportModal();
      }
    });

    // Inicializar módulos
    AF.Mapa.init();
    AF.Crystal.init();
    AF.Diffusio.init();
    AF.Hume.init();
    AF.XRD.init();
    AF.Games.init();
    AF.CommandPalette.init();

    // Respetar hash inicial de URL si existe
    const hash = global.location.hash;
    const matchTab = Object.keys(TAB_HASH).find(k => TAB_HASH[k] === hash);
    applyMode('explorador');
    switchTab(matchTab || 'tab-mapa');

    global.addEventListener('resize', () => {
      if (AF.state.activeTab === 'tab-mapa') AF.Mapa.resize();
      else if (AF.state.activeTab === 'tab-crystal') AF.Crystal.resize();
      else if (AF.state.activeTab === 'tab-diffusio') AF.Diffusio.resize();
      else if (AF.state.activeTab === 'tab-hume') AF.Hume.resize();
      else if (AF.state.activeTab === 'tab-xrd') AF.XRD.resize();
      else if (AF.state.activeTab === 'tab-juegos') AF.Games.resize();
    });
  }

  AF.App = {
    switchTab,
    applyMode,
    loadElementInCrystal,
    loadElementInXRD,
    loadElementInHume,
    toggleAudio,
    openMethodology,
    openReportModal,
    showToast
  };

  global.addEventListener('DOMContentLoaded', boot);
})(window);
