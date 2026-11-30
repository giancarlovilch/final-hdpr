"""Pruebas de la lógica del panel. Ejecutar desde PF/dashboard: python -m pytest -q"""
import sys
from datetime import date
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from datos import fecha_corta, ocultar_correo, preparar_citas, preparar_socios  # noqa: E402


def test_socios_filtra_y_clasifica():
    df = pd.DataFrame({
        "RUC": ["20462509236", "20389230724", "123", "20100047218"],
        "RazonSocial": ["UNIVERSIDAD TECNOLOGICA DEL PERU S.A.C.", "SODIMAC PERU S.A.", "MAL", "BANCO DE CREDITO DEL PERU"],
        "EstadoContribuyente": ["ACTIVO", "BAJA DEFINITIVA", "ACTIVO", "ACTIVO"],
        "EstadoConsulta": ["OK", "OK", "OK", "NO_CONSULTADO"],
    })
    s = preparar_socios(df)
    assert list(s["RUC"]) == ["20462509236", "20389230724"]
    assert list(s["Tipo"]) == ["Universidad", "Empresa"]
    assert list(s["Activo"]) == [True, False]


def test_citas_quita_vacias_y_canceladas():
    df = pd.DataFrame({
        "Codigo": ["OP-1", None, "OP-3"], "Fecha": ["2026-12-01", "2026-12-02", "2026-12-03"],
        "Precio": ["60", "90", "120"], "Estado": ["Confirmada", "Confirmada", "Cancelada"],
    })
    c = preparar_citas(df)
    assert list(c["Codigo"]) == ["OP-1"]
    assert c["Precio"].iloc[0] == 60
    assert c["FechaD"].iloc[0] == date(2026, 12, 1)


def test_citas_vacias_no_fallan():
    assert preparar_citas(pd.DataFrame()).empty


def test_ocultar_correo_y_fecha():
    assert ocultar_correo("mysoloboticas@gmail.com") == "my***@gmail.com"
    assert ocultar_correo(None) == ""
    assert fecha_corta(date(2026, 12, 1)) == "mar 1 dic"
