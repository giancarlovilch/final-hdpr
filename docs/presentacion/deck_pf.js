// Presentacion del proyecto final (mismo estilo que la de la TA4).
// Uso: NODE_PATH=<node_modules con pptxgenjs> SKILL=<skill pptx> node deck_pf.js
const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');
const { applyTheme } = require(process.env.SKILL + '/scripts/apply_theme.js');

const DOCS = path.resolve(__dirname, '..');
// BN=1 genera la version en blanco y negro (tema en grises e imagenes en escala de grises).
const BN = process.env.BN === '1';
const GRIS = path.join(DOCS, 'salida', '_grises');
const img = (f) => (BN ? path.join(GRIS, path.basename(f)) : f);
const cap = (n) => img(path.join(DOCS, 'capturas', n + '.png'));
const hay = (n) => fs.existsSync(path.join(DOCS, 'capturas', n + '.png'));
const ARQ = img(path.join(DOCS, 'diagramas', 'arquitectura.png'));
const LOGO = img(path.join(DOCS, 'diagramas', 'logo_utp.png'));
const OUT = path.join(DOCS, 'salida', BN ? 'Presentacion_PF_Grupo6_BN.pptx' : 'Presentacion_PF_Grupo6.pptx');
const BORDE = BN ? 'BFBFBF' : 'D9CFD2';
const REPO = 'github.com/giancarlovilch/final-hdpr';

const THEME = {
  name: BN ? 'orientate.pe PF BN' : 'orientate.pe PF', headFontFace: 'Cambria', bodyFontFace: 'Calibri',
  colors: BN ? { dk1: '000000', lt1: 'FFFFFF', dk2: '404040', lt2: 'EFEFEF', accent1: '000000', accent2: '000000', accent3: 'D9D9D9', accent4: '333333', accent5: '595959', accent6: '595959', hlink: '000000', folHlink: '404040' } : { dk1: '211C1D', lt1: 'FFFFFF', dk2: '4A4546', lt2: 'F4EEF0', accent1: 'B50D30', accent2: '7A0A22', accent3: 'E9C5CE', accent4: '2F6F5E', accent5: 'C77700', accent6: '6B6566', hlink: 'B50D30', folHlink: '7A0A22' },
};
const pres = new pptxgen();
pres.layout = 'LAYOUT_16x9';
pres.title = 'Proyecto final - GRUPO 6';
pres.author = 'GRUPO 6';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

pres.defineSlideMaster({
  title: 'CONTENT', background: { color: C.background1 },
  objects: [{ placeholder: { options: { name: 'title', type: 'title', x: 0.5, y: 0.3, w: 9, h: 0.85, fontSize: 26, bold: true, color: C.text1, fontFace: 'Cambria', valign: 'top', margin: 0, align: 'left' }, text: '' } }],
  slideNumber: { x: 9.2, y: 5.25, w: 0.4, h: 0.25, fontSize: 10, color: C.accent6, align: 'right' },
});
pres.defineSlideMaster({
  title: 'DARK', background: { color: C.text1 },
  objects: [{ placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.45, w: 8.8, h: 0.9, fontSize: 30, bold: true, color: C.background1, fontFace: 'Cambria', valign: 'top', margin: 0, align: 'left' }, text: '' } }],
});
pres.defineSlideMaster({
  title: 'COVER', background: { color: C.text1 },
  objects: [{ placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 1.95, w: 8.8, h: 0.75, fontSize: 32, bold: true, color: C.background1, fontFace: 'Cambria', valign: 'top', margin: 0, align: 'left' }, text: '' } }],
});

