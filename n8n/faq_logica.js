// Logica de preguntas frecuentes y socios (viene de la TA4; en el PF se usa dentro del nodo "Decidir ruta").
// Todos los datos de orientate.pe son ficticios (caso de estudio academico).
const FAQ = [
  { tema: 'saludo', claves: ['hola', 'buenas', 'buenos dias', 'buenas tardes', 'buenas noches', 'start', 'menu', 'ayuda'],
    respuesta: 'Soy el asistente de orientate.pe, un centro de orientación vocacional y admisión (empresa ficticia, caso académico). Puedo informarte sobre servicios, precios, horarios, sede, test vocacional, requisitos de postulación, citas y el estado en SUNAT de entidades de nuestra lista.' },
  { tema: 'servicios', claves: ['servicio', 'servicios', 'que ofrecen', 'que hacen', 'asesoria', 'asesorias', 'taller', 'talleres'],
    respuesta: 'Ofrecemos test vocacional, asesoría individual de postulación y talleres de preparación para entrevistas de admisión.' },
  { tema: 'precios', claves: ['precio', 'precios', 'costo', 'costos', 'cuesta', 'cuestan', 'cuanto', 'tarifa', 'tarifas', 'pagar', 'pago'],
    respuesta: 'Precios de orientate.pe: test vocacional S/ 60; asesoría individual S/ 90 por sesión; taller de entrevista S/ 120. Aceptamos efectivo, tarjeta y transferencia.' },
  { tema: 'horarios', claves: ['horario', 'horarios', 'hora', 'horas', 'atienden', 'abren', 'cierran', 'sabado', 'domingo'],
    respuesta: 'Atendemos de lunes a viernes de 9:00 a. m. a 7:00 p. m. y los sábados de 9:00 a. m. a 1:00 p. m. Los domingos no atendemos.' },
  { tema: 'sede', claves: ['sede', 'sedes', 'ubicacion', 'ubicados', 'ubicado', 'direccion', 'donde', 'local', 'llegar'],
    respuesta: 'Nuestra única sede está en Av. Ejemplo 123, Lima (dirección ficticia). También damos asesorías virtuales.' },
  { tema: 'test_vocacional', claves: ['test', 'vocacional', 'vocacion', 'que carrera', 'que estudiar', 'no se que'],
    respuesta: 'El test vocacional dura unos 45 minutos e incluye una devolución de resultados con un asesor. Te ayuda a comparar carreras según tus intereses y habilidades.' },
  { tema: 'requisitos', claves: ['requisito', 'requisitos', 'documento', 'documentos', 'postular', 'postulacion', 'matricula'],
    respuesta: 'En general, las universidades suelen pedir DNI y constancia o certificado de estudios secundarios. Cada universidad define sus requisitos, así que confírmalos en su web oficial; un asesor puede ayudarte a revisarlos.' },
  { tema: 'universidades', claves: ['universidad', 'universidades', 'examen', 'admision', 'vacantes', 'pension', 'pensiones', 'beca', 'becas'],
    respuesta: 'No tenemos fechas de examen, vacantes ni pensiones oficiales de cada universidad; consúltalas en su web oficial. Un asesor de orientate.pe puede ayudarte a comparar opciones y a buscar becas.' },
  { tema: 'citas', claves: ['cita', 'citas', 'agendar', 'reservar', 'separar', 'contacto', 'telefono', 'whatsapp', 'asesor'],
    respuesta: 'Puedes agendar aquí mismo por Telegram: escribe «quiero agendar una cita» y te pediré tu nombre, correo, servicio, fecha y hora. La confirmación te llega por correo.' },
];

// Nombres cortos o comerciales; las entidades y sus datos se leen del Excel en cada mensaje.
const ALIAS = {
  '20100047218': ['bcp', 'banco de credito'], '20100053455': ['interbank'], '20100130204': ['bbva'],
  '20100043140': ['scotiabank'], '20155945860': ['pucp', 'la catolica'], '20107798049': ['ulima'],
  '20100113610': ['backus'], '20100190797': ['gloria'], '20100017491': ['integratel', 'telefonica'],
  '20467534026': ['claro', 'america movil'], '20106897914': ['entel'], '20341841357': ['latam'],
  '20100128056': ['saga falabella', 'saga', 'falabella'], '20100070970': ['spsa'], '20337564373': ['ripley'],
  '20389230724': ['sodimac'], '20508565934': ['tottus'], '20462509236': ['utp'],
};

const normalizar = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim();

