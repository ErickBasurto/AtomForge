# AtomForge — Laboratorio Interactivo de Cristalografía y Difusión Atómica

¡Bienvenido a **AtomForge**! Una plataforma web interactiva diseñada para explorar, visualizar y poner a prueba cómo los defectos cristalinos, la orientación de los átomos y la difusión térmica gobiernan las propiedades reales de los metales y aleaciones.

🔗 **Explora la aplicación en vivo:** [https://erickbasurto.github.io/AtomForge/](https://erickbasurto.github.io/AtomForge/)

---

## Experiencia de Uso y Controles Globales

* **Selector Global `Modo Explorador` / `Modo Ingeniero`:** Cambia en vivo entre explicaciones cotidianas con analogías visuales e indicadores tipo semáforo, o el formalismo matemático completo (ley de Schmid, constantes de Arrhenius, solución analítica de Fick, Hume-Rothery y factor de estructura XRD).
* **Búsqueda Rápida (`Ctrl + K`):** Salta al instante a cualquier módulo, elemento del catálogo, dirección cristalográfica o caso industrial desde la paleta de comandos.
* **Fundamentos y Metodología + Exportación de Reporte:** Consulta las ecuaciones y supuestos físicos en el modal de metodología y descarga en Markdown (`.md`) un resumen técnico con los resultados de tu sesión.
* **Retroalimentación Sonora Opcional:** Efectos sutiles con Web Audio API al superar el esfuerzo cortante crítico, identificar picos XRD o completar desafíos (silenciables desde la barra superior).

---

## Módulos del Laboratorio

1. **Mapa Atómico (Defectos, Ashby y Casos Reales):**
   Contrasta defectos lineales (dislocaciones 1D) y puntuales (vacancias e intersticios 0D), explora un catálogo interactivo de **18 elementos** en un diagrama de propiedades tipo Ashby y carga directamente escenarios de **ingeniería aeroespacial** (álabes monocristalinos base Ni en `[001]`) e **ingeniería biomédica** (prótesis de titanio, nitruración y stents).
2. **CrystalSlip 3D (Ley de Schmid):**
   Visualizador 3D rotable para celdas **FCC** (`{111}<110>`) y **BCC** (`{110}<111>`). Calcula el factor de Schmid ($m = \cos\phi \cdot \cos\lambda$) para cualquier dirección `[u v w]`, anima el deslizamiento atómico cuando $\tau_R > \tau_{\text{CRSS}}$ y permite inspeccionar cada uno de los 12 sistemas en la tabla interactiva.
3. **DiffusioLab (Arrhenius y Segunda Ley de Fick):**
   Simulador de tratamientos termoquímicos (cementación, nitruración, dopaje en silicio e interdifusión) con presets industriales, animación microscópica en `HTML5 Canvas`, gráfica de concentración $C(x,t)$, diagrama global de Arrhenius y comparación contra curva de referencia fijada.
4. **Predictor de Solubilidad (Hume-Rothery y Hägg):**
   Evalúa compatibilidad sustitucional (diferencia de radios $\Delta r < 15\%$, estructura cristalina, electronegatividad $\Delta\chi$ y valencia) e intersticial ($r_B/r_A \le 0.59$), con esquema atómico 2D y mapa **Darken–Gurry**.
5. **Difracción de Rayos X (XRD / Ley de Bragg):**
   Genera difractogramas teóricos para redes FCC, BCC, HCP y Diamante usando distintas fuentes (`Cu Kα`, `Co Kα`, `Mo Kα`, `Cr Kα`), muestra reflexiones extinguidas por factor de estructura $|F_{hkl}|^2$, ensanchamiento de **Scherrer** y una animación en vivo de interferencia constructiva de Bragg.
6. **Laboratorio de Desafíos (4 Minijuegos):**
   Pon a prueba tus conocimientos en *Misión: Orienta el Cristal*, *Maestro del Horno*, *Arquitecto de Aleaciones* y *Detective de Rayos X*, acumulando hasta 12 estrellas.

---

## Uso Local Sin Compilación

AtomForge funciona como una aplicación web **100% estática** (`HTML5`, `Tailwind CSS` vía CDN, `Plotly.js`, `Canvas` y JavaScript vanilla), sin dependencias de Node.js ni pasos de compilación:

* **Abrir directamente:** Haz doble clic en `index.html` para abrirlo localmente bajo `file://`. El archivo `js/data-fallback.js` incluye los datos sincronizados para evitar errores CORS en la consola.
* **Servidor local opcional:** También puedes servir la carpeta raíz con cualquier servidor estático (por ejemplo, `python -m http.server`) para que cargue `datos_atomicos.json` vía `fetch`.

---

## Estructura del Repositorio

* `index.html` — Estructura principal de la aplicación web modular.
* `css/styles.css` — Estilos personalizados, tema oscuro de laboratorio, controles y animaciones.
* `js/data-fallback.js` — Respaldo sincronizado de `datos_atomicos.json` para ejecución offline y `file://`.
* `js/physics.js` — Motor de cálculo cristalográfico, difusión, Hume-Rothery y difracción XRD.
* `js/module-mapa.js`, `js/module-crystal.js`, `js/module-diffusio.js`, `js/module-hume.js`, `js/module-xrd.js`, `js/module-games.js` — Controladores independientes por módulo.
* `js/command-palette.js`, `js/audio.js`, `js/app.js` — Búsqueda rápida `Ctrl + K`, audio Web API y orquestación global.
* `datos_atomicos.json` — Base de datos física y cristalográfica exportada.
* `generar_datos_atomicos.py` y `armar_web.py` — Scripts en Python para regenerar los datos atómicos y sincronizar `js/data-fallback.js`.

---

## Créditos

* **Autor y creador del proyecto:** **Erick Basurto Valdivieso**
* **Recurso de desarrollo e ingeniería asistida:** **Google Antigravity (v2.10.0) impulsado por Gemini 4 Neon**