const body = (s, text, o) => s.addText(text, Object.assign({ isTextBox: true, fontSize: 15, color: C.text1, margin: 0, valign: 'top' }, o));
const bullets = (s, items, o) => s.addText(items.map((t, i) => ({ text: t, options: { bullet: { indent: 14 }, breakLine: i < items.length - 1, paraSpaceAfter: 7 } })), Object.assign({ isTextBox: true, fontSize: 15, color: C.text1, margin: 0, valign: 'top' }, o));
const card = (s, x, y, w, h, title, text, o = {}) => {
  s.addShape(pres.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.08, fill: { color: o.fill || C.background2 }, line: { color: o.fill || C.background2 }, objectName: 'Tarjeta ' + title });
  body(s, title, { x: x + 0.14, y: y + 0.11, w: w - 0.28, h: 0.34, fontSize: o.titleSize || 15, bold: true, color: o.titleColor || C.accent2 });
  body(s, text, { x: x + 0.14, y: y + (o.textY || 0.46), w: w - 0.28, h: h - (o.textY || 0.46) - 0.08, fontSize: o.size || 14 });
};
const add = (master, title, notes) => {
  const s = pres.addSlide({ masterName: master });
  s.addText(title, { placeholder: 'title' });
  s.addNotes(notes);
  return s;
};
const table = (s, rows, o) => s.addTable(rows.map((r, i) => r.map((c) => ({ text: c, options: { bold: i === 0, color: i === 0 ? C.background1 : C.text1, fill: { color: i === 0 ? C.accent2 : (i % 2 ? C.background1 : C.background2) }, fontSize: o.fontSize || 14, valign: 'middle', margin: [0.04, 0.08, 0.04, 0.08] } }))), Object.assign({ border: { type: 'solid', pt: 0.5, color: BORDE } }, o));
const nota = (s, t, y = 4.98) => body(s, t, { x: 0.5, y, w: 8.6, h: 0.25, fontSize: 11, italic: true, color: C.text2 });
const pasos = (s, lista, y0, dy) => lista.forEach(([n, t, d], i) => {
  const y = y0 + i * dy;
  s.addShape(pres.ShapeType.ellipse, { x: 0.5, y: y + 0.02, w: 0.5, h: 0.5, fill: { color: C.accent2 }, line: { color: C.accent2 }, objectName: 'Paso ' + n });
  s.addText(n, { isTextBox: true, x: 0.5, y: y + 0.02, w: 0.5, h: 0.5, align: 'center', valign: 'middle', bold: true, fontSize: 16, color: C.background1, margin: 0 });
  body(s, t, { x: 1.2, y, w: 2.5, h: 0.55, bold: true, valign: 'middle' });
  body(s, d, { x: 3.7, y, w: 5.8, h: 0.55, valign: 'middle' });
});
// Imagen ajustada a una caja, centrada y sin deformar.
const imagen = (s, file, x, y, w, h, alt, ratio) => {
  let iw = w, ih = w / ratio;
  if (ih > h) { ih = h; iw = h * ratio; }
  s.addImage({ path: file, x: x + (w - iw) / 2, y: y + (h - ih) / 2, w: iw, h: ih, altText: alt });
};

// 1. Portada
let s = pres.addSlide({ masterName: 'COVER' });
s.addShape(pres.ShapeType.roundRect, { x: 0.6, y: 0.5, w: 3.5, h: 1.2, rectRadius: 0.08, fill: { color: C.background1 }, line: { color: C.background1 }, objectName: 'Fondo logo' });
s.addImage({ path: LOGO, x: 0.72, y: 0.6, w: 3.26, h: 1.0, altText: 'Logo de la Universidad Tecnológica del Perú' });
s.addText('Proyecto final: orientate.pe', { placeholder: 'title' });
body(s, 'Chatbot con citas, robot RPA y panel en tiempo real, en contenedores con CI/CD', { x: 0.6, y: 2.8, w: 8.8, h: 0.4, fontSize: 18, italic: true, color: C.accent3 });
body(s, [{ text: 'GRUPO 6: ', options: { bold: true } }, { text: 'Vilcamiche Chávez, Gian Carlo · Aranibar Cabrera, Alvaro Jose', options: { breakLine: true } }, { text: 'Docente: ', options: { bold: true } }, { text: 'López Uribe, Roosevelt Vladimir', options: { breakLine: true } }, { text: 'Herramientas de Desarrollo Profesional TIC · Sección 48774 · Ciclo 2026-II', options: { breakLine: true } }, { text: 'Repositorio: ', options: { bold: true } }, { text: REPO }], { x: 0.6, y: 3.55, w: 8.8, h: 1.4, fontSize: 15, color: C.background1, paraSpaceAfter: 4 });
s.addNotes('Presentamos el proyecto final. Partimos de la TA4 y la convertimos en una solución completa para orientate.pe, un centro de orientación vocacional ficticio: un chatbot que agenda citas, un robot que valida socios en SUNAT y un panel que muestra todo en vivo.');

