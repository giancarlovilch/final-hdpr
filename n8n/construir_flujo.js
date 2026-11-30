// Genera orientate_pe_pf.json (flujo de n8n del proyecto final) a partir de faq_logica.js y citas_logica.js.
// Uso: node construir_flujo.js
const fs = require('fs');
const path = require('path');

// Identificador estable de webhook por nodo (n8n lo necesita para registrar la URL en Telegram).
const webhookId = (nombre) => { const h = require('crypto').createHash('md5').update('orientate-pf:' + nombre).digest('hex'); return [h.slice(0, 8), h.slice(8, 12), '4' + h.slice(13, 16), '8' + h.slice(17, 20), h.slice(20, 32)].join('-'); };
const leer = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
// Solo las funciones y constantes: sin el bloque de prueba de n8n ni module.exports.
const libreria = (f) => leer(f).replace(/\/\/ Inicio-n8n[\s\S]*?\/\/ Fin-n8n\n?/, '').replace(/\nif \(typeof module !== 'undefined'\)[^\n]*\n?/, '\n').trim();
const FAQ = libreria('faq_logica.js');
const CITAS = libreria('citas_logica.js');

const CRED_TELEGRAM = { telegramApi: { id: 'rSxb9t6SfyWGdRR6', name: 'Telegram account' } };
const CRED_GEMINI = { googlePalmApi: { id: 'dGAdCrMHD3aYrZDV', name: 'Google Gemini(PaLM) Api account' } };
const CRED_SMTP = { smtp: { id: 'T3aaMimo0kkYUO8F', name: 'SMTP account' } };
const MODELO = 'models/gemini-3.5-flash-lite';
const RUTA_SOCIOS = '/files/ruc/Excel_Entrada_RUC_OrientatePe.xlsx';
const RUTA_CITAS = '/files/pf/citas.xlsx';

const codigoRuta = `${FAQ}

${CITAS}

// Decide si el mensaje es una reserva de cita o una consulta (FAQ y socios de la TA4).
const mensaje = $('Telegram: recibir mensaje').first().json.message || {};
const texto = mensaje.text || '';
const chatId = mensaje.chat ? mensaje.chat.id : null;
const estado = $getWorkflowStaticData('global');
if (!estado.pendientes) estado.pendientes = {};
const pendiente = pendienteVigente(estado.pendientes[chatId]);
if (!pendiente) delete estado.pendientes[chatId];
const ruta = decidirRuta(texto, pendiente);
const ahora = ahoraLima();

if (ruta === 'cancelar') {
  delete estado.pendientes[chatId];
  return [{ json: { ruta: 'consulta', chatId, pregunta: texto, usarIA: false, tema: 'cita_cancelada', respuestaBase: '',
    respuestaDirecta: 'Listo, cancelé la reserva. Si quieres agendar más adelante, escribe «quiero agendar una cita».' }, pairedItem: { item: 0 } }];
}
if (ruta === 'cita') {
  return [{ json: { ruta: 'cita', chatId, pregunta: texto, hoy: ahora.fecha,
    hoyTexto: \`\${fechaLarga(ahora.fecha)} de \${ahora.fecha.slice(0, 4)} (\${ahora.fecha}), \${ahora.texto.slice(11)} en Lima\`,
    pendienteJson: JSON.stringify(pendiente ? pendiente.datos : {}), nuevaReserva: !pendiente }, pairedItem: { item: 0 } }];
}
const entidades = cargarEntidades($input.all().map((item) => item.json));
const respuestaEntidades = consultarEntidades(texto, entidades);
const encontrada = respuestaEntidades ? null : buscarFaq(texto);
return [{ json: {
  ruta: 'consulta', chatId, pregunta: texto,
  usarIA: Boolean(encontrada),
  tema: respuestaEntidades ? 'consulta_ruc' : (encontrada ? encontrada.tema : 'no_entendido'),
  respuestaBase: encontrada ? encontrada.respuesta : '',
  respuestaDirecta: respuestaEntidades || 'Disculpa, no entendí tu consulta o no está relacionada con orientate.pe. Puedo ayudarte con servicios, precios, horarios, sede, test vocacional, requisitos de postulación, citas y el estado en SUNAT de entidades de nuestra lista.',
}, pairedItem: { item: 0 } }];
`;

