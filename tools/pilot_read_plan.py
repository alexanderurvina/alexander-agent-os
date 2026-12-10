"""Generate bounded, schema-checked A02 read arguments. Makes no connector calls."""
import json
import sys

S5 = "1GKiRTri4NRNSYVSLj2fWQKetwShQrvyPa8gY5B2O7fM"
S6 = "1NG8HlILxY3c_ktTWSWlOhmymygNR0HriEczTfGii_Ow"
SCOPES = {
    "Vacantes": (S5, {
        "A": "ID", "C": "Fecha de publicación", "D": "Empresa", "E": "Puesto",
        "G": "Ubicación", "H": "Modalidad", "I": "Salario publicado", "J": "Fuente",
        "Q": "Estado",
    }, 50),
    "Bitácora de búsqueda": (S5, {
        "A": "Fecha y hora de ejecución", "B": "Ventana de búsqueda",
        "D": "Vacantes revisadas", "E": "Nuevas registradas", "F": "IDs registrados",
    }, 50),
    "Postulaciones": (S6, {"A": "Empresa", "B": "Puesto"}, 250),
}


def plan(sheet, first, last, verified_headers):
    if sheet not in SCOPES:
        raise ValueError("Pestaña fuera de alcance")
    spreadsheet, columns, limit = SCOPES[sheet]
    if type(first) is not int or type(last) is not int or not 2 <= first <= last:
        raise ValueError("Rango de filas inválido")
    if last - first + 1 > limit:
        raise ValueError("Bloque de filas demasiado amplio")
    if any(verified_headers.get(column) != expected for column, expected in columns.items()):
        raise ValueError("Esquema cambiado o sin verificar")
    return [
        {"spreadsheet_id": spreadsheet, "range": f"'{sheet}'!{column}{first}:{column}{last}"}
        for column in columns
    ]


if __name__ == "__main__":
    request = json.load(sys.stdin)
    print(json.dumps(plan(**request), ensure_ascii=False, indent=2))