// 2. Problema
s = add('CONTENT', 'orientate.pe pierde tiempo en tres tareas manuales', 'orientate.pe es un caso académico. Sus asesores responden lo mismo una y otra vez, agendan citas por teléfono sin control de turnos y verifican a mano en SUNAT a sus universidades y empresas socias. Nadie ve en un solo lugar cuántas citas hay ni qué socios tienen problemas.');
card(s, 0.5, 1.3, 2.86, 2.6, 'Atención repetitiva', 'Precios, horarios, sede y requisitos: un asesor responde lo mismo, uno por uno.', { size: 15, titleSize: 17, textY: 0.6 });
card(s, 3.57, 1.3, 2.86, 2.6, 'Citas manuales', 'Por teléfono o en la sede, sin confirmación escrita ni control de turnos ocupados.', { size: 15, titleSize: 17, textY: 0.6 });
card(s, 6.64, 1.3, 2.86, 2.6, 'Socios sin visibilidad', 'El RUC se busca a mano en SUNAT y nadie ve citas ni alertas en un solo lugar.', { size: 15, titleSize: 17, textY: 0.6 });
body(s, 'El asesor dedica su tiempo a lo repetitivo, no a orientar.', { x: 0.5, y: 4.15, w: 9, h: 0.4, fontSize: 18, bold: true, color: C.accent2 });

// 3. Objetivos
s = add('CONTENT', 'Cinco objetivos medibles guían el prototipo', 'Cada objetivo tiene un indicador que comprobamos en las pruebas. Al final mostramos el resultado real de cada uno.');
table(s, [['Objetivo', 'Meta'], ['Responder consultas por Telegram', 'Sin asesor, en menos de 10 s'], ['Agendar citas con IA', 'En 1 a 3 mensajes, sin turnos inválidos'], ['Validar socios en SUNAT con UiPath', '20 o más RUC sin digitación'], ['Panel que se actualiza solo', 'Cita visible en 15 s o menos'], ['Contenedores con CI/CD', 'Pruebas e imagen en cada cambio']], { x: 0.5, y: 1.3, w: 9, colW: [4.6, 4.4], rowH: 0.52, fontSize: 15 });

// 4. Historia
s = add('CONTENT', hay('telegram_cita') ? 'El postulante agenda solo, por Telegram' : 'Lucía agenda su cita sola, en tres mensajes', 'Lucía es un personaje de ejemplo. Escribe como hablaría con una persona; Gemini entiende el mensaje y el sistema valida el turno. La conversación es la de nuestras pruebas, resumida.');
if (hay('telegram_cita')) {
  imagen(s, cap('telegram_cita'), 0.5, 1.15, 2.4, 3.85, 'Reserva de una cita por Telegram', 588 / 1280);
} else {
  const burbuja = (texto, y, h, mia) => {
    const x = mia ? 1.6 : 0.5, w = mia ? 3.3 : 4.4;
    s.addShape(pres.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.1, fill: { color: mia ? C.accent2 : C.background2 }, line: { color: mia ? C.accent2 : C.background2 }, objectName: mia ? 'Mensaje de Lucía' : 'Respuesta del bot' });
    s.addText(texto, { isTextBox: true, x: x + 0.12, y, w: w - 0.24, h, fontSize: 12.5, color: mia ? C.background1 : C.text1, valign: 'middle', margin: 0 });
  };
  burbuja('Quiero agendar una cita', 1.2, 0.36, true);
  burbuja('Claro. Para agendar me falta tu nombre, correo, servicio, fecha y hora.', 1.64, 0.55, false);
  burbuja('Soy Gian Vilcamiche, mysoloboticas@gmail.com', 2.27, 0.52, true);
  burbuja('test vocacional el martes a las 10 am', 2.87, 0.36, true);
  burbuja('¡Listo, Gian! Código: OP-20261201-001. Test vocacional (S/ 60), martes 1 de diciembre, 10:00 a. m. Te envié la confirmación por correo.', 3.31, 0.85, false);
}
bullets(s, hay('telegram_cita') ? ['Gemini convierte «para el sábado 10am» en 2026-12-05 y 10:00', 'Si falta un dato, lo pide: aquí, el nombre', 'Recuerda lo que ya se dijo durante 30 minutos', 'Si el turno está ocupado, sugiere los libres más cercanos', 'La cita queda en Excel y llega un correo'] : ['Gemini convierte «el martes a las 10 am» en 2026-12-01 y 10:00', 'Recuerda lo que Lucía ya dijo durante 30 minutos', 'Si el turno está ocupado, sugiere los libres más cercanos', 'La cita queda en Excel y le llega un correo'], hay('telegram_cita') ? { x: 3.2, y: 1.4, w: 6.3, h: 3.4, fontSize: 17 } : { x: 5.3, y: 1.3, w: 4.2, h: 3.4, fontSize: 16 });
nota(s, hay('telegram_cita') ? 'Reserva real por Telegram del 29 de noviembre de 2026. Empresa, precios y cita ficticios.' : 'Prueba real del 29 de noviembre de 2026. Empresa, precios y cita ficticios.');