function buscarFaq(mensaje) {
  const texto = ` ${normalizar(mensaje)} `;
  let mejor = null;
  let mejorPuntaje = 0;
  for (const item of FAQ) {
    const puntaje = item.claves.filter((clave) => texto.includes(` ${clave} `)).length;
    if (puntaje > mejorPuntaje) {
      mejor = item;
      mejorPuntaje = puntaje;
    }
  }
  // Un precio de una universidad no es un precio de orientate.pe: se deriva a su web oficial.
  if (mejor && mejor.tema === 'precios') {
    const universidades = FAQ.find((item) => item.tema === 'universidades');
    if (universidades.claves.some((clave) => texto.includes(` ${clave} `))) return universidades;
  }
  return mejor;
}

const PREGUNTA_ESTADO = ['activa', 'activo', 'habida', 'habido', 'ruc', 'sunat', 'estado', 'condicion', 'baja', 'formal', 'valida', 'vigente', 'conoces', 'registrada', 'registrado', 'existe', 'socio', 'socia', 'aliado', 'aliada', 'convenio', 'trabajan', 'trabajas'];
const PIDE_LISTA = ['activa', 'activas', 'activo', 'activos', 'habida', 'habidas', 'registrada', 'registradas', 'lista', 'listado'];
const MENCIONA_EMPRESAS = ['empresa', 'empresas', 'entidad', 'entidades'];
const MENCIONA_UNIVERSIDADES = ['universidad', 'universidades'];
const PIDE_SOCIOS = ['trabajan', 'trabajas', 'socio', 'socios', 'socia', 'socias', 'aliado', 'aliados', 'aliada', 'aliadas', 'convenio', 'convenios', 'alianza', 'alianzas'];
const AVISO_CASO = 'orientate.pe es un caso académico; estas alianzas son un supuesto del caso.';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const incluye = (texto, clave) => texto.includes(` ${clave} `);
// "esta la UTP?" pregunta si es socia; una duda de admision o de ubicacion sigue yendo a la tabla FAQ.
const PREGUNTA_PRESENCIA = ['esta', 'estan', 'tienen', 'tiene', 'hay', 'figura'];
const PIDE_DATO_SUNAT = ['activa', 'activo', 'habida', 'habido', 'baja', 'vigente', 'estado', 'ruc', 'sunat', 'condicion', 'formal', 'valida'];
const OTRO_TEMA = ['examen', 'examenes', 'vacantes', 'pension', 'pensiones', 'beca', 'becas', 'costo', 'costos', 'cuesta', 'cuestan', 'precio', 'precios', 'admision', 'fecha', 'fechas', 'donde', 'horario', 'requisitos'];
const sinConectores = (texto) => texto.replace(/ (de|del|la|el|los|las)(?= )/g, '');
const SUFIJOS = / (sociedad anonima abierta|sociedad anonima cerrada|sociedad anonima|s a a|s a c|s a|saa|sac|sa|s r l|srl|e i r l|eirl)( .*)?$/;

const femenino0 = (tipo) => (tipo[0] === 'socio' ? 'activos' : 'activas');

