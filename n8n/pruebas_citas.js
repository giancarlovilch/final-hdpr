// Pruebas de la logica de citas. Ejecutar: node pruebas_citas.js (termina con codigo 1 si alguna falla).
const L = require('./citas_logica.js');
let fallas = 0;
const ok = (cond, nombre) => { if (!cond) { fallas++; console.log('FALLA:', nombre); } else console.log('ok   ', nombre); };

// Lunes 7 de diciembre de 2026, 10:30 a. m. en Lima (15:30 UTC).
const ahora = L.ahoraLima(Date.UTC(2026, 11, 7, 15, 30));
ok(ahora.fecha === '2026-12-07' && ahora.hora === 10 && ahora.dia === 1, 'hora de Lima = UTC-5');

ok(L.decidirRuta('quiero agendar una cita', null) === 'cita', 'agendar inicia la reserva');
ok(L.decidirRuta('¿Cuánto cuesta la cita?', null) === 'faq', 'precio de la cita va a la FAQ');
ok(L.decidirRuta('Sí', null) === 'cita', '"sí" tras el mensaje de cierre inicia la reserva');
ok(L.decidirRuta('¿Con qué universidades trabajan?', null) === 'faq', 'socios siguen en la FAQ');
ok(L.decidirRuta('Soy Gian, mysoloboticas@gmail.com, test vocacional el martes a las 10 am', null) === 'cita', 'correo u hora concreta inician la reserva');
ok(L.decidirRuta('¿A qué hora atienden los sábados?', null) === 'faq', 'pregunta de horario sigue en la FAQ');
ok(L.decidirRuta('mañana a las 10', { ts: 1 }) === 'cita', 'con reserva pendiente continua');
ok(L.decidirRuta('cancelar', { ts: 1 }) === 'cancelar', 'cancelar con reserva pendiente');
ok(L.pendienteVigente({ ts: 1 }, 31 * 60000) === null && L.pendienteVigente({ ts: 1 }, 10 * 60000), 'la reserva pendiente vence a los 30 min');

const ia = '```json\n{"nombre":"Ana Torres","correo":"Ana.T@Gmail.com","servicio":"test_vocacional","fecha":"2026-12-08","hora":"16:00"}\n```';
const ext = L.leerExtraccion(ia, '', ahora.fecha);
ok(ext.origen === 'ia' && ext.nombre === 'Ana Torres', 'lee el JSON de Gemini aunque venga entre ```');
const resp = L.leerExtraccion('', 'test vocacional el 9/12 a las 3pm, ana@x.com', ahora.fecha);
ok(resp.origen === 'respaldo' && resp.fecha === '2026-12-09' && resp.hora === '15:00' && resp.correo === 'ana@x.com' && resp.servicio === 'test_vocacional', 'respaldo sin IA');

const comb = L.combinar({ nombre: 'Ana Torres', correo: null }, { nombre: null, correo: 'ANA@X.COM', hora: '9:00' });
ok(comb.nombre === 'Ana Torres' && comb.correo === 'ana@x.com' && comb.hora === '09:00', 'combina sin borrar datos previos');

const citas = [{ Codigo: 'OP-20261208-001', Fecha: '2026-12-08', Hora: '16:00', Estado: 'Confirmada' }];
const completo = { nombre: 'Ana Torres', correo: 'ana@x.com', servicio: 'test_vocacional', fecha: '2026-12-08', hora: '15:00' };
const v1 = L.validar(completo, citas, ahora);
ok(v1.completa, 'datos completos y turno libre');
const v2 = L.validar(Object.assign({}, completo, { hora: '16:00' }), citas, ahora);
ok(!v2.completa && /ocupado/.test(v2.mensaje) && /3:00 p\. m\./.test(v2.mensaje), 'turno ocupado sugiere libres');
const v3 = L.validar(Object.assign({}, completo, { fecha: '2026-12-13' }), citas, ahora);
ok(!v3.completa && /domingos/.test(v3.mensaje), 'domingo cerrado');
const v4 = L.validar(Object.assign({}, completo, { fecha: '2026-12-12', hora: '15:00' }), citas, ahora);
ok(!v4.completa && /9:00 a\. m\. a 12:00 p\. m\./.test(v4.mensaje), 'sabado solo hasta 12');
const v5 = L.validar(Object.assign({}, completo, { fecha: '2026-12-07', hora: '10:00' }), citas, ahora);
ok(!v5.completa && /pasó/.test(v5.mensaje), 'turno de hoy que ya paso');
const v6 = L.validar({ nombre: null, correo: 'malo', servicio: null, fecha: null, hora: null }, citas, ahora);
ok(!v6.completa && /no parece válido/.test(v6.mensaje) && /nombre completo/.test(v6.mensaje), 'pide todo lo que falta');
const v7 = L.validar(Object.assign({}, completo, { fecha: '2026-12-01' }), citas, ahora);
ok(!v7.completa && /ya pasó/.test(v7.mensaje), 'fecha pasada');

const cita = L.crearCita(v1.datos, citas, ahora);
ok(cita.Codigo === 'OP-20261208-002' && cita.Precio === 60 && cita.Estado === 'Confirmada', 'crea la cita con codigo y precio');
ok(/martes 8 de diciembre/.test(L.mensajeConfirmacion(cita)) && /OP-20261208-002/.test(L.correoHtml(cita)), 'mensajes de confirmacion');

console.log(fallas ? `\n${fallas} prueba(s) fallaron` : '\nTodas las pruebas pasaron');
process.exit(fallas ? 1 : 0);