// 4b. Correo de confirmacion
if (hay('correo')) {
  s = add('CONTENT', 'Y la confirmación le llega por correo al instante', 'Este es el correo real que envió n8n por Gmail al terminar una reserva hecha por Telegram: la cita OP-20261205-002. Lleva el código, el servicio, el precio, la fecha, la hora y la sede. El remitente aparece como orientate.pe.');
  imagen(s, cap('correo'), 0.5, 1.15, 5.9, 3.85, 'Correo de confirmación de la cita', 1272 / 887);
  bullets(s, ['Enviado por n8n con Gmail', 'Remitente: «orientate.pe»', 'Código único por cita', 'Mismos datos que el Excel y el panel'], { x: 6.7, y: 1.4, w: 2.85, h: 3.2, fontSize: 15 });
  nota(s, 'Reserva real por Telegram del 29 de noviembre de 2026, cita OP-20261205-002.');
}

// 5. Ejes tematicos
s = add('CONTENT', 'Integramos tres ejes del curso y una interfaz', 'La rúbrica pide al menos tres ejes. Usamos RPA y bots, CI/CD con contenedores, e IA generativa con prompt engineering, más una interfaz en Streamlit. Sobre la IA: usamos Gemini por su capa gratuita; el diseño del prompt es el mismo que con OpenAI y el modelo se cambia en un nodo de n8n.');
table(s, [['Eje', 'Dónde está en el proyecto'], ['RPA y bots', 'UiPath valida RUC en SUNAT; n8n atiende Telegram, guarda citas y envía el correo'], ['CI/CD con contenedores', 'Docker Compose levanta todo; GitHub Actions prueba, construye y publica la imagen'], ['IA y prompt engineering', 'Gemini extrae los datos de la cita de un mensaje libre'], ['Interfaz Streamlit', 'Panel de citas y socios que se actualiza cada 15 s']], { x: 0.5, y: 1.3, w: 9, colW: [2.5, 6.5], rowH: [0.45, 0.62, 0.62, 0.62, 0.62], fontSize: 15 });

// 6. Arquitectura
s = add('CONTENT', 'n8n es el centro y el Excel une las piezas', 'n8n recibe el mensaje por el túnel, usa Gemini para entender la cita, la guarda en Excel y la confirma por Gmail. El robot de UiPath mantiene la lista de socios. El panel lee los dos Excel. GitHub Actions construye y publica la imagen del panel.');
imagen(s, ARQ, 0.5, 1.15, 9, 4.0, 'Arquitectura de orientate.pe', 1344 / 844);

