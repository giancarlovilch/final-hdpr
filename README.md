# orientate.pe: chatbot con citas, robot RPA y panel en tiempo real

Proyecto final del curso, Grupo 6 (UTP, 2026-II). orientate.pe es un centro de orientación vocacional **ficticio**, un caso académico; las alianzas, los precios y las citas son supuestos.

## Qué hace
1. **RPA (UiPath):** el robot `rpa/ConsultaRUC_OrientatePe` consulta en SUNAT los RUC de las universidades y empresas socias y guarda su estado en Excel.
2. **Chatbot (n8n + Telegram + Gemini):** responde preguntas frecuentes, informa qué socios están activos según SUNAT y **agenda citas**. Gemini extrae nombre, correo, servicio, fecha y hora de un mensaje libre; el código valida el turno, guarda la cita en `datos/citas.xlsx` y envía un **correo de confirmación**.
3. **Panel (Streamlit):** muestra citas y socios, alerta si un socio no está activo y se actualiza solo cada 15 segundos.
4. **Contenedores y CI/CD:** todo corre en Docker. En cada push, GitHub Actions prueba el chatbot y el panel, construye la imagen y la publica en GitHub Packages.

```
Telegram ─► n8n ─┬─► Excel de socios (lo actualiza UiPath)
                 ├─► Gemini: extrae los datos de la cita
                 ├─► datos/citas.xlsx ─► Panel Streamlit (http://localhost:8501)
                 └─► Gmail: correo de confirmación
```

## Estructura
| Carpeta | Contenido |
|---|---|
| `n8n/` | Lógica del chatbot (`faq_logica.js`, `citas_logica.js`), pruebas y generador del flujo `orientate_pe_pf.json` |
| `dashboard/` | Panel de Streamlit, pruebas y `Dockerfile` |
| `rpa/` | Proyecto de UiPath (consulta RUC en SUNAT) |
| `datos/` | Plantilla del Excel de citas (el archivo real no se sube) |
| `.github/workflows/ci.yml` | Pipeline de CI/CD |

## Cómo levantarlo
- **Windows, con el túnel para Telegram:** doble clic en `Iniciar_PF.bat`. Luego, en n8n, publica el flujo *orientate.pe - Chatbot con citas (PF)*.
- **Con Docker Compose:** `docker compose up -d --build`. Para incluir el túnel: `docker compose --profile tunel up -d`, con `WEBHOOK_URL` definido en `.env` (ver `.env.ejemplo`).

Las credenciales de Telegram, Gemini y Gmail se configuran dentro de n8n y **no** están en este repositorio.

## Pruebas
```
node n8n/pruebas_citas.js
cd dashboard && python -m pytest -q
```
