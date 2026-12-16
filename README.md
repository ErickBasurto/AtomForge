<div align="center">

# ⚛️ AtomForge
### *Laboratorio Interactivo de Cristalografía y Difusión Atómica*

<p>
  <a href="https://erickbasurto.github.io/AtomForge/">
    <img src="https://img.shields.io/badge/🚀_Explorar_en_Vivo-GitHub_Pages-38BDF8?style=for-the-badge" alt="Explorar AtomForge en vivo"/>
  </a>
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5"/>
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS"/>
  <img src="https://img.shields.io/badge/Plotly.js_3D-3F4F75?style=for-the-badge&logo=plotly&logoColor=white" alt="Plotly.js"/>
  <img src="https://img.shields.io/badge/Vanilla_JS-F59E0B?style=for-the-badge&logo=javascript&logoColor=070D1A" alt="JavaScript Vanilla"/>
  <img src="https://img.shields.io/badge/100%25_Estático-Sin_CORS-10B981?style=for-the-badge" alt="100% Estático y sin CORS"/>
</p>

<p>
  <a href="#-módulos-del-laboratorio">🧪 Módulos</a> •
  <a href="#-controles-globales-y-experiencia-dual">🎛️ Controles</a> •
  <a href="#-pruébalo-localmente-en-segundos">⚡ Uso Local</a> •
  <a href="#-estructura-del-repositorio">📁 Estructura</a> •
  <a href="#-créditos">✨ Créditos</a>
</p>

</div>

---

¡Bienvenido a **AtomForge**! 👋 Este laboratorio web interactivo nace para hacer visibles —y manipulables en tiempo real— los fenómenos invisibles que gobiernan los metales y aleaciones: desde cómo se deslizan los planos atómicos cuando doblas una pieza, hasta cómo viajan los átomos dentro de un horno o cómo los rayos X revelan la huella secreta de cada cristal.

> [!TIP]
> **¿Nuevo en el tema o buscando cálculo de ingeniería?** Usa el selector superior **🧭 Modo Explorador ↔ ⚙️ Modo Ingeniero** para cambiar al instante entre explicaciones cotidianas con semáforos visuales y todo el formalismo matemático. Además, presiona **`Ctrl + K`** en cualquier momento para saltar directo a cualquier elemento, dirección o simulador.

---

## 🧪 Módulos del Laboratorio