// 7. Recorrido de una cita
s = add('CONTENT', 'Así se procesa cada mensaje', 'El nodo Decidir ruta separa consultas de citas. En la ruta de citas, la IA solo extrae datos: el código valida el turno y decide. Así una respuesta inesperada del modelo nunca crea una cita inválida.');
pasos(s, [['1', 'Decidir ruta', '¿Consulta, cita o cancelar? Las consultas siguen como en la TA4'], ['2', 'Gemini extrae', 'Nombre, correo, servicio, fecha y hora en JSON'], ['3', 'Validar turno', 'Horario, domingo, fecha pasada, turno ocupado, correo válido'], ['4', 'Pedir o guardar', 'Si falta algo lo pide; si está completa la guarda en Excel'], ['5', 'Confirmar', 'Correo por Gmail y mensaje con código por Telegram']], 1.25, 0.76);

// 8. Prompt engineering
s = add('CONTENT', 'El prompt resuelve la tarea clave: entender la cita', 'Este es el corazón del criterio de IA. El prompt da un rol estrecho, inyecta la fecha de Lima y los datos previos, pide solo JSON con reglas explícitas y trae cuatro ejemplos. La temperatura es 0. Y siempre hay un respaldo por patrones si Gemini falla o se acaba la cuota.');
table(s, [['Técnica', 'Cómo la aplicamos'], ['Rol y tarea única', 'Solo extrae datos; no conversa'], ['Contexto dinámico', 'Fecha y hora de Lima y datos ya dados'], ['Salida estructurada', 'JSON de 5 claves; null si falta'], ['Reglas y few-shot', 'Fechas relativas, 24 h; 4 ejemplos'], ['Temperatura 0', 'Misma entrada, misma salida']], { x: 0.5, y: 1.25, w: 4.9, colW: [1.95, 2.95], rowH: 0.5, fontSize: 13 });
s.addShape(pres.ShapeType.roundRect, { x: 5.6, y: 1.25, w: 3.9, h: 3.0, rectRadius: 0.06, fill: { color: C.background2 }, line: { color: C.background2 }, objectName: 'Ejemplo de extraccion' });
body(s, 'Mensaje', { x: 5.75, y: 1.35, w: 3.6, h: 0.3, fontSize: 13, bold: true, color: C.accent2 });
body(s, '«el viernes en la tarde para la entrevista»', { x: 5.75, y: 1.65, w: 3.6, h: 0.5, fontSize: 14, italic: true });
body(s, 'Respuesta de Gemini', { x: 5.75, y: 2.25, w: 3.6, h: 0.3, fontSize: 13, bold: true, color: C.accent2 });
body(s, '{"nombre": null,\n "correo": null,\n "servicio": "taller_entrevista",\n "fecha": "2026-12-11",\n "hora": null}', { x: 5.75, y: 2.55, w: 3.6, h: 1.6, fontSize: 12.5, fontFace: 'Consolas' });
nota(s, '«en la tarde» no es una hora exacta: el modelo devuelve null y el bot pregunta la hora.', 4.45);

// 9. Panel de citas
s = add('CONTENT', 'El panel muestra cada cita en 15 segundos', 'El panel de Streamlit lee el Excel de citas y se actualiza solo. Muestra citas del periodo, citas de hoy, ingresos estimados y el servicio más pedido, con gráficos por día y por servicio. Los correos se muestran ocultos para poder proyectarlo.');
imagen(s, cap('panel_citas'), 0.5, 1.15, 6.2, 3.85, 'Panel de citas en Streamlit', 2049 / 1350);
bullets(s, ['Filtros por periodo y servicio', 'Ingresos estimados por precio', 'Correos ocultos: my***@gmail.com', 'Corre en un contenedor Docker'], { x: 6.95, y: 1.4, w: 2.6, h: 3.4, fontSize: 14 });

// 10. Socios en SUNAT
s = add('CONTENT', 'El robot validó 27 socios y el panel alerta 1 baja', 'El robot de UiPath consultó 27 RUC en SUNAT. 26 están activos y Sodimac Perú S.A. figura en baja definitiva: el panel lo marca en rojo para revisar la alianza. Para agregar un socio basta escribir su RUC en el Excel y ejecutar el robot.');
[['27', 'socios validados', C.accent2], ['26', 'activos en SUNAT', C.accent4], ['1', 'en baja definitiva', C.accent1]].forEach(([n, l, col], i) => {
  body(s, n, { x: 0.5, y: 1.25 + i * 1.28, w: 1.1, h: 0.75, fontSize: 44, bold: true, color: col, fontFace: 'Cambria' });
  body(s, l, { x: 0.5, y: 1.98 + i * 1.28, w: 2.4, h: 0.3, fontSize: 14 });
});
imagen(s, cap('panel_socios'), 3.0, 1.2, 6.5, 3.75, 'Socios en SUNAT con alerta', 2049 / 1350);

