"""Lógica de datos del panel (sin Streamlit), para poder probarla en el CI."""
from datetime import date, datetime, timedelta, timezone

import pandas as pd

LIMA = timezone(timedelta(hours=-5))  # Peru no usa horario de verano
MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
DIAS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"]
COLUMNAS_CITAS = ["Codigo", "Nombre", "Correo", "Servicio", "Precio", "Fecha", "Hora", "Estado"]


def hoy_lima() -> date:
    return datetime.now(LIMA).date()


def preparar_socios(df: pd.DataFrame) -> pd.DataFrame:
    """Solo filas consultadas con éxito y RUC válido; agrega Tipo y Activo."""
    if df.empty:
        return df
    df = df.fillna("")
    df = df[(df["EstadoConsulta"].str.strip() == "OK") & df["RUC"].str.fullmatch(r"\d{11}")].copy()
    df["Tipo"] = df["RazonSocial"].str.upper().str.contains("UNIVERSIDAD").map({True: "Universidad", False: "Empresa"})
    df["Activo"] = df["EstadoContribuyente"].str.strip() == "ACTIVO"
    return df


def preparar_citas(df: pd.DataFrame) -> pd.DataFrame:
    """Quita filas vacías y canceladas; convierte fecha y precio."""
    if df.empty or "Codigo" not in df:
        return pd.DataFrame(columns=COLUMNAS_CITAS + ["FechaD"])
    df = df[df["Codigo"].notna() & (df["Codigo"].astype(str).str.strip() != "")].copy()
    df["FechaD"] = pd.to_datetime(df["Fecha"], errors="coerce").dt.date
    df["Precio"] = pd.to_numeric(df["Precio"], errors="coerce").fillna(0)
    return df[df["Estado"].fillna("") != "Cancelada"]


def ocultar_correo(correo: str) -> str:
    if not isinstance(correo, str) or "@" not in correo:
        return ""
    usuario, dominio = correo.split("@", 1)
    return f"{usuario[:2]}***@{dominio}"


def fecha_corta(d: date) -> str:
    return f"{DIAS[d.weekday()]} {d.day} {MESES[d.month - 1]}"
