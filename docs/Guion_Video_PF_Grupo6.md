# Guion del video · Proyecto final · Grupo 6

**Duración:** 5 minutos como máximo · **Integrantes:** Gian Carlo Vilcamiche Chávez y Alvaro Jose Aranibar Cabrera
**Repositorio:** https://github.com/giancarlovilch/final-hdpr

## Antes de grabar

- [ ] Ejecutar `Iniciar_PF.bat` y esperar el mensaje verde.
- [ ] En n8n, publicar el flujo **orientate.pe - Chatbot con citas (PF)** (y despublicar el de la TA4).
- [ ] Escribir `hola` al bot para comprobar que responde.
- [ ] Dejar abiertos: la presentación, Telegram (en el celular o en Telegram Desktop), el panel `http://localhost:8501`, n8n `http://localhost:5678` y la página de GitHub Actions.
- [ ] Cerrar `datos/citas.xlsx` si está abierto en Excel.
- [ ] Elegir para la demo un turno libre (por ejemplo, un jueves a las 3 pm) y otro ocupado (el sábado 5 de diciembre a las 10 am ya está tomado).

## Resumen de tiempos

| Tiempo | Escena | Quién | Pantalla |
| --- | --- | --- | --- |
| 0:00–0:30 | 1. Presentación y problema | Gian | Láminas 1 y 2 |
| 0:30–1:05 | 2. Ejes y arquitectura | Alvaro | Láminas 6 y 7 |
| 1:05–2:30 | 3. Demo: reserva por Telegram y correo | Gian | Telegram y Gmail |
| 2:30–3:15 | 4. Demo: panel y socios | Alvaro | Panel en `localhost:8501` |
| 3:15–4:00 | 5. Cómo funciona: n8n y prompt | Gian | n8n y lámina 9 |
| 4:00–4:40 | 6. CI/CD y contenedores | Alvaro | GitHub Actions y láminas 12 y 13 |
| 4:40–5:00 | 7. Conclusiones | Ambos | Lámina 18 |

## Escena 1 · Presentación y problema (0:00–0:30) · Gian

**Pantalla:** lámina 1, luego lámina 2.

> Hola, somos el Grupo 6: Gian Carlo Vilcamiche y Alvaro Aranibar. Nuestro proyecto es orientate.pe, un centro de orientación vocacional ficticio. Sus asesores pierden tiempo en tres tareas manuales: responder siempre las mismas preguntas, agendar citas por teléfono y verificar a mano en SUNAT a sus universidades y empresas socias. Construimos un prototipo que automatiza las tres.

## Escena 2 · Ejes y arquitectura (0:30–1:05) · Alvaro

**Pantalla:** lámina 6 (ejes), luego lámina 7 (arquitectura).

> Integramos tres ejes del curso: RPA con UiPath y n8n, IA generativa con Gemini y prompt engineering, y contenedores con CI/CD, además de un panel en Streamlit. En la arquitectura, n8n es el centro: recibe el mensaje de Telegram, usa Gemini para entender la cita, la guarda en Excel y la confirma por Gmail. El robot de UiPath mantiene la lista de socios, y el panel lee ambos Excel.

## Escena 3 · Demo: reserva por Telegram (1:05–2:30) · Gian

**Pantalla:** Telegram, luego Gmail (*Enviados* de la cuenta del proyecto).

1. Escribir: `quiero agendar una cita`

   > El bot me muestra los servicios y horarios, y me pide los datos que faltan.

2. Escribir: `Soy Gian Carlo, <tu correo>, asesoría individual el jueves a las 3 pm`

   > Escribo como le hablaría a una persona. Gemini extrae el nombre, el correo, el servicio, la fecha y la hora, y el sistema revisa que el turno esté libre.

3. Mostrar la confirmación con el código `OP-…`.

   > La cita quedó agendada con un código único.

4. Abrir Gmail y mostrar el correo *"orientate.pe – Cita confirmada"*.

   > Y al instante llega el correo de confirmación con todos los datos.

5. (Opcional, si sobra tiempo) Escribir: `quiero agendar una cita`, luego `Soy Ana Torres, <tu correo>, test vocacional el sábado 5 de diciembre a las 10 am`.

   > Si el turno ya está ocupado, el bot no agenda: sugiere los turnos libres más cercanos.

## Escena 4 · Demo: panel y socios (2:30–3:15) · Alvaro

**Pantalla:** panel en `http://localhost:8501`.

> Esta es la misma cita, que apareció sola en el panel: se actualiza cada 15 segundos. Vemos las citas por día y por servicio, los ingresos estimados y la tabla de próximas citas, con los correos ocultos.

Cambiar a la pestaña **Socios en SUNAT**.

> Aquí están los 27 socios que validó el robot de UiPath en SUNAT: 26 activos y uno en baja definitiva, Sodimac, que el panel marca en rojo para revisar la alianza.

Cambiar a **Buscar RUC** y escribir `UTP`.

> También podemos buscar un socio por nombre o por RUC.

## Escena 5 · Cómo funciona: n8n y prompt (3:15–4:00) · Gian

**Pantalla:** el flujo en n8n, luego la lámina 9.

> Este es el flujo en n8n. El nodo Decidir ruta separa las consultas de las citas. En las citas, Gemini solo extrae datos: este es el prompt. Le damos un rol estrecho, la fecha de hoy, reglas para fechas y horas, cuatro ejemplos y temperatura cero, y le pedimos solo un JSON. Después, el código valida el turno: la IA nunca decide sola si una cita es válida. Y si Gemini falla o se acaba la cuota, el bot sigue agendando con un respaldo por patrones.

## Escena 6 · CI/CD y contenedores (4:00–4:40) · Alvaro

**Pantalla:** GitHub Actions (https://github.com/giancarlovilch/final-hdpr/actions), luego las láminas 12 y 13.

> Todo el código está en GitHub. En cada cambio, GitHub Actions prueba el chatbot y el panel; si pasan, construye la imagen Docker, la levanta, comprueba que responde y la publica. Aquí se ven los tres trabajos en verde. Y con Docker Compose, un solo comando levanta n8n, el panel y el túnel.

## Escena 7 · Conclusiones (4:40–5:00) · Ambos

**Pantalla:** lámina 18.

**Gian:**
> Integrar RPA, IA y contenedores resolvió el problema completo: el postulante agenda solo y el asesor se enfoca en orientar.

**Alvaro:**
> Y probar con servicios reales nos ayudó a encontrar errores que las pruebas simuladas no mostraban. Gracias.

## Consejos para grabar

- Graben la pantalla con **Win + G** (Xbox Game Bar) o con OBS; el celular se puede proyectar con Telegram Desktop.
- Ensayen la demo una vez antes: el túnel cambia de URL en cada inicio y hay que volver a publicar el flujo.
- Si se pasan de 5 minutos, recorten la parte opcional de la escena 3.