// 11. CI/CD
s = add('CONTENT', 'Cada cambio se prueba y se publica solo', 'GitHub Actions corre en cada push. Primero prueba el chatbot y el panel en paralelo; solo si ambos pasan, construye la imagen Docker, la levanta, comprueba que responde y la publica en GitHub Packages. Así una versión con errores nunca se publica. La última ejecución pasó en 1 minuto 25 segundos.');
imagen(s, cap('github_actions'), 0.5, 1.15, 5.6, 3.85, 'Pipeline de CI/CD en GitHub Actions', 2049 / 1230);

[['Chatbot', '22 pruebas y flujo igual al código'], ['Panel', 'pyflakes y 4 pruebas con pytest'], ['Docker', 'Construye, levanta y publica la imagen']].forEach(([t, d], i) => card(s, 6.35, 1.2 + i * 1.2, 3.15, 1.05, t, d, { size: 13.5, titleSize: 15, textY: 0.45 }));
body(s, REPO + '/actions', { x: 6.35, y: 4.8, w: 3.15, h: 0.25, fontSize: 11, color: C.text2 });

// 12. Contenedores
s = add('CONTENT', 'Un comando levanta todo el sistema', 'docker-compose.yml define tres servicios en la misma red. Las versiones de las imágenes están fijadas para que el entorno sea igual en cualquier PC. El túnel es un perfil opcional, porque solo hace falta para Telegram. En Windows, Iniciar_PF.bat hace lo mismo y además vuelve a crear el túnel.');
card(s, 0.5, 1.3, 2.86, 2.2, 'n8n 2.46.4', 'Chatbot y citas. Lee el Excel de socios y escribe el de citas.', { size: 14, titleSize: 17, textY: 0.6 });
card(s, 3.57, 1.3, 2.86, 2.2, 'dashboard', 'Imagen propia de Streamlit, construida con su Dockerfile.', { size: 14, titleSize: 17, textY: 0.6 });
card(s, 6.64, 1.3, 2.86, 2.2, 'tunel', 'Cloudflare 2026.10.7. Perfil opcional para Telegram.', { size: 14, titleSize: 17, textY: 0.6 });
body(s, 'docker compose up -d --build', { x: 0.5, y: 3.85, w: 9, h: 0.5, fontSize: 20, fontFace: 'Consolas', bold: true, color: C.accent2 });

// 13. Resultados
s = add('CONTENT', 'Los cinco objetivos se cumplieron en las pruebas', 'Comparamos lo esperado con lo que obtuvimos. Todos los datos vienen de nuestras pruebas del 29 de noviembre de 2026.');
table(s, [['Objetivo', 'Resultado real'], ['Consultas por Telegram', 'Respuestas y lista de socios en segundos'], ['Citas con IA', 'Cita en 3 mensajes; turno ocupado rechazado con alternativas'], ['Socios en SUNAT', '27 consultados: 26 activos y 1 en baja'], ['Panel', 'Cita y alerta visibles; se actualiza cada 15 s'], ['CI/CD', '3 de 3 jobs en verde en 1 min 25 s']], { x: 0.5, y: 1.3, w: 9, colW: [2.9, 6.1], rowH: 0.52, fontSize: 15 });