const codigoValidar = `${CITAS}

// Junta lo que extrajo Gemini con lo que el postulante ya habia dado, valida el turno y arma la cita.
const r = $('Decidir ruta').first().json;
const salidaIA = $('IA: extraer datos de la cita').first().json || {};
const citas = $input.all().map((item) => item.json).filter((c) => c.Codigo);
const ahora = ahoraLima();
const estado = $getWorkflowStaticData('global');
if (!estado.pendientes) estado.pendientes = {};
const anterior = estado.pendientes[r.chatId] ? estado.pendientes[r.chatId].datos : {};
const extraido = leerExtraccion(salidaIA.text, r.pregunta, ahora.fecha);
const datos = combinar(anterior, extraido);
const v = validar(datos, citas, ahora);
// La bienvenida solo se muestra si el primer mensaje no trajo ningun dato.
const sinDatos = ['nombre', 'correo', 'servicio', 'fecha', 'hora'].every((k) => !extraido[k]);
const base = { chatId: r.chatId, origen: extraido.origen, datos: v.datos };
if (!v.completa) {
  estado.pendientes[r.chatId] = { datos: v.datos, ts: Date.now() };
  return [{ json: Object.assign(base, { completa: false, respuesta: (r.nuevaReserva && sinDatos ? INTRO_RESERVA : '') + v.mensaje }), pairedItem: { item: 0 } }];
}
delete estado.pendientes[r.chatId];
const cita = crearCita(v.datos, citas, ahora);
const filas = citas.map((c) => Object.fromEntries(COLUMNAS.map((k) => [k, c[k] === undefined ? '' : c[k]]))).concat([cita]);
return [{ json: Object.assign(base, { completa: true, cita, filas, respuesta: mensajeConfirmacion(cita),
  asunto: \`orientate.pe – Cita confirmada \${cita.Codigo}\`, html: correoHtml(cita) }), pairedItem: { item: 0 } }];
`;

const promptExtraccion = `=Eres el módulo de reservas de orientate.pe, un centro de orientación vocacional en Lima. Tu única tarea es extraer datos de un mensaje para agendar una cita. No respondes al postulante.

Hoy es {{ $json.hoyTexto }}.
Servicios válidos (usa exactamente la clave):
- test_vocacional: test vocacional, test, descubrir carrera.
- asesoria_individual: asesoría, asesoría de postulación, orientación personal.
- taller_entrevista: taller, entrevista, preparación para entrevista.

Datos que el postulante ya dio en mensajes anteriores: {{ $json.pendienteJson }}
Mensaje nuevo: """{{ $json.pregunta }}"""

Devuelve SOLO un objeto JSON con estas claves: nombre, correo, servicio, fecha, hora.
Reglas:
1. Extrae solo lo que aparece en el mensaje nuevo. Si un dato no aparece, usa null. No inventes ni copies los datos anteriores.
2. nombre: nombre y apellido de la persona, con mayúscula inicial. No confundas el nombre con el servicio.
3. correo: en minúsculas, tal como lo escribió.
4. servicio: una de las tres claves, o null.
5. fecha: formato AAAA-MM-DD. Resuelve fechas relativas con la fecha de hoy: "mañana" es hoy + 1; "el lunes" es el próximo lunes después de hoy; "el 15" es el próximo día 15.
6. hora: formato HH:MM en 24 horas. "4 pm" o "4 de la tarde" = "16:00"; "10 am" = "10:00"; "mediodía" = "12:00". Si solo dice "en la mañana" o "en la tarde", usa null.
7. Si el mensaje corrige un dato anterior ("mejor a las 11"), devuelve el valor nuevo.
8. Sin texto adicional, sin explicación y sin bloques de código.

Ejemplos (suponiendo que hoy es lunes 2026-12-07):
Mensaje: "Hola, soy Ana Torres, quiero el test vocacional mañana a las 4 pm, mi correo es Ana.T@gmail.com"
{"nombre":"Ana Torres","correo":"ana.t@gmail.com","servicio":"test_vocacional","fecha":"2026-12-08","hora":"16:00"}
Mensaje: "quiero agendar una cita"
{"nombre":null,"correo":null,"servicio":null,"fecha":null,"hora":null}
Mensaje: "el viernes en la tarde para la entrevista"
{"nombre":null,"correo":null,"servicio":"taller_entrevista","fecha":"2026-12-11","hora":null}
Mensaje: "mejor a las 11"
{"nombre":null,"correo":null,"servicio":null,"fecha":null,"hora":"11:00"}`;

