## Índice

1. Introducción y planteamiento del problema
2. Tecnologías seleccionadas y justificación
3. Arquitectura de la solución
4. Desarrollo de componentes
5. Resultados esperados y reales
6. Capturas de pantalla y enlaces al demo
7. Análisis del impacto
8. Guía de ejecución
9. Conclusiones
10. Referencias y anexos

## 1. Introducción y planteamiento del problema

Este informe documenta el diseño y la implementación de un prototipo que automatiza la atención, la reserva de citas y la validación de socios de orientate.pe. orientate.pe es un centro de orientación vocacional y admisión universitaria **ficticio**, creado como caso académico; sus precios, alianzas y citas son supuestos.

La solución integra tres ejes temáticos del curso: automatización de procesos con RPA y bots, IA generativa con prompt engineering, y contenedores con un pipeline de CI/CD. Además, ofrece una interfaz de visualización en Streamlit.

Todo el código fuente, el pipeline y esta documentación están en el repositorio público [https://github.com/giancarlovilch/final-hdpr](https://github.com/giancarlovilch/final-hdpr).

### 1.1 Contexto

orientate.pe atiende a postulantes que buscan carrera y universidad. Ofrece tres servicios: test vocacional (S/ 60), asesoría individual de postulación (S/ 90) y taller de entrevista de admisión (S/ 120). Trabaja con universidades y empresas socias, cuya situación en SUNAT debe estar al día.

### 1.2 Problema

La operación de orientate.pe tiene tres cuellos de botella:

1. **Atención repetitiva.** Los postulantes preguntan lo mismo (precios, horarios, sede, requisitos) y un asesor responde uno por uno.
2. **Citas manuales.** La reserva se hace por teléfono o en la sede, sin confirmación escrita ni control de turnos ocupados.
3. **Socios sin verificar y sin visibilidad.** Para confirmar que un socio está activo, el asesor busca su RUC en SUNAT y copia los datos a Excel. Nadie ve en un solo lugar cuántas citas hay ni qué socios tienen problemas.

El problema es actual: los postulantes jóvenes esperan respuesta inmediata por mensajería, y una alianza con una empresa dada de baja en SUNAT es un riesgo para el centro.

### 1.3 Objetivos

**Objetivo general.** Implementar un prototipo funcional que automatice la atención, la reserva de citas y la validación de socios de orientate.pe, integrando RPA, IA generativa, contenedores con CI/CD y un panel de visualización.

| Objetivo específico | Indicador y meta |
| --- | --- |
| OE1. Responder por Telegram las preguntas frecuentes y sobre socios, sin un asesor | 100% de las preguntas de prueba respondidas en menos de 10 s |
| OE2. Agendar citas por Telegram con IA que extraiga nombre, correo, servicio, fecha y hora de un mensaje libre | Cita guardada y correo enviado en 1 a 3 mensajes; 0 citas en turnos ocupados, domingos o fechas pasadas |
| OE3. Validar en SUNAT los RUC de los socios con un robot de UiPath | 20 o más RUC consultados sin digitación manual |
| OE4. Mostrar citas y socios en un panel que se actualice solo | Una cita nueva aparece en 15 s o menos; alerta para todo socio no activo |
| OE5. Desplegar en contenedores con CI/CD | Pruebas, imagen Docker y publicación automáticas en cada cambio |

## 2. Tecnologías seleccionadas y justificación

### 2.1 Ejes temáticos integrados

| Eje temático del curso | Cómo se aplica en orientate.pe |
| --- | --- |
| Automatización de procesos (RPA / bots) | Un robot de UiPath consulta cada RUC en SUNAT y llena el Excel de socios. Un flujo de n8n atiende Telegram, guarda las citas y envía el correo de confirmación. |
| CI/CD con contenedores | n8n, el panel y el túnel corren en Docker, orquestados con Docker Compose. GitHub Actions prueba el código, construye la imagen del panel, la prueba levantada y la publica en GitHub Packages. |
| IA generativa y prompt engineering | Gemini extrae los datos de la cita de un mensaje libre ("mañana a las 4 pm") con un prompt de reglas y ejemplos, y redacta respuestas solo con datos definidos. |
| Interfaz (Streamlit) | Panel web con citas por día y por servicio, socios por estado en SUNAT, alertas y buscador de RUC, actualizado cada 15 s. |

### 2.2 Tecnologías y por qué las elegimos

| Tecnología | Uso | Justificación |
| --- | --- | --- |
| UiPath Studio 26.0 | Robot que consulta RUC en SUNAT | Automatiza la web real de SUNAT, que no ofrece una API pública gratuita |
| n8n 2.46.4 | Orquesta chatbot, IA, Excel y correo | Flujos visuales fáciles de explicar, nodos de código propio, gratis y local |
| Telegram Bot API | Canal de atención | Gratis y sin verificación de empresa, a diferencia de WhatsApp Business |
| Google Gemini (gemini-3.5-flash-lite) | Extracción de datos y redacción | Capa gratuita y nodo nativo en n8n |
| Gmail SMTP | Correo de confirmación | Gratis; la contraseña de aplicación se guarda solo en n8n |
| Streamlit 1.45 y Altair | Panel de citas y socios | Panel web en Python con poco código y actualización automática |
| Docker y Docker Compose | Contenedores | Mismo entorno en cualquier PC; todo se levanta con un comando |
| GitHub Actions | CI/CD | Pruebas, imagen y publicación automáticas, gratis en repositorios públicos |
| Cloudflare Tunnel | URL pública para Telegram | Expone n8n sin abrir puertos del router |
| Excel | Socios y citas | Lo entiende cualquier asesor y lo leen UiPath, n8n y Python |

Sobre la IA: el curso menciona la API de OpenAI. Usamos Google Gemini por su capa gratuita. El diseño del prompt es el mismo y el modelo se cambia en un nodo de n8n.

## 3. Arquitectura de la solución

Figura 1. Arquitectura de orientate.pe: componentes y flujo de datos

n8n es el centro de la solución. Recibe el mensaje de Telegram por el túnel, decide si es una consulta o una cita, usa Gemini para entender la cita, la guarda en Excel y la confirma por correo. El robot de UiPath mantiene la lista de socios, y el panel de Streamlit lee los dos Excel.

### 3.1 Recorrido de una cita

1. El postulante escribe por Telegram, por ejemplo: «quiero agendar una cita».
2. n8n lee el Excel de socios y el nodo **Decidir ruta** clasifica el mensaje: consulta o cita.
3. En la ruta de citas, Gemini devuelve un JSON con nombre, correo, servicio, fecha y hora.
4. El nodo **Validar y armar la cita** junta esos datos con los que el postulante dio antes, revisa el turno en el Excel de citas y decide si la cita está completa.
5. Si falta algo, el bot lo pide y sugiere turnos libres. Si está completa, guarda la fila, envía el correo y confirma por Telegram con un código.
6. El panel muestra la nueva cita en 15 segundos o menos.

## 4. Desarrollo de componentes

### 4.1 Robot RPA en UiPath

El robot `rpa/ConsultaRUC_OrientatePe` viene de la TA4. Recorre el Excel de socios fila por fila, escribe cada RUC en Consulta RUC de SUNAT, pulsa Buscar, lee el panel de resultados y separa razón social, estado, condición, dirección e inicio de actividades. Reintenta hasta 10 veces si la página no carga y salta las filas ya consultadas, así que agregar un socio solo exige escribir su RUC al final del Excel.

En el proyecto final el Excel de socios pasó de dato aislado a fuente compartida: lo leen el chatbot y el panel.

### 4.2 Chatbot y citas en n8n

El flujo **orientate.pe - Chatbot con citas (PF)** tiene 23 nodos. La lógica está en dos archivos JavaScript (`n8n/faq_logica.js` y `n8n/citas_logica.js`), que el script `n8n/construir_flujo.js` inserta en los nodos de código al generar el flujo. Así la lógica se prueba fuera de n8n y el flujo siempre coincide con el código.

| Nodo | Función |
| --- | --- |
| Telegram: recibir mensaje | Disparador: recibe cada mensaje del bot |
| Excel socios: leer y extraer | Lee la lista de socios que actualiza UiPath |
| Decidir ruta | Clasifica el mensaje en consulta, cita o cancelación |
| IA: redactar respuesta con la FAQ | Gemini redacta la respuesta frecuente solo con datos de la tabla |
| IA: extraer datos de la cita | Gemini convierte el mensaje libre en JSON |
| Excel citas: leer y extraer | Lee las citas ya agendadas |
| Validar y armar la cita | Une datos, valida el turno y arma la cita o el mensaje que pide lo que falta |
| Preparar filas, convertir y guardar | Reescribe el Excel de citas con la nueva fila |
| Correo: enviar confirmación | Envía el correo HTML por Gmail |
| Telegram: confirmar / pedir datos | Responde al postulante |

Reglas de negocio de las citas:

- **Turnos:** de una hora, lunes a viernes de 9:00 a 18:00 y sábados de 9:00 a 12:00; domingo cerrado.
- **Validaciones:** correo con formato válido, servicio conocido, fecha no pasada y hasta 60 días adelante, turno en horario y libre.
- **Memoria:** lo que el postulante ya dijo se guarda 30 minutos por chat, así puede dar sus datos en varios mensajes. «cancelar» borra la reserva pendiente.
- **Respaldo sin IA:** si Gemini falla o se acaba la cuota, el bot extrae correo, fecha y hora con patrones y sigue agendando.
- **Sugerencias:** si el turno está ocupado, el bot propone los seis turnos libres más cercanos a la hora pedida.

### 4.3 Prompt engineering

El prompt de extracción resuelve la tarea clave del proyecto: convertir un mensaje libre en datos validables. Sus técnicas son:

| Técnica | Cómo se aplica |
| --- | --- |
| Rol y tarea única | "Eres el módulo de reservas… Tu única tarea es extraer datos… No respondes al postulante." |
| Contexto dinámico | Se inyectan la fecha y hora de Lima y los datos que el postulante ya dio |
| Salida estructurada | Solo un JSON con cinco claves; null si un dato no aparece |
| Reglas explícitas | Formato AAAA-MM-DD y HH:MM, fechas relativas («mañana», «el lunes»), «4 pm» = 16:00, no inventar |
| Few-shot | Cuatro ejemplos: datos completos, sin datos, hora vaga y corrección |
| Temperatura 0 | Respuestas deterministas para la misma entrada |
| Validación posterior | El código revisa cada dato; la IA nunca decide sola si una cita es válida |

Extracto del prompt:

```
Devuelve SOLO un objeto JSON con estas claves: nombre, correo, servicio, fecha, hora.
1. Extrae solo lo que aparece en el mensaje nuevo. Si un dato no aparece, usa null.
5. fecha: formato AAAA-MM-DD. "mañana" es hoy + 1; "el lunes" es el próximo lunes.
6. hora: formato HH:MM en 24 horas. "4 pm" = "16:00". "en la tarde" = null.
Mensaje: "el viernes en la tarde para la entrevista"
{"nombre":null,"correo":null,"servicio":"taller_entrevista","fecha":"2026-12-11","hora":null}
```

El segundo prompt, de la TA4, redacta las respuestas frecuentes con un máximo de tres oraciones y prohíbe agregar precios, fechas o requisitos que no estén en los datos.

### 4.4 Panel en Streamlit

El panel (`dashboard/app.py`) lee los dos Excel y se actualiza solo cada 15 segundos con un fragmento de Streamlit. Tiene tres pestañas:

- **Citas:** filtros por periodo y servicio; indicadores de citas, citas de hoy, ingresos estimados y servicio más pedido; gráficos de citas por día y por servicio; tabla de próximas citas con los correos ocultos.
- **Socios en SUNAT:** socios validados, activos, con alerta y universidades; alerta en rojo para cada socio no activo; tabla filtrable.
- **Buscar RUC:** busca por RUC o nombre y muestra estado, condición, dirección y fecha de consulta.

La lógica de datos está separada en `dashboard/datos.py` para probarla sin la interfaz.

### 4.5 Contenedores y CI/CD

`docker-compose.yml` define tres servicios en la red `n8n-net`: **n8n**, **dashboard** (imagen propia construida con `dashboard/Dockerfile`) y **tunel** (Cloudflare, perfil opcional). Las versiones de las imágenes están fijadas.

El pipeline `.github/workflows/ci.yml` corre en cada push y pull request:

| Job | Pasos |
| --- | --- |
| Pruebas del chatbot (n8n) | 22 pruebas de la lógica de citas; regenera el flujo y falla si no coincide con el archivo del repositorio |
| Pruebas del panel (Streamlit) | Revisión estática con pyflakes y 4 pruebas unitarias con pytest |
| Imagen Docker y despliegue | Valida Docker Compose, construye la imagen, la levanta con datos de ejemplo, comprueba que responde y, en main, la publica como `ghcr.io/giancarlovilch/orientate-dashboard` |

El tercer job solo corre si los dos primeros pasan, así una versión con errores nunca se publica.

### 4.6 Seguridad y datos personales

- Las credenciales de Telegram, Gemini y Gmail viven solo en n8n; el repositorio no tiene claves.
- El Excel real de citas no se sube al repositorio; solo una plantilla vacía.
- El panel muestra los correos ocultos (`my***@gmail.com`) y solo escucha en `localhost`.

## 5. Resultados esperados y reales

| Objetivo | Resultado esperado | Resultado real |
| --- | --- | --- |
| OE1. Consultas por Telegram | Respuesta sin asesor | El bot responde preguntas frecuentes y lista socios activos; la presentación y el cierre llegan en segundos |
| OE2. Citas con IA | Cita en 1 a 3 mensajes, sin turnos inválidos | Cita OP-20261201-001 agendada en 3 mensajes en la prueba interna (Gemini resolvió «el martes» como 2026-12-01). Cita OP-20261205-002 agendada por Telegram real, con su correo de confirmación. Un intento en un turno ocupado fue rechazado con turnos alternativos |
| OE3. Socios en SUNAT | 20 o más RUC sin digitación | 27 socios consultados con estado OK: 26 activos y 1 en baja definitiva (Sodimac Perú S.A.) |
| OE4. Panel | Cita visible en 15 s o menos | El panel muestra la cita y la alerta de Sodimac; se actualiza cada 15 s |
| OE5. CI/CD | Pipeline automático | 3 de 3 jobs en verde en 1 min 25 s; imagen publicada en GitHub Packages |

Durante las pruebas apareció un error real: Telegram enviaba los mensajes, pero n8n respondía "webhook not registered" porque el nodo disparador no tenía identificador de webhook. Se corrigió en el generador del flujo y el pipeline volvió a pasar en verde.

## 6. Capturas de pantalla y enlaces al demo

- Repositorio: [github.com/giancarlovilch/final-hdpr](https://github.com/giancarlovilch/final-hdpr)
- Pipeline de CI/CD: [GitHub Actions](https://github.com/giancarlovilch/final-hdpr/actions)
- Panel (con el sistema encendido): http://localhost:8501

[[captura: n8n_flujo.png | Flujo del chatbot con citas en n8n]]

[[captura: telegram_cita.png | Reserva de una cita por Telegram]]

[[captura: correo.png | Correo de confirmación de la cita]]

[[captura: panel_citas.png | Panel de citas en Streamlit]]

[[captura: panel_socios.png | Socios en SUNAT con la alerta de baja definitiva]]

[[captura: panel_buscar.png | Búsqueda de un socio por nombre]]

[[captura: github_actions.png | Pipeline de CI/CD en verde en GitHub Actions]]

[[captura: github_repo.png | Repositorio del proyecto en GitHub]]

## 7. Análisis del impacto

| Actor | Antes | Con la solución |
| --- | --- | --- |
| Postulante | Llama o va a la sede y espera a un asesor | Pregunta y agenda por Telegram a cualquier hora, y recibe su confirmación por correo |
| Asesor | Repite respuestas y copia datos de SUNAT a mano | Se dedica a orientar; el robot y el chatbot hacen lo repetitivo |
| orientate.pe | Datos dispersos y socios sin revisar | Un panel con citas, ingresos estimados y alertas de socios |

El impacto más visible para el negocio es la detección temprana de riesgos: en la prueba, el robot encontró un socio en baja definitiva y el panel lo marcó en rojo. Para operar de verdad faltaría un servidor permanente con URL fija, recordatorios automáticos y la cancelación de citas confirmadas.

## 8. Guía de ejecución

### 8.1 Requisitos

- Windows con Docker Desktop, UiPath Studio y Git.
- Credenciales creadas en n8n: Telegram account, Google Gemini y SMTP (Gmail con contraseña de aplicación).

### 8.2 Encender el sistema

1. Descarga el código: `git clone https://github.com/giancarlovilch/final-hdpr.git`.
2. Abre Docker Desktop y espera *Engine running*.
3. Ejecuta `Iniciar_PF.bat`. Levanta el túnel, n8n y el panel, y abre `localhost:5678` y `localhost:8501`.
4. En n8n, importa `n8n/orientate_pe_pf.json` si es la primera vez, despublica el flujo de la TA4 y publica **orientate.pe - Chatbot con citas (PF)**.
5. Escribe al bot en Telegram: «quiero agendar una cita».

Alternativa con Docker Compose: `docker compose up -d --build`, y `docker compose --profile tunel up -d` para incluir el túnel.

### 8.3 Agregar un socio

Escribe el RUC en la primera fila libre del Excel de socios, ciérralo y ejecuta el robot en UiPath. El chatbot y el panel lo reconocen en el siguiente mensaje o en 15 segundos.

### 8.4 Problemas frecuentes

| Síntoma | Solución |
| --- | --- |
| El bot no responde | Despublica y vuelve a publicar el flujo: el túnel cambia de URL en cada inicio |
| Responde pero no guarda la cita | Cierra `datos/citas.xlsx` si está abierto en Excel |
| Error de cuota de Gemini | El respaldo sigue agendando; o cambia el modelo en el nodo de Gemini |
| El panel no carga | `docker logs orientate-dashboard` |

## 9. Conclusiones

1. La integración de RPA, IA generativa y contenedores resolvió el problema completo: el postulante agenda solo, el asesor deja lo repetitivo y el centro ve sus datos en un panel.
2. La IA funciona mejor con un rol estrecho: Gemini solo extrae datos y el código valida. Así una respuesta inesperada del modelo no produce una cita inválida.
3. Separar la lógica en archivos con pruebas permitió automatizar el CI/CD y detectar errores antes de publicar.
4. El Excel como fuente compartida conectó los trabajos: el robot de la TA4 alimenta ahora al chatbot y al panel sin cambios en el código.
5. El prototipo depende de una PC encendida y de un túnel temporal; el siguiente paso es un servidor permanente.

## 10. Referencias y anexos

### Referencias

- n8n. Documentación oficial. https://docs.n8n.io
- Streamlit. Documentación oficial. https://docs.streamlit.io
- Google. Gemini API. https://ai.google.dev
- Telegram. Bot API. https://core.telegram.org/bots/api
- Docker. Docker Compose. https://docs.docker.com/compose
- GitHub. GitHub Actions. https://docs.github.com/actions
- SUNAT. Consulta RUC. https://e-consultaruc.sunat.gob.pe
- UiPath. Documentación de Studio. https://docs.uipath.com/studio

### Anexos entregados con este informe

| Archivo o carpeta | Contenido |
| --- | --- |
| `Codigo/` | Copia del repositorio [github.com/giancarlovilch/final-hdpr](https://github.com/giancarlovilch/final-hdpr): n8n, panel, robot de UiPath, Docker Compose y pipeline |
| `Propuesta_Inicial_Grupo6.pdf` | Propuesta de proyecto inicial |
| `Presentacion_PF_Grupo6.pptx` y `Presentacion_PF_Grupo6_BN.pptx` | Presentación para la sustentación, a color y en blanco y negro |
| `Guion_Video_PF_Grupo6.md` | Guion del video de 5 minutos |
| `Capturas/` y `Diagramas/` | Imágenes usadas en este informe |