// 14. Leccion
s = add('CONTENT', 'Probar con Telegram real reveló un error oculto', 'En las pruebas internas todo funcionaba, pero con Telegram real el bot no respondía. Los registros de n8n mostraban "webhook not registered": al nodo disparador le faltaba su identificador. Lo corregimos en el generador del flujo y el pipeline volvió a pasar en verde. La lección: una prueba simulada no reemplaza la prueba con el servicio real.');
table(s, [['Síntoma', 'Causa', 'Corrección'], ['El bot no respondía', 'Al disparador le faltaba su webhookId', 'Identificador fijo en el generador'], ['n8n rechazaba los mensajes', 'La URL usaba el nombre del nodo', 'Reimportar y volver a publicar']], { x: 0.5, y: 1.35, w: 9, colW: [2.8, 3.3, 2.9], rowH: 0.6 });
body(s, [{ text: 'Respaldo adicional: ', options: { bold: true } }, { text: 'si Gemini falla o se agota la cuota, el bot extrae correo, fecha y hora por patrones y sigue agendando.' }], { x: 0.5, y: 3.55, w: 9, h: 0.7 });

// 15. Demo
s = add('CONTENT', 'Demostración en vivo', 'Hacemos la reserva en vivo y mostramos cómo aparece en el panel. Antes de exponer encendemos el sistema y publicamos el flujo, porque el túnel cambia de URL en cada inicio.');
pasos(s, [['1', 'Iniciar_PF.bat', 'Enciende túnel, n8n y panel'], ['2', 'n8n', 'Publicar el flujo «Chatbot con citas (PF)»'], ['3', 'Telegram', '«quiero agendar una cita» y luego los datos'], ['4', 'Correo', 'Mostrar la confirmación con el código'], ['5', 'Panel', 'La cita aparece en localhost:8501']], 1.25, 0.76);

// 16. Impacto
s = add('CONTENT', 'Un mismo sistema mejora el trabajo de todos', 'Cada persona gana algo distinto. Somos claros con el alcance: es un prototipo en nuestra PC con un túnel temporal. Para operar de verdad faltan un servidor permanente, recordatorios y la cancelación de citas confirmadas.');
card(s, 0.5, 1.3, 2.86, 2.3, 'Postulante', 'Pregunta y agenda a cualquier hora, y recibe su confirmación por correo.', { size: 15, titleSize: 18, textY: 0.55 });
card(s, 3.57, 1.3, 2.86, 2.3, 'Asesor', 'Deja lo repetitivo al robot y al chatbot, y se enfoca en orientar.', { size: 15, titleSize: 18, textY: 0.55 });
card(s, 6.64, 1.3, 2.86, 2.3, 'orientate.pe', 'Ve citas, ingresos estimados y socios en riesgo en un panel.', { size: 15, titleSize: 18, textY: 0.55 });
body(s, [{ text: 'Siguiente paso: ', options: { bold: true, color: C.accent2 } }, { text: 'servidor permanente con URL fija, recordatorios automáticos y cancelación de citas.' }], { x: 0.5, y: 3.85, w: 9, h: 0.8 });

// 17. Conclusiones
s = pres.addSlide({ masterName: 'DARK' });
s.addText('Conclusiones', { placeholder: 'title' });
s.addText(['RPA, IA y contenedores resolvieron el problema completo, no solo una parte', 'La IA rinde mejor con un rol estrecho: Gemini extrae y el código valida', 'Separar la lógica con pruebas hizo posible el CI/CD', 'El Excel de la TA4 alimenta ahora al chatbot y al panel sin cambiar código', 'Probar con servicios reales encontró errores que las pruebas simuladas no ven'].map((t, i) => ({ text: t, options: { bullet: { indent: 16 }, breakLine: i < 4, paraSpaceAfter: 10 } })), { isTextBox: true, x: 0.6, y: 1.5, w: 8.8, h: 3.2, fontSize: 18, color: C.background1, margin: 0, valign: 'top' });
s.addNotes('Cerramos con estas ideas. Lo más valioso fue integrar las piezas y probarlas con servicios reales.');

// 18. Gracias
s = pres.addSlide({ masterName: 'COVER' });
s.addText('¡Gracias!', { placeholder: 'title' });
body(s, 'Preguntas · ' + REPO, { x: 0.6, y: 2.8, w: 8.8, h: 0.5, fontSize: 20, color: C.accent3 });
s.addNotes('Agradecemos la atención y abrimos espacio para preguntas. El código está en el repositorio.');

(async () => {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('ok', OUT, hay('telegram_cita') ? '(con captura de Telegram)' : '(conversacion dibujada)');
})().catch((e) => { console.error(e); process.exit(1); });
