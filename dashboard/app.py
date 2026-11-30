"""Panel de orientate.pe (proyecto final, Grupo 6).

Lee los dos Excel del sistema y se actualiza solo:
- Socios: lo llena el robot de UiPath con los datos de SUNAT.
- Citas: lo llena el chatbot de n8n cuando un postulante agenda por Telegram.
"""
import os
from datetime import datetime, timedelta
from pathlib import Path

import altair as alt
import pandas as pd
import streamlit as st

from datos import LIMA, fecha_corta, hoy_lima, ocultar_correo, preparar_citas, preparar_socios

BASE = Path(__file__).resolve().parent
SOCIOS_XLSX = Path(os.environ.get("SOCIOS_XLSX", BASE.parent.parent / "Parte1_RPA" / "ConsultaRUC_OrientatePe" / "Excel_Entrada_RUC_OrientatePe.xlsx"))
CITAS_XLSX = Path(os.environ.get("CITAS_XLSX", BASE.parent / "datos" / "citas.xlsx"))
REFRESCO = int(os.environ.get("REFRESCO_SEG", "15"))

AZUL = "#2a78d6"      # serie unica (paleta de referencia, slot 1)
TEXTO_2 = "#52514e"

st.set_page_config(page_title="orientate.pe · Panel", page_icon="📊", layout="wide")
st.markdown(
    """<style>
    .block-container {padding-top: 1.6rem; max-width: 1200px;}
    [data-testid="stMetricValue"] {font-size: 1.6rem;}
    .nota {color: #6b6a66; font-size: 0.85rem;}
    .estado-ok {color: #0b7a0b; font-weight: 600;}
    .estado-mal {color: #b02a2a; font-weight: 600;}
    </style>""",
    unsafe_allow_html=True,
)


@st.cache_data(show_spinner=False)
def leer_excel(ruta: str, hoja: str, mtime: float) -> pd.DataFrame:
    """mtime forma parte de la clave: si el archivo cambia, se vuelve a leer."""
    return pd.read_excel(ruta, sheet_name=hoja, dtype=str)


def cargar(ruta: Path, hoja: str) -> tuple[pd.DataFrame, str | None]:
    if not ruta.exists():
        return pd.DataFrame(), f"No encuentro el archivo {ruta.name}."
    try:
        return leer_excel(str(ruta), hoja, ruta.stat().st_mtime), None
    except Exception as e:  # archivo abierto a medio guardar, hoja inexistente, etc.
        return pd.DataFrame(), f"No pude leer {ruta.name}: {e}"


def grafico_barras(df: pd.DataFrame, x: str, y: str, titulo_x: str, titulo_y: str, horizontal: bool = False, orden=None):
    """Barras de una sola serie: un color, marcas delgadas, rejilla tenue, tooltip por barra."""
    ejes = dict(labelColor=TEXTO_2, titleColor=TEXTO_2, gridColor="#ecebe8", domainColor="#d6d5d0", tickColor="#d6d5d0")
    tooltip = [alt.Tooltip(x, title=titulo_x), alt.Tooltip(y, title=titulo_y)]
    if horizontal:
        enc = dict(y=alt.Y(f"{x}:N", title=None, sort="-x"), x=alt.X(f"{y}:Q", title=titulo_y, axis=alt.Axis(tickMinStep=1, format="d")))
        marca = alt.Chart(df).mark_bar(color=AZUL, cornerRadiusEnd=4, size=22)
    else:
        enc = dict(x=alt.X(f"{x}:N", title=None, sort=orden, axis=alt.Axis(labelAngle=0)), y=alt.Y(f"{y}:Q", title=titulo_y, axis=alt.Axis(tickMinStep=1, format="d")))
        marca = alt.Chart(df).mark_bar(color=AZUL, cornerRadiusTopLeft=4, cornerRadiusTopRight=4, size=26)
    return (marca.encode(**enc, tooltip=tooltip)
            .properties(height=260)
            .configure_axis(**ejes)
            .configure_view(strokeWidth=0))