| # | Módulo | Enfoque Principal | Tecnologías Visuales | Color |
| :-: | :--- | :--- | :--- | :---: |
| **1** | 🗺️ **Mapa Atómico** | Defectos 1D/0D, catálogo de 18 elementos y casos reales | Diagrama Ashby + Inspector | ![Cyan](https://img.shields.io/badge/-Cian-38BDF8?style=flat-square) |
| **2** | 🧊 **CrystalSlip 3D** | Planos FCC `{111}<110>`, BCC `{110}<111>` y Ley de Schmid | Celda 3D rotable + Barras | ![Amber](https://img.shields.io/badge/-Ámbar-F59E0B?style=flat-square) |
| **3** | 🔥 **DiffusioLab** | Ecuación de Arrhenius, Segunda Ley de Fick y tratamientos | Canvas 2D vivo + Fick + Arrhenius | ![Emerald](https://img.shields.io/badge/-Esmeralda-10B981?style=flat-square) |
| **4** | ⚗️ **Hume-Rothery** | Predictor de solubilidad sólida sustitucional e intersticial | Red atómica 2D + Darken–Gurry | ![Violet](https://img.shields.io/badge/-Violeta-A78BFA?style=flat-square) |
| **5** | 📡 **Difracción XRD** | Ley de Bragg, extinciones sistemáticas y Scherrer | Difractograma + Onda de Bragg | ![Indigo](https://img.shields.io/badge/-Índigo-818CF8?style=flat-square) |
| **6** | 🎮 **Desafíos** | 4 minijuegos interactivos con evaluación y estrellas | Medidores dinámicos + Espectros | ![Rose](https://img.shields.io/badge/-Rosa-F43F5E?style=flat-square) |

### Detalle de cada estación

* **1. 🗺️ Mapa Atómico (Defectos, Ashby y Casos Reales):**
  Contrasta visualmente los defectos lineales (dislocaciones 1D) frente a los puntuales (vacancias e intersticios 0D). Explora un catálogo filtrable de **18 elementos** en un mapa interactivo tipo Ashby y carga en un clic escenarios reales de **✈️ ingeniería aeroespacial** (álabes monocristalinos base Ni en `[001]`) y **🧬 ingeniería biomédica** (prótesis de titanio, nitruración y stents).
* **2. 🧊 CrystalSlip 3D (Ley de Schmid):**
  Rota libremente celdas unitarias **FCC** (`{111}<110>`) y **BCC** (`{110}<111>`), ingresa cualquier dirección de carga `[u v w]`, anima el deslizamiento atómico cuando $\tau_R > \tau_{\text{CRSS}}$ e inspecciona los 12 sistemas cristalinos en la tabla interactiva.
* **3. 🔥 DiffusioLab (Arrhenius y Segunda Ley de Fick):**
  Simula cementación, nitruración, dopaje en silicio e interdifusión con presets industriales. Observa los saltos atómicos en `HTML5 Canvas`, analiza la curva $C(x,t)$, consulta el diagrama global de Arrhenius y fija una curva de referencia para comparar tratamientos.
* **4. ⚗️ Predictor de Solubilidad (Hume-Rothery y Hägg):**
  Combina cualquier par solvente–soluto para evaluar compatibilidad de tamaño ($\Delta r < 15\%$), red cristalina, electronegatividad ($\Delta\chi$) y valencia, así como ocupación intersticial ($r_B/r_A \le 0.59$), acompañado de un esquema 2D y el mapa **Darken–Gurry**.
* **5. 📡 Difracción de Rayos X (XRD / Ley de Bragg):**
  Simula difractogramas teóricos para redes FCC, BCC, HCP y Diamante con fuentes `Cu Kα`, `Co Kα`, `Mo Kα` y `Cr Kα`. Identifica reflexiones extinguidas por factor de estructura $|F_{hkl}|^2$, ensanchamiento por tamaño de cristalito (**Scherrer**) e interferencia constructiva animada.
* **6. 🎮 Laboratorio de Desafíos (4 Minijuegos):**
  Pon a prueba tu criterio en *Misión: Orienta el Cristal*, *Maestro del Horno*, *Arquitecto de Aleaciones* y *Detective de Rayos X*, reuniendo hasta **12 ★** y subiendo de rango.

---

## 🎛️ Controles Globales y Experiencia Dual

* **🧭 Modo Explorador / ⚙️ Modo Ingeniero:** Adapta textos, tarjetas, métricas y fórmulas en todos los módulos sin recargar la página.
* **🔍 Búsqueda Rápida (`Ctrl + K`):** Encuentra al instante módulos, metales, direcciones `[u v w]` o acciones.
* **📘 Fundamentos y Metodología:** Modal científico con las ecuaciones y supuestos de cada simulador.
* **📝 Exportar Reporte Técnico (`.md`):** Compila en Markdown todos los resultados actuales de tu sesión para copiarlos o descargarlos.
* **🔊 Audio Web API Opcional:** Efectos sonoros sutiles al activarse la fluencia plástica, seleccionar picos XRD o superar retos (silenciable en un clic).

---

## ⚡ Pruébalo Localmente en Segundos

AtomForge es una aplicación web **100% estática**, sin Node.js, sin compiladores y sin pasos de build:

1. **Apertura directa (recomendada para uso rápido):**
   Descarga o clona el repositorio y haz **doble clic en `index.html`** (`file://`). El archivo `js/data-fallback.js` respalda los datos atómicos para funcionar offline y con **0 errores CORS** en consola.
2. **Servidor local opcional:**
   Si prefieres servir los archivos por HTTP para que cargue `datos_atomicos.json` vía `fetch`:
   ```bash
   python -m http.server 8000
   ```
   Y abre `http://localhost:8000` en tu navegador.

---

## 📁 Estructura del Repositorio

```text
AtomForge/
├── index.html                  # 🧩 Estructura principal de la app web (6 módulos)
├── README.md                   # 📖 Guía visual del proyecto
├── datos_atomicos.json         # 🧪 Constantes físicas, 18 elementos, sistemas FCC/BCC y tabla erf
├── generar_datos_atomicos.py   # 🐍 Script en Python para regenerar datos_atomicos.json
├── armar_web.py                # 🔄 Sincronizador de js/data-fallback.js y validador estático
├── css/
│   └── styles.css              # 🎨 Tema oscuro de laboratorio, gradientes, sliders y animaciones
└── js/
    ├── data-fallback.js        # 💾 Respaldo local sincronizado (sin CORS en file://)
    ├── physics.js              # ⚙️ Cálculos de Schmid, Fick/Arrhenius, Hume-Rothery y XRD Bragg
    ├── audio.js                # 🔊 Síntesis de audio sutil con Web Audio API
    ├── command-palette.js      # 🔍 Buscador rápido Ctrl + K
    ├── module-mapa.js          # 🗺️ Controlador de Mapa Atómico y gráfico Ashby
    ├── module-crystal.js       # 🧊 Controlador de CrystalSlip 3D
    ├── module-diffusio.js      # 🔥 Controlador de DiffusioLab (Canvas + Fick + Arrhenius)
    ├── module-hume.js          # ⚗️ Controlador de Hume-Rothery y Darken–Gurry
    ├── module-xrd.js           # 📡 Controlador de Difracción XRD y ondas de Bragg
    ├── module-games.js         # 🎮 Controlador de los 4 minijuegos interactivos
    └── app.js                  # 🧭 Orquestación global, modo dual, modales y reporte .md
```

---

## ✨ Créditos

<div align="center">

| Rol | Reconocimiento |
| :--- | :--- |
| 👨‍💻 **Autor y creador del proyecto** | **Erick Basurto Valdivieso** |
| 🤖 **Desarrollo e ingeniería asistida** | **Google Antigravity (v2.10.0) impulsado por Gemini 4 Neon** |

</div>
