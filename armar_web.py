import json
import re
from pathlib import Path


def main():
    carpeta = Path(__file__).resolve().parent
    datos_path = carpeta / "datos_atomicos.json"
    fallback_path = carpeta / "js" / "data-fallback.js"
    index_path = carpeta / "index.html"

    raw_json = datos_path.read_text(encoding="utf-8")
    payload = json.loads(raw_json)

    fallback_path.parent.mkdir(parents=True, exist_ok=True)
    header = (
        "// Archivo generado automáticamente por armar_web.py a partir de datos_atomicos.json.\n"
        "// Garantiza funcionamiento 100% offline y en file:// sin bloqueos CORS.\n"
    )
    compact_json = json.dumps(payload, ensure_ascii=False, indent=2)
    fallback_path.write_text(f"{header}window.ATOMFORGE_DATA = {compact_json};\n", encoding="utf-8")
    print(f"Listo: '{fallback_path.relative_to(carpeta)}' sincronizado correctamente.")

    # Verificación estática de integridad de la aplicación web
    if not index_path.exists():
        print("Aviso: index.html aún no existe; se omitió la validación cruzada HTML/JS.")
        return

    html = index_path.read_text(encoding="utf-8")
    patron_prohibido = re.compile(r"contribution\.usercontent|plantilla_atomforge", re.IGNORECASE)

    autores = payload.get("autores")
    if autores != ["Erick Basurto Valdivieso"]:
        raise RuntimeError(f"Autoría inesperada en datos_atomicos.json: {autores!r}")

    archivos_a_revisar = [index_path, datos_path, fallback_path]
    for sub in ("css", "js"):
        subdir = carpeta / sub
        if subdir.exists():
            archivos_a_revisar.extend(sorted(subdir.glob("*.*")))

    errores = []
    for archivo in archivos_a_revisar:
        texto = archivo.read_text(encoding="utf-8")
        if patron_prohibido.search(texto):
            errores.append(f"Coincidencia no permitida en {archivo.name}")

    # Verificar que los <script src="..."> y <link href="css/..."> existan localmente
    for ref in re.findall(r'(?:src|href)="(css/[^"]+|js/[^"]+)"', html):
        if not (carpeta / ref).exists():
            errores.append(f"Recurso referenciado faltante: {ref}")

    if errores:
        raise RuntimeError("Errores de validación detectados:\n- " + "\n- ".join(errores))

    print("Validación estática completada: 0 errores de referencias, datos o autoría.")


if __name__ == "__main__":
    main()
