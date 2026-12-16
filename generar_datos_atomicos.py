import json
import math
from pathlib import Path
import numpy as np


def generar_sistemas_fcc():
    """Genera los 12 sistemas compactos {111}<110> de la red FCC."""
    planos = [
        [1, 1, 1],
        [-1, 1, 1],
        [1, -1, 1],
        [1, 1, -1],
    ]
    candidatos = [
        [1, -1, 0], [1, 0, -1], [0, 1, -1],
        [1, 1, 0], [1, 0, 1], [0, 1, 1],
    ]
    sistemas = []
    for n in planos:
        dirs_validas = [s for s in candidatos if np.dot(n, s) == 0]
        for s in dirs_validas:
            sistemas.append({"plano": n, "direccion": s})
    return sistemas


def generar_sistemas_bcc():
    """Genera los 12 sistemas primarios {110}<111> de la red BCC."""
    planos = [
        [1, 1, 0], [1, -1, 0],
        [1, 0, 1], [1, 0, -1],
        [0, 1, 1], [0, 1, -1],
    ]
    candidatos = [
        [1, 1, 1], [-1, 1, 1], [1, -1, 1], [1, 1, -1],
    ]
    sistemas = []
    for n in planos:
        dirs_validas = [s for s in candidatos if np.dot(n, s) == 0]
        for s in dirs_validas:
            sistemas.append({"plano": n, "direccion": s})
    return sistemas


def calcular_schmid_direccion(uvw, sistemas):
    """Calcula y ordena los factores de Schmid para un eje de carga [u v w]."""
    u = np.array(uvw, dtype=float)
    u_norm = np.linalg.norm(u)
    resultados = []
    for idx, sys in enumerate(sistemas, start=1):
        n = np.array(sys["plano"], dtype=float)
        s = np.array(sys["direccion"], dtype=float)
        cos_phi = abs(float(np.dot(u, n))) / (u_norm * float(np.linalg.norm(n)))
        cos_lam = abs(float(np.dot(u, s))) / (u_norm * float(np.linalg.norm(s)))
        m = cos_phi * cos_lam
        resultados.append({
            "id": idx,
            "plano": sys["plano"],
            "direccion": sys["direccion"],
            "cos_phi": round(cos_phi, 4),
            "cos_lambda": round(cos_lam, 4),
            "m": round(m, 4),
        })
    resultados.sort(key=lambda x: x["m"], reverse=True)
    return resultados