function fechaTexto(valor) {
  const m = String(valor || '').match(/(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${Number(m[3])} de ${MESES.at(Number(m[2]) - 1)} de ${m[1]}` : 'la última revisión';
}

// Cada fila del Excel con consulta OK es una entidad; una fila nueva se reconoce sin tocar este codigo.
function cargarEntidades(filas) {
  return filas.map((f) => ({
    ruc: String(f.RUC || '').trim(), razonSocial: String(f.RazonSocial || '').trim(), estado: String(f.EstadoContribuyente || '').trim(),
    condicion: String(f.CondicionDomicilio || '').trim(), fecha: f.FechaConsulta, consulta: f.EstadoConsulta,
  })).filter((e) => /^\d{11}$/.test(e.ruc) && e.razonSocial && e.consulta === 'OK').map((e) => {
    const nombre = normalizar(e.razonSocial).replace(SUFIJOS, '').trim();
    return Object.assign(e, { claves: (ALIAS[e.ruc] || []).concat(nombre.length >= 4 ? [nombre] : []) });
  });
}

// Respuesta sobre una entidad o sobre la lista; null si el mensaje no trata de eso. No afirma ningun convenio.
function consultarEntidades(mensaje, entidades) {
  const texto = ` ${normalizar(mensaje)} `;
  const ruc = (texto.match(/\b\d{11}\b/) || [])[0];
  const preguntaEstado = PREGUNTA_ESTADO.some((clave) => incluye(texto, clave));
  const preguntaPresencia = PREGUNTA_PRESENCIA.some((clave) => incluye(texto, clave)) && !PIDE_DATO_SUNAT.some((clave) => incluye(texto, clave)) && !OTRO_TEMA.some((clave) => incluye(texto, clave));
  const textoNombre = sinConectores(texto);
  const entidad = entidades.find((e) => e.ruc === ruc) || (preguntaEstado || preguntaPresencia ? entidades.find((e) => e.claves.some((clave) => incluye(textoNombre, sinConectores(` ${clave} `).trim()))) : null);
  const preguntaSocio = PIDE_SOCIOS.some((clave) => incluye(texto, clave));
  if (entidad && (preguntaSocio || preguntaPresencia)) return `Sí, ${entidad.razonSocial} (RUC ${entidad.ruc}) está en nuestra lista de socios y figura en SUNAT como ${entidad.estado} y ${entidad.condicion}, según la consulta del ${fechaTexto(entidad.fecha)}. ${AVISO_CASO}`;
  if (entidad) return `Según la consulta a SUNAT del ${fechaTexto(entidad.fecha)}, ${entidad.razonSocial} (RUC ${entidad.ruc}) figura como ${entidad.estado} y ${entidad.condicion}. Para el dato actual, revisa Consulta RUC en el portal de SUNAT.`;
  if (ruc) return `El RUC ${ruc} no está en la lista que revisamos. Puedes consultarlo en Consulta RUC, en el portal de SUNAT.`;

  const hablaUniversidades = MENCIONA_UNIVERSIDADES.some((c) => incluye(texto, c));
  const hablaEmpresas = MENCIONA_EMPRESAS.some((c) => incluye(texto, c));
  const pideEstado = PIDE_LISTA.some((c) => incluye(texto, c));
  const soloSocios = preguntaSocio && !hablaUniversidades && !hablaEmpresas;
  if (!((hablaUniversidades || hablaEmpresas) && (pideEstado || preguntaSocio)) && !soloSocios) return null;
  if (!entidades.length) return 'Por ahora no pude revisar la lista. Intenta de nuevo en unos minutos.';

  const activas = entidades.filter((e) => e.estado === 'ACTIVO');
  const esUniversidad = (e) => normalizar(e.razonSocial).includes('universidad');
  const grupo = hablaUniversidades ? activas.filter(esUniversidad) : (hablaEmpresas && preguntaSocio ? activas.filter((e) => !esUniversidad(e)) : activas);
  const tipo = hablaUniversidades ? ['universidad', 'universidades'] : (preguntaSocio && !hablaEmpresas ? ['socio', 'socios'] : ['empresa', 'empresas']);
  if (!grupo.length) return `Por ahora no hay ${tipo[1]} ${femenino0(tipo)} en nuestra lista.`;
  const nombres = grupo.slice(0, 5).map((e) => e.razonSocial).join('; ').replace(/\.$/, '');
  const femenino = tipo[0] !== 'socio';
  const cuantas = grupo.length === 1 ? `${femenino ? 'esta' : 'este'} ${tipo[0]}` : `${femenino ? 'estas' : 'estos'} ${Math.min(grupo.length, 5)} ${tipo[1]}`;
  const mas = grupo.length > 5 ? ` Y muchas más: son ${grupo.length} en total. Pregúntame por una en particular, por su nombre o RUC.` : '';
  if (preguntaSocio) return `Trabajamos con ${cuantas}: ${nombres}.${mas} ${AVISO_CASO}`;
  const fecha = fechaTexto(grupo.map((e) => String(e.fecha || '')).sort().pop());
  return `Según la última consulta a SUNAT (${fecha}), ${cuantas} ${grupo.length === 1 ? 'está activa' : 'están activas'}: ${nombres}.${mas}`;
}

// Inicio-n8n: este bloque se copia tal cual al nodo Code
if (typeof $input !== 'undefined') {
  const mensaje = $('Telegram: recibir mensaje').first().json.message || {};
  const entidades = cargarEntidades($input.all().map((item) => item.json));
  const respuestaEntidades = consultarEntidades(mensaje.text, entidades);
  const encontrada = respuestaEntidades ? null : buscarFaq(mensaje.text);
  return [{ json: {
    chatId: mensaje.chat ? mensaje.chat.id : null,
    pregunta: mensaje.text || '',
    usarIA: Boolean(encontrada),
    tema: respuestaEntidades ? 'consulta_ruc' : (encontrada ? encontrada.tema : 'no_entendido'),
    respuestaBase: encontrada ? encontrada.respuesta : '',
    respuestaDirecta: respuestaEntidades || 'Disculpa, no entendí tu consulta o no está relacionada con orientate.pe. Puedo ayudarte con servicios, precios, horarios, sede, test vocacional, requisitos de postulación, citas y el estado en SUNAT de entidades de nuestra lista.',
  }, pairedItem: { item: 0 } }];
}
// Fin-n8n

if (typeof module !== 'undefined') module.exports = { FAQ, ALIAS, buscarFaq, cargarEntidades, consultarEntidades, normalizar };
