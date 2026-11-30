// Logica de citas de orientate.pe (proyecto final, Grupo 6).
// Servicios, precios y horarios son ficticios (caso de estudio academico).
const SERVICIOS = {
  test_vocacional: { nombre: 'Test vocacional', precio: 60, minutos: 45 },
  asesoria_individual: { nombre: 'Asesoría individual de postulación', precio: 90, minutos: 60 },
  taller_entrevista: { nombre: 'Taller de entrevista de admisión', precio: 120, minutos: 60 },
};
// Turnos de una hora: lunes a viernes de 9:00 a 18:00 (ultimo turno), sabado de 9:00 a 12:00. Domingo cerrado.
const TURNOS = { 1: [9, 18], 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18], 6: [9, 12] };
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES_C = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MAX_DIAS = 60;
const VIGENCIA_MIN = 30;
const COLUMNAS = ['Codigo', 'FechaRegistro', 'Nombre', 'Correo', 'Servicio', 'Precio', 'Fecha', 'Hora', 'Estado', 'Canal'];

const norm = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9@.\s]/g, ' ').replace(/\s+/g, ' ').trim();
const dos = (n) => String(n).padStart(2, '0');

// Peru no usa horario de verano: la hora de Lima es UTC-5.
function ahoraLima(ms) {
  const d = new Date((ms === undefined ? Date.now() : ms) - 5 * 3600 * 1000);
  return { fecha: `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`, hora: d.getUTCHours(), minuto: d.getUTCMinutes(), dia: d.getUTCDay(), texto: `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())} ${dos(d.getUTCHours())}:${dos(d.getUTCMinutes())}` };
}
const diaSemana = (fecha) => new Date(`${fecha}T12:00:00Z`).getUTCDay();
const sumarDias = (fecha, n) => { const d = new Date(`${fecha}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const diasEntre = (a, b) => Math.round((new Date(`${b}T12:00:00Z`) - new Date(`${a}T12:00:00Z`)) / 86400000);
const fechaLarga = (fecha) => { const [y, m, d] = fecha.split('-').map(Number); return `${DIAS[diaSemana(fecha)]} ${d} de ${MESES_C[m - 1]}`; };
const horaTexto = (hora) => { const h = Number(hora.slice(0, 2)); return `${h > 12 ? h - 12 : h}:${hora.slice(3)} ${h < 12 ? 'a. m.' : 'p. m.'}`; };

// ¿El mensaje inicia, continua o cancela una reserva?
const PALABRAS_RESERVA = ['agendar', 'agenda', 'agendame', 'reservar', 'reserva', 'reservame', 'separar', 'separame', 'programar', 'cita', 'citas', 'turno', 'turnos'];
const PALABRAS_PRECIO = ['cuanto', 'cuesta', 'cuestan', 'precio', 'precios', 'costo', 'costos', 'tarifa'];
const PALABRAS_CANCELAR = ['cancelar', 'cancela', 'cancelo', 'salir', 'olvidalo', 'ya no'];
const AFIRMACIONES = ['si', 'si quiero', 'si por favor', 'claro', 'dale', 'ok', 'quiero agendar', 'si deseo', 'deseo agendar'];
function decidirRuta(texto, pendiente) {
  const t = ` ${norm(texto)} `;
  const tiene = (lista) => lista.some((p) => t.includes(` ${p} `));
  if (pendiente && tiene(PALABRAS_CANCELAR)) return 'cancelar';
  if (pendiente) return 'cita';
  if (AFIRMACIONES.includes(t.trim())) return 'cita';
  const reserva = tiene(PALABRAS_RESERVA);
  const verbo = tiene(['agendar', 'agendame', 'reservar', 'reservame', 'separar', 'separame', 'programar', 'quiero', 'deseo', 'necesito']);
  if (reserva && (verbo || !tiene(PALABRAS_PRECIO))) return 'cita';
  // Un correo o una hora concreta ("a las 10", "4 pm") solo tienen sentido para reservar.
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(texto || '')) return 'cita';
  if (/ a las \d{1,2}\b| \d{1,2}(:\d{2})? ?(am|pm|a m|p m) /.test(t)) return 'cita';
  return 'faq';
}

function pendienteVigente(p, ms) {
  if (!p || !p.ts) return null;
  return ((ms === undefined ? Date.now() : ms) - p.ts) / 60000 <= VIGENCIA_MIN ? p : null;
}

// Lee la respuesta de Gemini; si no llega (cuota, error) usa una extraccion basica por patrones.
function leerExtraccion(textoIA, mensaje, hoy) {
  const vacio = { nombre: null, correo: null, servicio: null, fecha: null, hora: null };
  const m = String(textoIA || '').match(/\{[\s\S]*\}/);
  if (m) {
    try { return Object.assign(vacio, JSON.parse(m[0]), { origen: 'ia' }); } catch (e) { /* sigue al respaldo */ }
  }
  const t = String(mensaje || '');
  const correo = (t.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [])[0] || null;
  const iso = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  const dm = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/);
  const fecha = iso ? iso[0] : (dm ? `${dm[3] || hoy.slice(0, 4)}-${dos(dm[2])}-${dos(dm[1])}` : (/\bmañana\b/i.test(t) ? sumarDias(hoy, 1) : null));
  const hm = [...t.matchAll(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.\s?m\.|p\.\s?m\.)?(?![\d/])/gi)].find((x) => x[2] || x[3]);
  let hora = null;
  if (hm) {
    let h = Number(hm[1]);
    if (hm[3] && /p/i.test(hm[3]) && h < 12) h += 12;
    hora = `${dos(h)}:${hm[2] || '00'}`;
  }
  const n = norm(t);
  const servicio = /test|vocacion/.test(n) ? 'test_vocacional' : (/entrevista|taller/.test(n) ? 'taller_entrevista' : (/asesoria|postulacion/.test(n) ? 'asesoria_individual' : null));
  return Object.assign(vacio, { correo, fecha, hora, servicio, origen: 'respaldo' });
}

function combinar(anterior, nuevo) {
  const r = Object.assign({ nombre: null, correo: null, servicio: null, fecha: null, hora: null }, anterior || {});
  for (const k of Object.keys(r)) {
    const v = nuevo && nuevo[k];
    if (v !== null && v !== undefined && String(v).trim() !== '' && String(v).toLowerCase() !== 'null') r[k] = String(v).trim();
  }
  if (r.correo) r.correo = r.correo.toLowerCase();
  if (r.hora && /^\d{1,2}:\d{2}$/.test(r.hora)) r.hora = dos(r.hora.split(':')[0]) + ':' + r.hora.split(':')[1];
  return r;
}

const ocupadas = (citas, fecha) => citas.filter((c) => c.Fecha === fecha && c.Estado !== 'Cancelada').map((c) => c.Hora);
function turnosLibres(citas, fecha, ahora) {
  const rango = TURNOS[diaSemana(fecha)];
  if (!rango) return [];
  const tomadas = ocupadas(citas, fecha);
  const libres = [];
  for (let h = rango[0]; h <= rango[1]; h++) {
    const hora = `${dos(h)}:00`;
    if (fecha === ahora.fecha && h <= ahora.hora) continue;
    if (!tomadas.includes(hora)) libres.push(hora);
  }
  return libres;
}
// Hasta 6 turnos libres, los mas cercanos a la hora pedida, en orden.
function listaHoras(libres, pedida) {
  const ref = pedida ? Number(pedida.slice(0, 2)) : 0;
  const cerca = (h) => Math.abs(Number(h.slice(0, 2)) - ref);
  const elegidos = pedida ? libres.slice().sort((a, b) => cerca(a) - cerca(b)).slice(0, 6).sort() : libres.slice(0, 6);
  return elegidos.map(horaTexto).join(', ');
}

// Revisa los datos combinados. Devuelve los datos limpios y, si falta algo, el mensaje que se le envia al postulante.
function validar(datos, citas, ahora) {
  const d = Object.assign({}, datos);
  const problemas = [];
  const faltan = [];
  let sugeridas = false;
  if (!d.nombre || d.nombre.length < 3) { d.nombre = null; faltan.push('tu nombre completo'); }
  if (d.correo && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(d.correo)) { problemas.push(`El correo "${d.correo}" no parece válido.`); d.correo = null; }
  if (!d.correo) faltan.push('tu correo electrónico');
  if (d.servicio && !SERVICIOS[d.servicio]) d.servicio = null;
  if (!d.servicio) faltan.push('el servicio (test vocacional, asesoría individual o taller de entrevista)');
  if (d.fecha && !/^\d{4}-\d{2}-\d{2}$/.test(d.fecha)) d.fecha = null;
  if (d.fecha) {
    const dif = diasEntre(ahora.fecha, d.fecha);
    if (dif < 0) { problemas.push('Esa fecha ya pasó.'); d.fecha = null; } else if (dif > MAX_DIAS) { problemas.push(`Solo agendamos con hasta ${MAX_DIAS} días de anticipación.`); d.fecha = null; } else if (!TURNOS[diaSemana(d.fecha)]) { problemas.push('Los domingos no atendemos.'); d.fecha = null; d.hora = null; } else if (!turnosLibres(citas, d.fecha, ahora).length) { problemas.push(`El ${fechaLarga(d.fecha)} ya no tiene turnos libres.`); d.fecha = null; d.hora = null; }
  }
  if (!d.fecha) faltan.push('la fecha');
  if (d.hora && !/^\d{2}:\d{2}$/.test(d.hora)) d.hora = null;
  if (d.fecha && d.hora) {
    const libres = turnosLibres(citas, d.fecha, ahora);
    if (!libres.includes(d.hora)) {
      const rango = TURNOS[diaSemana(d.fecha)];
      const h = Number(d.hora.slice(0, 2));
      const motivo = d.hora.slice(3) !== '00' ? 'Los turnos empiezan en punto.' : (h < rango[0] || h > rango[1] ? `Ese día atendemos turnos de ${horaTexto(dos(rango[0]) + ':00')} a ${horaTexto(dos(rango[1]) + ':00')}.` : (ocupadas(citas, d.fecha).includes(d.hora) ? `El turno de las ${horaTexto(d.hora)} ya está ocupado.` : 'Ese turno ya pasó.'));
      problemas.push(`${motivo} Turnos libres el ${fechaLarga(d.fecha)}: ${listaHoras(libres, d.hora)}`);
      d.hora = null;
      sugeridas = true;
    }
  }
  if (!d.hora) faltan.push(d.fecha && !sugeridas ? `la hora (libres: ${listaHoras(turnosLibres(citas, d.fecha, ahora))})` : 'la hora');
  if (!faltan.length) return { completa: true, datos: d };
  const mensaje = [
    ...problemas,
    faltan.length === 1 && sugeridas ? 'Elige uno de esos turnos y la agendo.' : `Para agendar tu cita me falta: ${faltan.join('; ')}.`,
    faltan.length > 1 ? 'Puedes enviarlo todo en un mensaje, por ejemplo: «Soy Ana Torres, ana@correo.com, test vocacional el lunes a las 10 am».' : '',
    'Escribe «cancelar» si ya no deseas agendar.',
  ].filter(Boolean).join('\n');
  return { completa: false, datos: d, mensaje };
}

const INTRO_RESERVA = 'Claro, agendemos tu cita en orientate.pe.\nServicios: test vocacional (S/ 60), asesoría individual de postulación (S/ 90) y taller de entrevista (S/ 120).\nTurnos de 1 hora: lunes a viernes de 9:00 a. m. a 6:00 p. m. y sábados de 9:00 a. m. a 12:00 p. m.\n\n';

function crearCita(datos, citas, ahora) {
  const s = SERVICIOS[datos.servicio];
  const numero = citas.filter((c) => c.Codigo).length + 1;
  return {
    Codigo: `OP-${datos.fecha.replace(/-/g, '')}-${String(numero).padStart(3, '0')}`,
    FechaRegistro: ahora.texto,
    Nombre: datos.nombre,
    Correo: datos.correo,
    Servicio: s.nombre,
    Precio: s.precio,
    Fecha: datos.fecha,
    Hora: datos.hora,
    Estado: 'Confirmada',
    Canal: 'Telegram',
  };
}

function mensajeConfirmacion(cita) {
  return `¡Listo, ${cita.Nombre.split(' ')[0]}! Tu cita quedó agendada.\n\nCódigo: ${cita.Codigo}\nServicio: ${cita.Servicio} (S/ ${cita.Precio})\nFecha: ${fechaLarga(cita.Fecha)}, ${horaTexto(cita.Hora)}\nSede: Av. Ejemplo 123, Lima (dirección ficticia)\n\nTe envié la confirmación a ${cita.Correo}. Caso académico: la cita y el precio son ficticios.`;
}

function correoHtml(cita) {
  return `<div style="font-family:Arial,sans-serif;max-width:520px;color:#222">
<h2 style="color:#B5122E;margin-bottom:4px">orientate.pe</h2>
<p>Hola ${cita.Nombre}:</p>
<p>Tu cita quedó confirmada. Estos son los datos:</p>
<table style="border-collapse:collapse">
<tr><td style="padding:4px 12px 4px 0"><b>Código</b></td><td>${cita.Codigo}</td></tr>
<tr><td style="padding:4px 12px 4px 0"><b>Servicio</b></td><td>${cita.Servicio}</td></tr>
<tr><td style="padding:4px 12px 4px 0"><b>Precio</b></td><td>S/ ${cita.Precio}</td></tr>
<tr><td style="padding:4px 12px 4px 0"><b>Fecha</b></td><td>${fechaLarga(cita.Fecha)}</td></tr>
<tr><td style="padding:4px 12px 4px 0"><b>Hora</b></td><td>${horaTexto(cita.Hora)}</td></tr>
<tr><td style="padding:4px 12px 4px 0"><b>Sede</b></td><td>Av. Ejemplo 123, Lima (dirección ficticia)</td></tr>
</table>
<p>Llega 10 minutos antes y trae tu DNI. Si no puedes asistir, escríbenos por Telegram.</p>
<p style="color:#777;font-size:12px">Correo automático de un proyecto académico (UTP, Grupo 6). orientate.pe es una empresa ficticia.</p>
</div>`;
}

if (typeof module !== 'undefined') module.exports = { SERVICIOS, TURNOS, COLUMNAS, INTRO_RESERVA, ahoraLima, decidirRuta, pendienteVigente, leerExtraccion, combinar, validar, turnosLibres, crearCita, mensajeConfirmacion, correoHtml, fechaLarga, horaTexto, sumarDias };
