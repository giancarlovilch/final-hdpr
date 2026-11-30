## 1. Datos generales

Proponemos un chatbot de Telegram que agenda citas y confirma por correo, conectado a un robot RPA que valida socios en SUNAT y a un panel en Streamlit, todo en contenedores con CI/CD. El código está en [https://github.com/giancarlovilch/final-hdpr](https://github.com/giancarlovilch/final-hdpr).

| Campo | Detalle |
| --- | --- |
| Título del proyecto | Diseño e implementación de una solución automatizada con integración de tecnologías emergentes: orientate.pe |
| Sector | Educación (orientación vocacional y admisión universitaria) |
| Grupo | Grupo 6 (2 integrantes) |
| Integrantes | Vilcamiche Chávez, Gian Carlo (U21226585); Aranibar Cabrera, Alvaro Jose |
| Docente | López Uribe, Roosevelt Vladimir |
| Sección / sede / ciclo | 48774 / San Juan de Lurigancho / 2026-II |
| Repositorio | [github.com/giancarlovilch/final-hdpr](https://github.com/giancarlovilch/final-hdpr) |

## 2. Planteamiento del problema

orientate.pe es un centro de orientación vocacional y admisión universitaria en Lima. Es un caso simulado: la empresa, sus precios y sus alianzas son supuestos académicos. Su operación tiene tres cuellos de botella:

1. **Atención repetitiva.** Los postulantes preguntan lo mismo (precios, horarios, sede, requisitos) y un asesor responde uno por uno.
2. **Citas manuales.** La reserva se hace por teléfono o en la sede, sin confirmación escrita ni control de turnos ocupados.
3. **Socios sin verificar y sin visibilidad.** Para confirmar que una universidad o empresa socia está activa, el asesor busca su RUC en SUNAT y copia los datos a Excel. Nadie ve en un solo lugar cuántas citas hay ni qué socios tienen problemas.

El resultado: el asesor dedica su tiempo a tareas repetitivas en lugar de orientar, y el postulante espera. El problema es actual porque los postulantes jóvenes esperan respuesta inmediata por mensajería.

## 3. Objetivos

**Objetivo general.** Implementar un prototipo funcional que automatice la atención, la reserva de citas y la validación de socios de orientate.pe, integrando RPA, IA generativa, contenedores con CI/CD y un panel de visualización.

| Objetivo específico | Indicador y meta |
| --- | --- |
| Responder por Telegram las preguntas frecuentes y sobre socios, sin intervención de un asesor | 100% de las preguntas de prueba respondidas en menos de 10 s |
| Agendar citas por Telegram con IA que extrae nombre, correo, servicio, fecha y hora de un mensaje libre | Cita guardada y correo enviado en 1 a 3 mensajes; 0 citas en turnos ocupados, domingos o fechas pasadas |
| Validar en SUNAT los RUC de los socios con un robot de UiPath | 20 o más RUC consultados sin digitación manual |
| Mostrar citas y socios en un panel que se actualice solo | Una cita nueva aparece en 15 s o menos; alerta para todo socio no activo |
| Desplegar todo en contenedores con un pipeline de CI/CD | Pruebas, imagen Docker y publicación automáticas en cada cambio |

## 4. Solución propuesta

La solución integra tres de los ejes temáticos del curso y suma una interfaz de visualización. Su diferencia frente a un chatbot común: el bot responde con datos que un robot RPA valida en SUNAT, y cada cita aparece en vivo en un panel.

| Eje temático | Cómo se aplica en orientate.pe |
| --- | --- |
| Automatización de procesos (RPA / bots) | Un robot de UiPath consulta cada RUC en SUNAT y llena el Excel de socios. Un flujo de n8n atiende Telegram, guarda las citas y envía el correo de confirmación |
| CI/CD con contenedores | n8n y el panel corren en Docker, orquestados con Docker Compose. GitHub Actions prueba el código, construye la imagen y la publica en cada cambio |
| IA generativa y prompt engineering | Gemini extrae los datos de la cita de un mensaje libre ("mañana a las 4 pm") con un prompt de reglas y ejemplos, y redacta respuestas solo con datos definidos |
| Interfaz (Streamlit) | Panel web con citas por día y por servicio, socios por estado en SUNAT, alertas y buscador de RUC, actualizado cada 15 s |

Sobre la IA: el curso menciona la API de OpenAI. Usamos la API de Google Gemini por su capa gratuita; el diseño del prompt es el mismo y el modelo se cambia en un nodo de n8n si el docente lo requiere.

## 5. Tecnologías seleccionadas

| Tecnología | Uso | Por qué la elegimos |
| --- | --- | --- |
| UiPath Studio | Robot que consulta RUC en SUNAT | Automatiza la web real de SUNAT sin API; lo trabajamos en la TA4 |
| n8n (Docker) | Orquesta el chatbot, la IA, el Excel y el correo | Flujos visuales fáciles de explicar; código propio en nodos Code; corre local y gratis |
| Telegram Bot API | Canal de atención | Gratis, sin verificación de empresa (a diferencia de WhatsApp Business) |
| Google Gemini | Extracción de datos y redacción | Capa gratuita y nodo nativo en n8n |
| Gmail SMTP | Correo de confirmación de citas | Gratis y confiable; contraseña de aplicación guardada solo en n8n |
| Streamlit + Altair | Panel de citas y socios | Panel web en Python con poco código y actualización automática |
| Docker y Docker Compose | Contenedores de n8n, panel y túnel | Mismo entorno en cualquier PC; se levanta con un comando |
| GitHub Actions | Pipeline de CI/CD | Pruebas, imagen y publicación automáticas, gratis en repositorios públicos |
| Cloudflare Tunnel | URL pública para que Telegram llegue a n8n | Sin abrir puertos del router |
| Excel | Lista de socios y registro de citas | Lo entiende cualquier asesor; lo leen UiPath, n8n y Python |

## 6. Arquitectura de la solución

Figura 1. Arquitectura de orientate.pe: componentes y flujo de datos

n8n es el centro: recibe el mensaje por el túnel, usa Gemini para entender la cita, guarda en Excel y confirma por correo. El robot de UiPath mantiene la lista de socios y el panel lee ambos Excel.

## 7. Alcance y límites

**Incluye:** atención de preguntas frecuentes y de socios por Telegram; reserva de citas con validación de turnos (lunes a viernes de 9:00 a 18:00, sábados de 9:00 a 12:00, turnos de una hora); correo de confirmación; validación de RUC en SUNAT; panel en Streamlit; contenedores y pipeline de CI/CD.

**No incluye:** pagos en línea, reprogramación o cancelación de citas ya confirmadas, WhatsApp, recordatorios automáticos ni un servidor permanente.

**Límites del prototipo:** corre en la PC del equipo con un túnel temporal, cuya URL cambia en cada reinicio. El panel es accesible solo de forma local. Empresa, precios, alianzas y citas son ficticios.

## 8. Plan de trabajo, resultados esperados y riesgos

| Fase | Entregable | Responsable |
| --- | --- | --- |
| 1. Robot RPA | Validación de RUC en SUNAT con UiPath | Aranibar |
| 2. Chatbot y citas | Flujo de n8n con Telegram, Gemini, Excel y correo | Vilcamiche |
| 3. Panel | Streamlit en Docker | Aranibar |
| 4. Contenedores y CI/CD | Docker Compose y GitHub Actions | Vilcamiche |
| 5. Pruebas integradas | Reserva real por Telegram y capturas | Ambos |
| 6. Documentación y sustentación | Informe técnico, presentación y video | Ambos |

Esperamos que un postulante resuelva sus dudas y agende su cita sin un asesor, y que orientate.pe vea en un panel sus citas y el estado de sus socios.

| Riesgo | Mitigación |
| --- | --- |
| Cuota diaria de Gemini agotada | Si la IA falla, el bot extrae correo, fecha y hora por patrones y sigue agendando |
| El túnel cambia de URL al reiniciar | Script `Iniciar_PF.bat` que recrea el túnel; volver a publicar el flujo en n8n |
| SUNAT cambia su página o tarda en cargar | El robot reintenta hasta 10 veces y marca NO_CONSULTADO sin detenerse |
| Excel de citas abierto mientras n8n escribe | Indicar en la guía que se cierre; el panel solo lo lee |
| Datos personales en el repositorio | El Excel real de citas no se sube; el panel oculta los correos |