const telegram = (id, name, x, y, chatId, text, extra) => Object.assign({
  id, name, webhookId: webhookId(name), type: 'n8n-nodes-base.telegram', typeVersion: 1.2, position: [x, y], credentials: CRED_TELEGRAM,
  parameters: { chatId, text, additionalFields: { appendAttribution: false } },
}, extra || {});
const DR = "$('Decidir ruta').item.json";
const VC = "$('Validar y armar la cita').first().json";

const nodes = [
  { id: 'n01', name: 'Telegram: recibir mensaje', webhookId: webhookId('Telegram: recibir mensaje'), type: 'n8n-nodes-base.telegramTrigger', typeVersion: 1.2, position: [0, 300], credentials: CRED_TELEGRAM, parameters: { updates: ['message'], additionalFields: {} } },
  { id: 'n02', name: 'Excel socios: leer archivo', type: 'n8n-nodes-base.readWriteFile', typeVersion: 1, position: [220, 300], parameters: { fileSelector: RUTA_SOCIOS, options: {} } },
  { id: 'n03', name: 'Excel socios: extraer filas', type: 'n8n-nodes-base.extractFromFile', typeVersion: 1, position: [440, 300], parameters: { operation: 'xlsx', options: { sheetName: 'RUC_Entrada', headerRow: true } } },
  { id: 'n04', name: 'Decidir ruta', type: 'n8n-nodes-base.code', typeVersion: 2, position: [660, 300], parameters: { jsCode: codigoRuta } },
  { id: 'n05', name: '¿Quiere agendar una cita?', type: 'n8n-nodes-base.if', typeVersion: 2.2, position: [880, 300], parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 }, combinator: 'and', conditions: [{ id: 'c1', leftValue: '={{ $json.ruta }}', rightValue: 'cita', operator: { type: 'string', operation: 'equals' } }] }, options: {} } },

  // Rama de consultas (igual que en la TA4)
  { id: 'n10', name: '¿Requiere redacción con IA?', type: 'n8n-nodes-base.if', typeVersion: 2.2, position: [1100, 560], parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 }, combinator: 'and', conditions: [{ id: 'c2', leftValue: '={{ $json.usarIA }}', rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} } },
  { id: 'n11', name: 'IA: redactar respuesta con la FAQ', type: '@n8n/n8n-nodes-langchain.chainLlm', typeVersion: 1.7, position: [1320, 460], parameters: { promptType: 'define', text: "=Eres el asistente virtual de orientate.pe, un centro privado de orientación vocacional y admisión universitaria en Perú. Atiendes a postulantes con un tono cercano y claro, en español.\n\nReglas:\n- Usa SOLO la información de DATOS. No agregues precios, fechas, direcciones ni requisitos que no aparezcan ahí.\n- Responde en un máximo de 3 oraciones, en texto simple.\n- No hagas preguntas de cierre: otro mensaje se encarga de eso.\n\nPREGUNTA DEL POSTULANTE: {{ $json.pregunta }}\nDATOS: {{ $json.respuestaBase }}", batching: {} } },
  { id: 'n12', name: 'Modelo Gemini (FAQ)', type: '@n8n/n8n-nodes-langchain.lmChatGoogleGemini', typeVersion: 1, position: [1320, 680], credentials: CRED_GEMINI, parameters: { modelName: MODELO, options: { temperature: 0.3 } } },
  telegram('n13', 'Telegram: enviar respuesta', 1640, 460, `={{ ${DR}.chatId }}`, `={{ $json.text || ${DR}.respuestaBase }}`),
  telegram('n14', 'Telegram: respuesta directa', 1320, 860, `={{ ${DR}.chatId }}`, `={{ ${DR}.respuestaDirecta }}`),
  telegram('n15', 'Telegram: mensaje de cierre', 1860, 660, `={{ ${DR}.chatId }}`, '¿Deseas agendar una cita? Escribe «sí» y te ayudo. ¿O puedo ayudarte con otra consulta?'),

  // Rama de citas (nueva en el proyecto final)
  { id: 'n20', name: 'IA: extraer datos de la cita', type: '@n8n/n8n-nodes-langchain.chainLlm', typeVersion: 1.7, position: [1100, 40], onError: 'continueRegularOutput', parameters: { promptType: 'define', text: promptExtraccion, batching: {} } },
  { id: 'n21', name: 'Modelo Gemini (citas)', type: '@n8n/n8n-nodes-langchain.lmChatGoogleGemini', typeVersion: 1, position: [1100, 240], credentials: CRED_GEMINI, parameters: { modelName: MODELO, options: { temperature: 0 } } },
  { id: 'n22', name: 'Excel citas: leer archivo', type: 'n8n-nodes-base.readWriteFile', typeVersion: 1, position: [1320, 40], parameters: { fileSelector: RUTA_CITAS, options: {} } },
  { id: 'n23', name: 'Excel citas: extraer filas', type: 'n8n-nodes-base.extractFromFile', typeVersion: 1, position: [1540, 40], alwaysOutputData: true, parameters: { operation: 'xlsx', options: { sheetName: 'Citas', headerRow: true } } },
  { id: 'n24', name: 'Validar y armar la cita', type: 'n8n-nodes-base.code', typeVersion: 2, position: [1760, 40], parameters: { jsCode: codigoValidar } },
  { id: 'n25', name: '¿Cita completa?', type: 'n8n-nodes-base.if', typeVersion: 2.2, position: [1980, 40], parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 }, combinator: 'and', conditions: [{ id: 'c3', leftValue: '={{ $json.completa }}', rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} } },
  { id: 'n26', name: 'Preparar filas', type: 'n8n-nodes-base.code', typeVersion: 2, position: [2200, -100], parameters: { jsCode: "// Una fila por cita para escribir el Excel completo.\nreturn $input.first().json.filas.map((fila) => ({ json: fila }));" } },
  { id: 'n27', name: 'Excel citas: convertir', type: 'n8n-nodes-base.convertToFile', typeVersion: 1.1, position: [2420, -100], parameters: { operation: 'xlsx', options: { fileName: 'citas.xlsx', sheetName: 'Citas' } } },
  { id: 'n28', name: 'Excel citas: guardar', type: 'n8n-nodes-base.readWriteFile', typeVersion: 1, position: [2640, -100], parameters: { operation: 'write', fileName: RUTA_CITAS, options: {} } },
  { id: 'n29', name: 'Correo: enviar confirmación', type: 'n8n-nodes-base.emailSend', typeVersion: 2.1, position: [2860, -100], executeOnce: true, onError: 'continueRegularOutput', credentials: CRED_SMTP, parameters: { fromEmail: 'orientate.pe <mysoloboticas@gmail.com>', toEmail: `={{ ${VC}.cita.Correo }}`, subject: `={{ ${VC}.asunto }}`, emailFormat: 'html', html: `={{ ${VC}.html }}`, options: { appendAttribution: false } } },
  telegram('n30', 'Telegram: confirmar cita', 3080, -100, `={{ ${VC}.chatId }}`, `={{ ${VC}.respuesta }}`, { executeOnce: true }),
  telegram('n31', 'Telegram: pedir datos que faltan', 2200, 160, `={{ ${VC}.chatId }}`, `={{ ${VC}.respuesta }}`),

  { id: 'n40', name: 'Nota del flujo', type: 'n8n-nodes-base.stickyNote', typeVersion: 1, position: [-60, -260], parameters: { width: 900, height: 230, content: '## orientate.pe - Chatbot con citas (Proyecto final, Grupo 6)\n1. Telegram recibe el mensaje y n8n lee el Excel de socios que actualiza el robot de UiPath.\n2. **Decidir ruta**: si el postulante quiere una cita, va arriba; si pregunta otra cosa, va abajo (FAQ y socios, como en la TA4).\n3. **Citas**: Gemini extrae nombre, correo, servicio, fecha y hora; el código valida el turno en el Excel de citas. Si falta algo, lo pide y recuerda lo ya dicho (30 min).\n4. Con la cita completa: guarda el Excel de citas, envía el correo de confirmación y responde por Telegram.\nCaso académico: empresa, precios y alianzas ficticios.' } },
];