def seccion_citas(citas: pd.DataFrame, error: str | None):
    if error:
        st.warning(error)
    hoy = hoy_lima()
    c1, c2 = st.columns([2, 3])
    rango = c1.segmented_control("Periodo", ["Próximos 7 días", "Próximos 30 días", "Todas"], default="Próximos 30 días", key="rango")
    servicios = sorted(citas["Servicio"].dropna().unique()) if not citas.empty else []
    # Vacio = todos: asi un servicio nuevo aparece sin que nadie lo marque.
    elegidos = c2.multiselect("Servicio", servicios, key="servicios", placeholder="Todos los servicios")

    vista = citas.copy()
    if rango != "Todas":
        dias = 7 if rango == "Próximos 7 días" else 30
        vista = vista[(vista["FechaD"] >= hoy) & (vista["FechaD"] <= hoy + timedelta(days=dias))]
    if elegidos:
        vista = vista[vista["Servicio"].isin(elegidos)]

    proximas = citas[citas["FechaD"] >= hoy] if not citas.empty else citas
    m1, m2, m3, m4 = st.columns(4)
    m1.metric("Citas en el periodo", len(vista))
    m2.metric("Citas de hoy", int((citas["FechaD"] == hoy).sum()) if not citas.empty else 0)
    m3.metric("Ingresos estimados", f"S/ {vista['Precio'].sum():,.0f}")
    top = vista["Servicio"].value_counts()
    m4.metric("Servicio más pedido", top.index[0] if len(top) else "—")

    if vista.empty:
        st.info("Aún no hay citas en este periodo. Cuando un postulante agende por Telegram, aparecerá aquí en unos segundos.")
        return

    g1, g2 = st.columns(2)
    with g1:
        st.markdown("**Citas por día**")
        por_dia = vista.groupby("FechaD").size().reset_index(name="Citas").sort_values("FechaD")
        por_dia["Día"] = por_dia["FechaD"].map(fecha_corta)
        st.altair_chart(grafico_barras(por_dia, "Día", "Citas", "Día", "Citas", orden=list(por_dia["Día"])), use_container_width=True)
    with g2:
        st.markdown("**Citas por servicio**")
        por_servicio = vista.groupby("Servicio").size().reset_index(name="Citas")
        st.altair_chart(grafico_barras(por_servicio, "Servicio", "Citas", "Servicio", "Citas", horizontal=True), use_container_width=True)

    st.markdown("**Próximas citas**")
    tabla = proximas[proximas["Codigo"].isin(vista["Codigo"])].sort_values(["FechaD", "Hora"])
    if tabla.empty:
        st.caption("No hay citas futuras con estos filtros.")
    else:
        mostrar = pd.DataFrame({
            "Código": tabla["Codigo"], "Fecha": tabla["FechaD"].map(fecha_corta), "Hora": tabla["Hora"],
            "Servicio": tabla["Servicio"], "Postulante": tabla["Nombre"], "Correo": tabla["Correo"].map(ocultar_correo),
            "Precio": tabla["Precio"].map(lambda p: f"S/ {p:,.0f}"), "Canal": tabla.get("Canal", ""),
        })
        st.dataframe(mostrar, hide_index=True, use_container_width=True)
    st.markdown('<p class="nota">Los correos se muestran ocultos. Citas, precios y postulantes de prueba: caso académico.</p>', unsafe_allow_html=True)