def main():
    carpeta = Path(__file__).resolve().parent
    salida = carpeta / "datos_atomicos.json"

    sistemas_fcc = generar_sistemas_fcc()
    sistemas_bcc = generar_sistemas_bcc()

    # 1. Catálogo científico de 18 elementos y fases de referencia (Callister / NIST)
    elementos = [
        {
            "simbolo": "Cu",
            "nombre": "Cobre",
            "nombre_largo": "Cobre puro (monocristal)",
            "Z": 29,
            "masa_atomica": 63.546,
            "estructura": "FCC",
            "parametro_red_nm": 0.3615,
            "c_nm": None,
            "fea": 0.74,
            "radio_atomico_nm": 0.1278,
            "electronegatividad": 1.90,
            "valencia": 1,
            "modulo_young_gpa": 110,
            "punto_fusion_c": 1085,
            "densidad_g_cm3": 8.96,
            "tau_crss_mpa": 0.70,
            "tipo": "metal",
            "uso": "Conductores eléctricos de alta pureza y estudio clásico de deslizamiento {111}<110>",
        },
        {
            "simbolo": "Ni",
            "nombre": "Níquel",
            "nombre_largo": "Níquel / Superaleación base Ni",
            "Z": 28,
            "masa_atomica": 58.693,
            "estructura": "FCC",
            "parametro_red_nm": 0.3524,
            "c_nm": None,
            "fea": 0.74,
            "radio_atomico_nm": 0.1246,
            "electronegatividad": 1.91,
            "valencia": 2,
            "modulo_young_gpa": 207,
            "punto_fusion_c": 1455,
            "densidad_g_cm3": 8.90,
            "tau_crss_mpa": 3.20,
            "tipo": "metal",
            "uso": "Álabes monocristalinos orientados en [001] para turbinas aeronáuticas",
        },
        {
            "simbolo": "Al",
            "nombre": "Aluminio",
            "nombre_largo": "Aluminio puro (monocristal)",
            "Z": 13,
            "masa_atomica": 26.982,
            "estructura": "FCC",
            "parametro_red_nm": 0.4049,
            "c_nm": None,
            "fea": 0.74,
            "radio_atomico_nm": 0.1431,
            "electronegatividad": 1.61,
            "valencia": 3,
            "modulo_young_gpa": 69,
            "punto_fusion_c": 660,
            "densidad_g_cm3": 2.70,
            "tau_crss_mpa": 0.78,
            "tipo": "metal",
            "uso": "Fuselajes aeroespaciales ligeros, tanques criogénicos y ductilidad a baja T",
        },
        {
            "simbolo": "Ag",
            "nombre": "Plata",
            "nombre_largo": "Plata pura",
            "Z": 47,
            "masa_atomica": 107.868,
            "estructura": "FCC",
            "parametro_red_nm": 0.4086,
            "c_nm": None,
            "fea": 0.74,
            "radio_atomico_nm": 0.1445,
            "electronegatividad": 1.93,
            "valencia": 1,
            "modulo_young_gpa": 83,
            "punto_fusion_c": 962,
            "densidad_g_cm3": 10.49,
            "tau_crss_mpa": 0.48,
            "tipo": "metal",
            "uso": "Contactos eléctricos de ultra-baja resistencia y soldaduras eutécticas Cu–Ag",
        },
        {
            "simbolo": "Au",
            "nombre": "Oro",
            "nombre_largo": "Oro puro",
            "Z": 79,
            "masa_atomica": 196.967,
            "estructura": "FCC",
            "parametro_red_nm": 0.4078,
            "c_nm": None,
            "fea": 0.74,
            "radio_atomico_nm": 0.1442,
            "electronegatividad": 2.54,
            "valencia": 1,
            "modulo_young_gpa": 79,
            "punto_fusion_c": 1064,
            "densidad_g_cm3": 19.30,
            "tau_crss_mpa": 0.90,
            "tipo": "metal",
            "uso": "Interconexiones microelectrónicas resistentes a oxidación y biomateriales inertes",
        },
        {
            "simbolo": "Fe-γ",
            "nombre": "Hierro Austenítico",
            "nombre_largo": "Hierro Austenítico (> 912 °C)",
            "Z": 26,
            "masa_atomica": 55.845,
            "estructura": "FCC",
            "parametro_red_nm": 0.3589,
            "c_nm": None,
            "fea": 0.74,
            "radio_atomico_nm": 0.1269,
            "electronegatividad": 1.83,
            "valencia": 2,
            "modulo_young_gpa": 195,
            "punto_fusion_c": 1538,
            "densidad_g_cm3": 8.00,
            "tau_crss_mpa": 12.00,
            "tipo": "metal",
            "uso": "Fase huésped para tratamientos de cementación, aceros inoxidables y temple",
        },
        {
            "simbolo": "Fe-α",
            "nombre": "Hierro Ferrítico",
            "nombre_largo": "Hierro Ferrítico (a temperatura ambiente)",
            "Z": 26,
            "masa_atomica": 55.845,
            "estructura": "BCC",
            "parametro_red_nm": 0.2866,
            "c_nm": None,
            "fea": 0.68,
            "radio_atomico_nm": 0.1241,
            "electronegatividad": 1.83,
            "valencia": 2,
            "modulo_young_gpa": 211,
            "punto_fusion_c": 1538,
            "densidad_g_cm3": 7.87,
            "tau_crss_mpa": 27.50,
            "tipo": "metal",
            "uso": "Matriz base de aceros al carbono; exhibe transición dúctil-frágil a baja T",
        },
        {
            "simbolo": "Cr",
            "nombre": "Cromo",
            "nombre_largo": "Cromo BCC",
            "Z": 24,
            "masa_atomica": 51.996,
            "estructura": "BCC",
            "parametro_red_nm": 0.2885,
            "c_nm": None,
            "fea": 0.68,
            "radio_atomico_nm": 0.1249,
            "electronegatividad": 1.66,
            "valencia": 3,
            "modulo_young_gpa": 279,
            "punto_fusion_c": 1907,
            "densidad_g_cm3": 7.19,
            "tau_crss_mpa": 35.00,
            "tipo": "metal",
            "uso": "Aleante pasivador en aceros inoxidables y superaleaciones resistentes a corrosión",
        },
        {
            "simbolo": "W",
            "nombre": "Tungsteno",
            "nombre_largo": "Tungsteno (Wolframio)",
            "Z": 74,
            "masa_atomica": 183.840,
            "estructura": "BCC",
            "parametro_red_nm": 0.3165,
            "c_nm": None,
            "fea": 0.68,
            "radio_atomico_nm": 0.1371,
            "electronegatividad": 2.36,
            "valencia": 6,
            "modulo_young_gpa": 411,
            "punto_fusion_c": 3422,
            "densidad_g_cm3": 19.25,
            "tau_crss_mpa": 55.00,
            "tipo": "metal",
            "uso": "Toberas aeroespaciales, blancos de rayos X y componentes refractarios extremos",
        },
        {
            "simbolo": "Mo",
            "nombre": "Molibdeno",
            "nombre_largo": "Molibdeno BCC",
            "Z": 42,
            "masa_atomica": 95.950,
            "estructura": "BCC",
            "parametro_red_nm": 0.3147,
            "c_nm": None,
            "fea": 0.68,
            "radio_atomico_nm": 0.1363,
            "electronegatividad": 2.16,
            "valencia": 6,
            "modulo_young_gpa": 329,
            "punto_fusion_c": 2623,
            "densidad_g_cm3": 10.28,
            "tau_crss_mpa": 42.00,
            "tipo": "metal",
            "uso": "Ánodos rotatorios de difracción, herramental térmico y aleaciones W–Mo",
        },
        {
            "simbolo": "Ti-β",
            "nombre": "Titanio Beta",
            "nombre_largo": "Titanio Fase Beta (> 882 °C / aleado)",
            "Z": 22,
            "masa_atomica": 47.867,
            "estructura": "BCC",
            "parametro_red_nm": 0.3306,
            "c_nm": None,
            "fea": 0.68,
            "radio_atomico_nm": 0.1432,
            "electronegatividad": 1.54,
            "valencia": 4,
            "modulo_young_gpa": 82,
            "punto_fusion_c": 1668,
            "densidad_g_cm3": 4.35,
            "tau_crss_mpa": 32.00,
            "tipo": "metal",
            "uso": "Prótesis ortopédicas de bajo módulo elástico para evitar apantallamiento de tensiones",
        },
        {
            "simbolo": "Ti-α",
            "nombre": "Titanio Alfa",
            "nombre_largo": "Titanio Fase Alfa (HCP)",
            "Z": 22,
            "masa_atomica": 47.867,
            "estructura": "HCP",
            "parametro_red_nm": 0.2951,
            "c_nm": 0.4684,
            "fea": 0.74,
            "radio_atomico_nm": 0.1475,
            "electronegatividad": 1.54,
            "valencia": 4,
            "modulo_young_gpa": 116,
            "punto_fusion_c": 1668,
            "densidad_g_cm3": 4.51,
            "tau_crss_mpa": 21.00,
            "tipo": "metal",
            "uso": "Implantes biomédicos Ti-6Al-4V y estructuras aeronáuticas de alta relación resistencia/peso",
        },
        {
            "simbolo": "Mg",
            "nombre": "Magnesio",
            "nombre_largo": "Magnesio HCP",
            "Z": 12,
            "masa_atomica": 24.305,
            "estructura": "HCP",
            "parametro_red_nm": 0.3209,
            "c_nm": 0.5211,
            "fea": 0.74,
            "radio_atomico_nm": 0.1604,
            "electronegatividad": 1.31,
            "valencia": 2,
            "modulo_young_gpa": 45,
            "punto_fusion_c": 650,
            "densidad_g_cm3": 1.74,
            "tau_crss_mpa": 0.81,
            "tipo": "metal",
            "uso": "Aleaciones ultraligeras automotrices y stents bioabsorbibles de última generación",
        },
        {
            "simbolo": "Zn",
            "nombre": "Zinc",
            "nombre_largo": "Zinc HCP",
            "Z": 30,
            "masa_atomica": 65.380,
            "estructura": "HCP",
            "parametro_red_nm": 0.2665,
            "c_nm": 0.4947,
            "fea": 0.74,
            "radio_atomico_nm": 0.1332,
            "electronegatividad": 1.65,
            "valencia": 2,
            "modulo_young_gpa": 108,
            "punto_fusion_c": 420,
            "densidad_g_cm3": 7.14,
            "tau_crss_mpa": 0.18,
            "tipo": "metal",
            "uso": "Latones Cu–Zn de alta maquinabilidad y recubrimientos galvánicos anticorrosivos",
        },
        {
            "simbolo": "Si",
            "nombre": "Silicio",
            "nombre_largo": "Silicio monocristalino (Diamante)",
            "Z": 14,
            "masa_atomica": 28.085,
            "estructura": "Diamante",
            "parametro_red_nm": 0.5431,
            "c_nm": None,
            "fea": 0.34,
            "radio_atomico_nm": 0.1176,
            "electronegatividad": 1.90,
            "valencia": 4,
            "modulo_young_gpa": 165,
            "punto_fusion_c": 1414,
            "densidad_g_cm3": 2.33,
            "tau_crss_mpa": 85.00,
            "tipo": "semiconductor",
            "uso": "Obleas monocristalinas para microelectrónica CMOS dopadas térmicamente con B y P",
        },
        {
            "simbolo": "C",
            "nombre": "Carbono",
            "nombre_largo": "Carbono (soluto intersticial)",
            "Z": 6,
            "masa_atomica": 12.011,
            "estructura": "Intersticial",
            "parametro_red_nm": 0.3567,
            "c_nm": None,
            "fea": 0.34,
            "radio_atomico_nm": 0.0710,
            "electronegatividad": 2.55,
            "valencia": 4,
            "modulo_young_gpa": 1050,
            "punto_fusion_c": 3550,
            "densidad_g_cm3": 2.26,
            "tau_crss_mpa": None,
            "tipo": "intersticial",
            "uso": "Soluto intersticial clave en cementación y endurecimiento martensítico de aceros",
        },
        {
            "simbolo": "N",
            "nombre": "Nitrógeno",
            "nombre_largo": "Nitrógeno (soluto intersticial)",
            "Z": 7,
            "masa_atomica": 14.007,
            "estructura": "Intersticial",
            "parametro_red_nm": None,
            "c_nm": None,
            "fea": None,
            "radio_atomico_nm": 0.0650,
            "electronegatividad": 3.04,
            "valencia": 3,
            "modulo_young_gpa": None,
            "punto_fusion_c": -210,
            "densidad_g_cm3": 0.00125,
            "tau_crss_mpa": None,
            "tipo": "intersticial",
            "uso": "Difunde en ferrita (nitruración) y forma capas duras de nitruros en titanio y acero",
        },
        {
            "simbolo": "B",
            "nombre": "Boro",
            "nombre_largo": "Boro (dopante / intersticial)",
            "Z": 5,
            "masa_atomica": 10.810,
            "estructura": "Intersticial",
            "parametro_red_nm": None,
            "c_nm": None,
            "fea": None,
            "radio_atomico_nm": 0.0850,
            "electronegatividad": 2.04,
            "valencia": 3,
            "modulo_young_gpa": 400,
            "punto_fusion_c": 2076,
            "densidad_g_cm3": 2.34,
            "tau_crss_mpa": None,
            "tipo": "intersticial",
            "uso": "Dopante aceptor tipo-P en silicio y elemento endurecedor en boruración superficial",
        },
    ]

    # Metales base destacados (mantiene compatibilidad directa con vistas clásicas)
    simbolos_base = {"Cu", "Al", "Ni", "Fe-α", "Fe-γ"}
    metales_base = [
        {
            "simbolo": el["simbolo"],
            "nombre": el["nombre_largo"],
            "estructura": el["estructura"],
            "parametro_red_nm": el["parametro_red_nm"],
            "fea": el["fea"],
            "tau_crss_mpa": el["tau_crss_mpa"],
            "uso": el["uso"],
        }
        for el in elementos if el["simbolo"] in simbolos_base
    ]

    # 2. Direcciones precargadas de carga uniaxial
    direcciones_preset = [
        {"etiqueta": "[1 0 0] — Eje cúbico (orientación de álabes monocristalinos)", "uvw": [1, 0, 0]},
        {"etiqueta": "[1 1 0] — Diagonal de cara", "uvw": [1, 1, 0]},
        {"etiqueta": "[1 1 1] — Diagonal principal del cubo", "uvw": [1, 1, 1]},
        {"etiqueta": "[3 2 1] — Dirección asimétrica (alta actividad de deslizamiento)", "uvw": [3, 2, 1]},
        {"etiqueta": "[2 2 3] — Dirección oblicua de alto índice", "uvw": [2, 2, 3]},
    ]

    ejemplos_schmid = {
        "FCC_321": calcular_schmid_direccion([3, 2, 1], sistemas_fcc)[:4],
        "BCC_321": calcular_schmid_direccion([3, 2, 1], sistemas_bcc)[:4],
        "FCC_100": calcular_schmid_direccion([1, 0, 0], sistemas_fcc)[:4],
    }

    # 3. Parámetros de difusión atómica (Arrhenius + Segunda Ley de Fick)
    mecanismos_difusion = [
        {
            "id": "C_en_Fe_gamma",
            "nombre": "Carbono intersticial en Fe-γ (Austenita FCC)",
            "preset_tag": "Cementación de Engranes",
            "descripcion": "Proceso industrial estándar de cementación (850–1000 °C). Aunque la red FCC es más compacta (FEA=0.74), disuelve hasta 2.14% C y evita crecimiento excesivo de grano.",
            "D0": 2.3e-5,
            "Qd": 148000.0,
            "T_min_c": 850,
            "T_max_c": 1000,
            "T_default_c": 925,
            "t_default_h": 6.0,
            "C0_default": 0.15,
            "Cs_default": 1.00,
            "target_default": 0.40,
            "unidad_prof": "mm",
            "unidad_conc": "% peso C",
            "cs_min": 0.45,
            "cs_max": 1.80,
            "cs_step": 0.05,
            "c0_min": 0.05,
            "c0_max": 0.35,
            "c0_step": 0.01,
            "tipo_difusion": "intersticial",
        },
        {
            "id": "N_en_Fe_alpha",
            "nombre": "Nitruración en Fe-α (Nitrógeno en Ferrita BCC)",
            "preset_tag": "Nitruración de Precisión",
            "descripcion": "Endurecimiento superficial a baja temperatura (480–580 °C) sin necesidad de temple posterior, evitando distorsiones geométricas en engranes e implantes biomédicos.",
            "D0": 3.0e-7,
            "Qd": 76150.0,
            "T_min_c": 480,
            "T_max_c": 580,
            "T_default_c": 530,
            "t_default_h": 10.0,
            "C0_default": 0.01,
            "Cs_default": 0.60,
            "target_default": 0.25,
            "unidad_prof": "mm",
            "unidad_conc": "% peso N",
            "cs_min": 0.20,
            "cs_max": 1.20,
            "cs_step": 0.02,
            "c0_min": 0.00,
            "c0_max": 0.20,
            "c0_step": 0.01,
            "tipo_difusion": "intersticial",
        },
        {
            "id": "C_en_Fe_alpha",
            "nombre": "Carbono intersticial en Fe-α (Ferrita BCC)",
            "preset_tag": "Difusión Rápida BCC",
            "descripcion": "Difusión en red BCC más abierta (FEA=0.68): requiere menor energía de activación (80 kJ/mol), por lo que el carbono salta rápido, aunque su solubilidad máxima es muy baja (0.022% C).",
            "D0": 6.2e-7,
            "Qd": 80000.0,
            "T_min_c": 500,
            "T_max_c": 720,
            "T_default_c": 650,
            "t_default_h": 4.0,
            "C0_default": 0.005,
            "Cs_default": 0.022,
            "target_default": 0.013,
            "unidad_prof": "mm",
            "unidad_conc": "% peso C",
            "cs_min": 0.008,
            "cs_max": 0.025,
            "cs_step": 0.001,
            "c0_min": 0.001,
            "c0_max": 0.015,
            "c0_step": 0.001,
            "tipo_difusion": "intersticial",
        },
        {
            "id": "B_en_Si",
            "nombre": "Dopaje de Silicio Tipo-P (Boro sustitucional en Si)",
            "preset_tag": "Dopaje Si (Tipo-P)",
            "descripcion": "Proceso microelectrónico CMOS para crear uniones P-N. Por ser sustitucional en enlaces covalentes de Si, requiere altas temperaturas (950–1200 °C) y opera en escala micrométrica (µm).",
            "D0": 7.6e-5,
            "Qd": 333800.0,
            "T_min_c": 950,
            "T_max_c": 1200,
            "T_default_c": 1080,
            "t_default_h": 1.5,
            "C0_default": 0.01,
            "Cs_default": 10.0,
            "target_default": 0.50,
            "unidad_prof": "µm",
            "unidad_conc": "×10¹⁹ at/cm³",
            "cs_min": 2.0,
            "cs_max": 20.0,
            "cs_step": 0.5,
            "c0_min": 0.00,
            "c0_max": 1.0,
            "c0_step": 0.05,
            "tipo_difusion": "sustitucional",
        },
        {
            "id": "P_en_Si",
            "nombre": "Dopaje de Silicio Tipo-N (Fósforo sustitucional en Si)",
            "preset_tag": "Dopaje Si (Tipo-N)",
            "descripcion": "Difusión de donadores de electrones en obleas monocristalinas de silicio para formar emisores de celdas solares y canales tipo-N en transistores.",
            "D0": 3.85e-4,
            "Qd": 353100.0,
            "T_min_c": 950,
            "T_max_c": 1200,
            "T_default_c": 1100,
            "t_default_h": 1.5,
            "C0_default": 0.01,
            "Cs_default": 10.0,
            "target_default": 0.50,
            "unidad_prof": "µm",
            "unidad_conc": "×10¹⁹ at/cm³",
            "cs_min": 2.0,
            "cs_max": 20.0,
            "cs_step": 0.5,
            "c0_min": 0.00,
            "c0_max": 1.0,
            "c0_step": 0.05,
            "tipo_difusion": "sustitucional",
        },
        {
            "id": "Cu_en_Ni",
            "nombre": "Interdifusión Sustitucional Cu en Ni (Monel / Recubrimientos)",
            "preset_tag": "Interdifusión Cu–Ni",
            "descripcion": "Difusión por mecanismo de vacancias entre dos metales completamente solubles (Hume-Rothery). Su alta energía de activación (256 kJ/mol) exige temperaturas cercanas a 1000 °C.",
            "D0": 2.7e-5,
            "Qd": 256000.0,
            "T_min_c": 800,
            "T_max_c": 1150,
            "T_default_c": 1000,
            "t_default_h": 8.0,
            "C0_default": 0.0,
            "Cs_default": 100.0,
            "target_default": 25.0,
            "unidad_prof": "µm",
            "unidad_conc": "% at. Cu",
            "cs_min": 40.0,
            "cs_max": 100.0,
            "cs_step": 5.0,
            "c0_min": 0.0,
            "c0_max": 20.0,
            "c0_step": 1.0,
            "tipo_difusion": "sustitucional",
        },
    ]

    # 4. Presets de aleaciones para Predictor de Hume-Rothery
    presets_aleaciones = [
        {"etiqueta": "Cu + Ni (Solubilidad total)", "solvente": "Cu", "soluto": "Ni"},
        {"etiqueta": "Fe-γ + C (Acero intersticial)", "solvente": "Fe-γ", "soluto": "C"},
        {"etiqueta": "Fe-α + N (Nitruración)", "solvente": "Fe-α", "soluto": "N"},
        {"etiqueta": "Cu + Zn (Latón sustitucional)", "solvente": "Cu", "soluto": "Zn"},
        {"etiqueta": "Cu + Ag (Solubilidad limitada)", "solvente": "Cu", "soluto": "Ag"},
        {"etiqueta": "Al + Mg (Aleación serie 5xxx)", "solvente": "Al", "soluto": "Mg"},
        {"etiqueta": "W + Mo (Refractaria BCC)", "solvente": "W", "soluto": "Mo"},
        {"etiqueta": "Mg + Au (Intermetálico)", "solvente": "Mg", "soluto": "Au"},
    ]

    # 5. Fuentes de Rayos X estándar para XRD / Ley de Bragg
    fuentes_xrd = [
        {"id": "CuKa", "nombre": "Cu Kα (Estándar de laboratorio)", "lambda_nm": 0.15406},
        {"id": "CoKa", "nombre": "Co Kα (Ideal para aleaciones de Fe)", "lambda_nm": 0.17889},
        {"id": "MoKa", "nombre": "Mo Kα (Alta energía / penetración)", "lambda_nm": 0.07107},
        {"id": "CrKa", "nombre": "Cr Kα (Alta resolución angular)", "lambda_nm": 0.22897},
    ]

    # 6. Tabla exacta de función error erf(z) para z en [0, 3.0] (paso 0.05)
    tabla_erf = [
        {"z": round(z, 2), "erf": round(math.erf(z), 6)}
        for z in np.arange(0.0, 3.05, 0.05)
    ]

    # 7. Retos cuantitativos de referencia
    retos_clase = [
        {
            "id": "reto_cristal",
            "titulo": "Reto 1: Monocristal FCC bajo Tensión Uniaxial en [1 0 0] vs [3 2 1]",
            "pregunta": "Se aplica un esfuerzo axial de σ = 80 MPa a un monocristal FCC con τ_CRSS = 35 MPa. ¿Ocurre deslizamiento plástico si la carga está alineada con [1 0 0]? ¿Y si se desvía a [3 2 1]?",
            "pista": "Compara τ_R = σ · cos(φ) · cos(λ) del sistema más favorable contra τ_CRSS = 35 MPa.",
            "respuesta_corta": "En [1 0 0] NO desliza (m_max = 0.4082 → τ_R = 32.66 MPa < 35 MPa). Al desviar a [3 2 1], el factor de Schmid sube a m_max = 0.4666 en (1 1 -1)[1 0 1] y SÍ desliza (τ_R = 37.33 MPa > 35 MPa).",
        },
        {
            "id": "reto_difusion",
            "titulo": "Reto 2: Ingeniería de Cementación en Engranes",
            "pregunta": "Un engrane de acero SAE 1015 (C₀ = 0.15%) entra a un horno de cementación con atmósfera Cs = 1.00% C durante t = 6 horas. Si queremos que a una profundidad de x = 0.60 mm alcance al menos Cx = 0.40% C para poder templarlo, ¿basta con hornear a 880 °C o necesitamos subir a 930 °C?",
            "pista": "Usa DiffusioLab con C₀ = 0.15%, Cs = 1.00%, t = 6 h y prueba ambas temperaturas.",
            "respuesta_corta": "A 880 °C la capa efectiva (0.40% C) apenas llega a ~0.46 mm (insuficiente). Subiendo a 930 °C el coeficiente D se duplica por Arrhenius y la capa alcanza ~0.64 mm, cumpliendo el diseño.",
        },
    ]

    # 8. Metodología y fundamentos teóricos
    metodologia = {
        "titulo": "Fundamentos Físicos y Metodología de Cálculo",
        "resumen": "AtomForge modela de forma analítica cuatro pilares de la Ciencia e Ingeniería de Materiales: la plasticidad monocristalina (Ley de Schmid), la cinética de difusión térmica (Arrhenius y Segunda Ley de Fick), la formación de aleaciones (Reglas de Hume-Rothery y Hägg) y la caracterización estructural (Ley de Bragg y factor de estructura XRD).",
        "pasos": [
            {
                "paso": "1. Generación de Familias Cristalográficas",
                "descripcion": "A partir de los índices de Miller se generan computacionalmente los 12 sistemas compactos de deslizamiento para redes FCC ({111}<110>) y los 12 sistemas primarios para BCC ({110}<111>), verificando ortogonalidad n · s = 0.",
            },
            {
                "paso": "2. Ley de Schmid y Geometría de Planos 3D",
                "descripcion": "Para cualquier eje de carga [u v w], se calculan cos(φ) respecto a la normal del plano y cos(λ) respecto a la dirección de deslizamiento. El plano activo se intersecta exactamente con la celda unitaria [-0.5, 0.5]³ y sus vértices se ordenan angularmente alrededor del centroide.",
            },
            {
                "paso": "3. Coeficiente de Difusión por Arrhenius",
                "descripcion": "La movilidad atómica por vacancias e intersticios se evalúa con D(T) = D₀ · exp(-Qd / (R · T)) usando constantes experimentales para aceros, silicio y aleaciones Cu–Ni (R = 8.314 J/mol·K).",
            },
            {
                "paso": "4. Perfil de Concentración (Segunda Ley de Fick)",
                "descripcion": "Bajo fuente superficial constante Cs en sólido semi-infinito, la concentración se resuelve con (Cs - C(x,t))/(Cs - C₀) = erf(x / (2√(D·t))), validada con la tabla discreta de referencia tabla_erf.",
            },
            {
                "paso": "5. Predictor de Solubilidad (Hume-Rothery y Hägg)",
                "descripcion": "Evalúa simultáneamente Δr% (< 15%), compatibilidad de estructura cristalina, diferencia de electronegatividad Δχ (< 0.4) y regla de valencia relativa, además de la razón intersticial r_B/r_A ≤ 0.59 para átomos ligeros.",
            },
            {
                "paso": "6. Difracción de Rayos X (Bragg, Extinciones y Scherrer)",
                "descripcion": "Calcula distancias interplanares d_hkl, ángulos 2θ mediante λ = 2d·sin(θ), reglas de extinción sistemática a partir de |F_hkl|², multiplicidad p_hkl, factor Lorentz-Polarización y ensanchamiento de picos por tamaño de cristalito según Scherrer.",
            },
        ],
    }

    payload = {
        "autores": ["Erick Basurto Valdivieso"],
        "creditos": {
            "autor": "Erick Basurto Valdivieso",
            "asistencia": "Google Antigravity (v2.10.0) impulsado por Gemini 4 Neon",
        },
        "constante_R": 8.314,
        "elementos": elementos,
        "metales_base": metales_base,
        "sistemas_cristalinos": {
            "FCC": sistemas_fcc,
            "BCC": sistemas_bcc,
        },
        "direcciones_preset": direcciones_preset,
        "ejemplos_schmid": ejemplos_schmid,
        "mecanismos_difusion": mecanismos_difusion,
        "presets_aleaciones": presets_aleaciones,
        "fuentes_xrd": fuentes_xrd,
        "tabla_erf": tabla_erf,
        "retos_clase": retos_clase,
        "metodologia": metodologia,
    }

    with open(salida, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    print(f"Listo: '{salida.name}' generado en {carpeta}")
    print(f"- Elementos: {len(elementos)} | Mecanismos de difusión: {len(mecanismos_difusion)}")
    print(f"- Sistemas FCC: {len(sistemas_fcc)} | Sistemas BCC: {len(sistemas_bcc)}")
    print(f"- Ejemplo [321] FCC max m: {ejemplos_schmid['FCC_321'][0]['m']}")


if __name__ == "__main__":
    main()