const enlace = (destinos) => ({ main: destinos.map((lista) => lista.map((node) => ({ node, type: 'main', index: 0 }))) });
const connections = {
  'Telegram: recibir mensaje': enlace([['Excel socios: leer archivo']]),
  'Excel socios: leer archivo': enlace([['Excel socios: extraer filas']]),
  'Excel socios: extraer filas': enlace([['Decidir ruta']]),
  'Decidir ruta': enlace([['¿Quiere agendar una cita?']]),
  '¿Quiere agendar una cita?': enlace([['IA: extraer datos de la cita'], ['¿Requiere redacción con IA?']]),
  '¿Requiere redacción con IA?': enlace([['IA: redactar respuesta con la FAQ'], ['Telegram: respuesta directa']]),
  'IA: redactar respuesta con la FAQ': enlace([['Telegram: enviar respuesta']]),
  'Telegram: enviar respuesta': enlace([['Telegram: mensaje de cierre']]),
  'Telegram: respuesta directa': enlace([['Telegram: mensaje de cierre']]),
  'Modelo Gemini (FAQ)': { ai_languageModel: [[{ node: 'IA: redactar respuesta con la FAQ', type: 'ai_languageModel', index: 0 }]] },
  'Modelo Gemini (citas)': { ai_languageModel: [[{ node: 'IA: extraer datos de la cita', type: 'ai_languageModel', index: 0 }]] },
  'IA: extraer datos de la cita': enlace([['Excel citas: leer archivo']]),
  'Excel citas: leer archivo': enlace([['Excel citas: extraer filas']]),
  'Excel citas: extraer filas': enlace([['Validar y armar la cita']]),
  'Validar y armar la cita': enlace([['¿Cita completa?']]),
  '¿Cita completa?': enlace([['Preparar filas'], ['Telegram: pedir datos que faltan']]),
  'Preparar filas': enlace([['Excel citas: convertir']]),
  'Excel citas: convertir': enlace([['Excel citas: guardar']]),
  'Excel citas: guardar': enlace([['Correo: enviar confirmación']]),
  'Correo: enviar confirmación': enlace([['Telegram: confirmar cita']]),
};

const flujo = [{ id: 'OrientatePF2026A', name: 'orientate.pe - Chatbot con citas (PF)', active: false, nodes, connections, settings: { executionOrder: 'v1' }, staticData: null, pinData: {} }];
const salida = path.join(__dirname, 'orientate_pe_pf.json');
fs.writeFileSync(salida, JSON.stringify(flujo, null, 2));
// Comprueba que el codigo de los nodos compila.
for (const [nombre, codigo] of [['Decidir ruta', codigoRuta], ['Validar y armar la cita', codigoValidar]]) {
  new Function('$', '$input', '$getWorkflowStaticData', codigo);
  console.log('compila:', nombre, `(${codigo.length} caracteres)`);
}
console.log('generado:', salida);
