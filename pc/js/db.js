/* Acceso a los datos de ÓPTIMA (versión con servidor).
   Todo lo que antes se guardaba en localStorage ahora se pide al servidor Flask (python app.py).
   Las funciones que hablan con el servidor devuelven promesas: se usan con "await".
   Al empezar cada página se llama a "await DB.iniciar()", que carga la sesión actual. */
const DB = (() => {
  let _cuenta = null, _solicitud = null;
  const api = {
    error: ''
  };

  // Llamada al servidor: devuelve siempre un objeto { ok, error, ... }
  async function pedir(metodo, url, cuerpo) {
    try {
      const r = await fetch(url, { method: metodo, credentials: 'same-origin',
        headers: cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}, body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined });
      const j = await r.json().catch(() => ({ ok: false, error: 'El servidor respondió algo inesperado' }));
      api.error = j.ok ? '' : (j.error || 'Ocurrió un error');
      return j;
    } catch (e) {
      api.error = 'No se pudo conectar con el servidor. ¿Está andando "python app.py"?';
      return { ok: false, error: api.error };
    }
  }
  const guardarSesion = j => { if (j.ok) { _cuenta = j.cuenta || null; _solicitud = j.solicitud || null; } return j; };

  /* ---------- validadores (mismas reglas que la app) ---------- */
  const Validar = {
    correo: t => /^[\w.+-]+@([\w-]+\.)+[a-zA-Z]{2,}$/.test(t.trim()),
    dni: t => t.length >= 7 && t.length <= 8,
    telefono: t => t.length === 10,
    password: t => t.length >= 6,
    soloDigitos: t => t.replace(/\D/g, '')
  };

  /* ---------- sesión y cuenta ---------- */
  async function iniciar() { guardarSesion(await pedir('GET', '/api/yo')); }
  const cuentaActual = () => _cuenta;
  const solicitudDe = () => _solicitud;             // solo la del dueño que tiene la sesión abierta
  const salonAprobado = () => !!_solicitud && _solicitud.estado === 'aprobada';
  async function iniciarSesion(correo, password) { return guardarSesion(await pedir('POST', '/api/login', { correo, password })); }
  async function cerrarSesion() { await pedir('POST', '/api/logout', {}); _cuenta = null; _solicitud = null; }
  // datos: { rol:'mozo'|'salon', nombre, apellido, dni, correo, password, telefono, foto, cv, salon:{...} }
  async function registrar(datos) { return guardarSesion(await pedir('POST', '/api/registro', datos)); }
  async function correoExiste(correo) { const j = await pedir('GET', '/api/correo-existe?correo=' + encodeURIComponent(correo.trim())); return !!j.existe; }
  async function actualizarCuenta(_id, cambios) { return guardarSesion(await pedir('PUT', '/api/yo', cambios)).ok; }
  async function actualizarSolicitud(_id, cambios) { return guardarSesion(await pedir('PUT', '/api/salon/mio', cambios)).ok; }
  async function cambiarPassword(_id, actual, nueva) { return (await pedir('POST', '/api/yo/password', { actual, nueva })).ok; }
  async function calificacionDe(id) { return (await pedir('GET', `/api/trabajadores/${id}/calificacion`)).calificacion || null; }

  /* ---------- helpers de eventos (fechas "AAAA-MM-DD", horas "HH:MM") ---------- */
  const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const min = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  const Fmt = {
    fechaDe: iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); },
    fechaCorta: iso => { const f = Fmt.fechaDe(iso); return `${DIAS[f.getDay()]} ${f.getDate()}/${f.getMonth() + 1}`; },
    fechaLarga: iso => `${Fmt.fechaCorta(iso)}/${iso.slice(0, 4)}`,
    dinero: n => '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'),
    horas: h => (h === Math.round(h) ? String(Math.round(h)) : h.toFixed(1).replace('.', ',')) + ' hs',
    hoyISO: () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
    mayusc: t => t.trim().split(/\s+/).filter(Boolean).map(p => p[0].toUpperCase() + p.slice(1).toLowerCase()).join(' ')
  };
  const Ev = {
    horas: e => { let m = min(e.fin) - min(e.inicio); if (m <= 0) m += 1440; return m / 60; },
    inicioDT: e => { const f = Fmt.fechaDe(e.fecha), [h, m] = e.inicio.split(':').map(Number); return new Date(f.getFullYear(), f.getMonth(), f.getDate(), h, m); },
    finDT: e => new Date(Ev.inicioDT(e).getTime() + Math.round(Ev.horas(e) * 60) * 60000),
    horario: e => `${e.inicio}hs - ${e.fin}hs`,
    cupoDe: (e, p) => e.puestos.filter(x => x.profesion.toLowerCase() === p.toLowerCase()).reduce((s, x) => s + x.cantidad, 0),
    confirmadosDe: (e, p) => (e.confirmados || []).filter(c => c.profesion.toLowerCase() === p.toLowerCase()).length,
    restantesDe: (e, p) => Math.max(0, Ev.cupoDe(e, p) - Ev.confirmadosDe(e, p)),
    abiertos: e => e.puestos.filter(p => Ev.restantesDe(e, p.profesion) > 0)
                            .map(p => ({ profesion: p.profesion, cantidad: Ev.restantesDe(e, p.profesion), pagoHora: p.pagoHora })),
    completo: e => Ev.abiertos(e).length === 0,
    costoTotal: e => e.puestos.reduce((s, p) => s + Math.round(p.cantidad * Ev.horas(e) * p.pagoHora), 0),
    etiqueta: p => `${p.profesion} x${p.cantidad} - ${Fmt.dinero(p.pagoHora)}/h`,
    pagoEstimado: (e, p) => Math.round(Ev.horas(e) * p.pagoHora),
    sePisan: (a, b) => Ev.inicioDT(a) < Ev.finDT(b) && Ev.inicioDT(b) < Ev.finDT(a)
  };

  /* ---------- salones y administración ---------- */
  async function solicitudes() { return (await pedir('GET', '/api/admin/solicitudes')).solicitudes || []; }
  async function resolverSolicitud(sid, estado) { return (await pedir('POST', '/api/admin/solicitudes/' + sid, { estado })).ok; }
  async function salonesActivos() { return (await pedir('GET', '/api/salones')).salones || []; }

  /* ---------- eventos ---------- */
  async function eventosActivos() { return (await pedir('GET', '/api/eventos')).eventos || []; }
  async function eventoPorId(id) { return (await pedir('GET', '/api/eventos/' + encodeURIComponent(id || 0))).evento || null; }
  async function eventoActivoDe() { return (await pedir('GET', '/api/evento/mio')).evento || null; }
  async function publicarEvento(_cuentaId, datos) { return (await pedir('POST', '/api/eventos', datos)).evento || null; }
  async function editarEvento(eid, datos) { return (await pedir('PUT', '/api/eventos/' + eid, datos)).evento || null; }
  async function eliminarEvento(eid) { return (await pedir('DELETE', '/api/eventos/' + eid)).ok; }
  // resenias: una por cada confirmado, en el mismo orden: { estrellas (0 = sin calificar), comentario }
  async function finalizarEvento(eid, resenias) { return (await pedir('POST', `/api/eventos/${eid}/finalizar`, { resenias })).ok; }

  /* ---------- avisos, trabajos e historial ---------- */
  async function avisosDe() { return (await pedir('GET', '/api/avisos')).avisos || []; }
  async function quitarAviso(aid) { return (await pedir('DELETE', '/api/avisos/' + aid)).ok; }
  async function trabajosDe() { return (await pedir('GET', '/api/trabajos')).trabajos || []; }
  async function historialDe() { return (await pedir('GET', '/api/historial')).historial || []; }

  /* ---------- postulaciones ---------- */
  async function postulacionesDe() { return (await pedir('GET', '/api/postulaciones')).postulaciones || []; }
  async function postulacionesDeEvento(eid) { return (await pedir('GET', `/api/eventos/${eid}/postulaciones`)).postulaciones || []; }
  async function motivoBloqueo(_mozoId, evento) { return (await pedir('GET', '/api/postulaciones/bloqueo/' + evento.id)).motivo || null; }
  async function postular(_mozoId, eventoId, puesto) { return pedir('POST', '/api/postulaciones', { eventoId, puesto }); }
  async function quitarPostulacion(pid) { return (await pedir('DELETE', '/api/postulaciones/' + pid)).ok; }
  async function rechazarPostulacion(pid) { return (await pedir('POST', `/api/postulaciones/${pid}/rechazar`, {})).ok; }
  async function confirmarPostulacion(pid) { return pedir('POST', `/api/postulaciones/${pid}/confirmar`, {}); }

  return { api, iniciar, Validar, Fmt, Ev, cuentaActual, solicitudDe, salonAprobado, iniciarSesion, cerrarSesion, registrar, correoExiste,
           actualizarCuenta, actualizarSolicitud, cambiarPassword, calificacionDe, solicitudes, resolverSolicitud, salonesActivos,
           eventosActivos, eventoPorId, eventoActivoDe, publicarEvento, editarEvento, eliminarEvento, finalizarEvento,
           avisosDe, quitarAviso, trabajosDe, historialDe, postulacionesDe, postulacionesDeEvento, motivoBloqueo, postular,
           quitarPostulacion, rechazarPostulacion, confirmarPostulacion };
})();