def seccion_socios(socios: pd.DataFrame, error: str | None):
    if error:
        st.warning(error)
    if socios.empty:
        st.info("La lista de socios está vacía. Agrega RUC al Excel y ejecuta el robot de UiPath.")
        return
    activos = int(socios["Activo"].sum())
    ultima = socios["FechaConsulta"].replace("", pd.NA).dropna().sort_values().iloc[-1] if (socios["FechaConsulta"] != "").any() else "—"
    m1, m2, m3, m4 = st.columns(4)
    m1.metric("Socios validados", len(socios))
    m2.metric("Activos en SUNAT", activos)
    m3.metric("Con alerta", len(socios) - activos, help="Socios cuyo estado en SUNAT no es ACTIVO (por ejemplo, baja definitiva).")
    m4.metric("Universidades", int((socios["Tipo"] == "Universidad").sum()))
    st.markdown(f'<p class="nota">Última consulta del robot a SUNAT: {ultima}</p>', unsafe_allow_html=True)

    alertas = socios[~socios["Activo"]]
    if not alertas.empty:
        for _, fila in alertas.iterrows():
            st.error(f"⚠ {fila['RazonSocial']} (RUC {fila['RUC']}) figura en SUNAT como {fila['EstadoContribuyente']}. Revisa la alianza antes de renovarla.")

    tipo = st.segmented_control("Mostrar", ["Todos", "Universidades", "Empresas"], default="Todos", key="tipo_socio")
    filtro = {"Universidades": "Universidad", "Empresas": "Empresa"}.get(tipo)
    vista = socios[socios["Tipo"] == filtro] if filtro else socios
    tabla = pd.DataFrame({
        "RUC": vista["RUC"], "Razón social": vista["RazonSocial"], "Tipo": vista["Tipo"],
        "Estado SUNAT": vista.apply(lambda f: ("✅ " if f["Activo"] else "⛔ ") + f["EstadoContribuyente"], axis=1),
        "Condición": vista["CondicionDomicilio"], "Consultado": vista["FechaConsulta"].str.slice(0, 10),
    })
    st.dataframe(tabla, hide_index=True, use_container_width=True)
    st.markdown('<p class="nota">Las alianzas son un supuesto del caso académico; los datos de SUNAT son reales a la fecha de consulta.</p>', unsafe_allow_html=True)


def seccion_buscar(socios: pd.DataFrame):
    consulta = st.text_input("RUC o nombre", placeholder="Ej.: 20462509236 o UTP", key="buscar").strip()
    if not consulta:
        st.caption("Escribe un RUC de 11 dígitos o parte del nombre.")
        return
    if socios.empty:
        st.info("La lista de socios está vacía.")
        return
    q = consulta.upper()
    hallados = socios[socios["RUC"].str.contains(q, regex=False) | socios["RazonSocial"].str.upper().str.contains(q, regex=False)]
    if hallados.empty:
        st.warning(f"«{consulta}» no está en la lista de socios. Puedes agregarlo al Excel y ejecutar el robot de UiPath.")
        return
    for _, f in hallados.head(5).iterrows():
        with st.container(border=True):
            st.markdown(f"**{f['RazonSocial']}** · RUC {f['RUC']}")
            clase = "estado-ok" if f["Activo"] else "estado-mal"
            icono = "✅" if f["Activo"] else "⛔"
            st.markdown(f'{icono} <span class="{clase}">{f["EstadoContribuyente"]}</span> · {f["CondicionDomicilio"]} · {f["Tipo"]}', unsafe_allow_html=True)
            st.caption(f"Dirección fiscal: {f.get('DireccionFiscal', '') or '—'} · Inicio de actividades: {f.get('InicioActividades', '') or '—'} · Consultado: {f['FechaConsulta']}")


st.markdown("## orientate.pe · Panel de citas y socios")
st.markdown(f'<p class="nota">Datos del robot de UiPath (socios en SUNAT) y del chatbot de Telegram (citas). Se actualiza solo cada {REFRESCO} segundos. Caso académico, Grupo 6.</p>', unsafe_allow_html=True)


@st.fragment(run_every=REFRESCO)
def panel():
    socios_df, err_s = cargar(SOCIOS_XLSX, "RUC_Entrada")
    citas_df, err_c = cargar(CITAS_XLSX, "Citas")
    socios, citas = preparar_socios(socios_df), preparar_citas(citas_df)
    st.caption(f"Última lectura: {datetime.now(LIMA):%d/%m/%Y %H:%M:%S} (hora de Lima)")
    t1, t2, t3 = st.tabs(["Citas", "Socios en SUNAT", "Buscar RUC"])
    with t1:
        seccion_citas(citas, err_c)
    with t2:
        seccion_socios(socios, err_s)
    with t3:
        seccion_buscar(socios)


panel()
