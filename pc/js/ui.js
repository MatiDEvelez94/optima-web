/* Piezas compartidas: barra superior según el rol, avisos, tarjetas, fotos */
const UI = (() => {
  const PUESTOS = ['Mozo', 'Bachero', 'Cocinero', 'Limpieza', 'Animación', 'Bartender', 'Decorador', 'Otro'];

  function enlacesPorRol(rol) {
    if (rol === 'mozo') return [['index.html', 'Inicio'], ['historial.html', 'Historial'], ['perfil.html', 'Perfil']];
    if (rol === 'salon') return [['index.html', 'Inicio'], ['explorar.html', 'Explorar'], ['historial.html', 'Historial'], ['perfil.html', 'Perfil']];
    if (rol === 'admin') return [['index.html', 'Solicitudes'], ['salones.html', 'Salones'], ['perfil.html', 'Perfil']];
    return [['index.html', 'Inicio'], ['login.html', 'Iniciar sesión']];
  }

  function navbar(paginaActual) {
    const cuenta = DB.cuentaActual();
    const rol = cuenta ? cuenta.rol : 'invitado';
    const links = enlacesPorRol(rol).map(([href, txt]) =>
      `<a href="${href}" class="${href === paginaActual ? 'activo' : ''}">${txt}</a>`).join('');
    const salir = cuenta ? `<a href="#" class="salir" id="btn-salir">Cerrar sesión</a>` : '';
    const PRINCIPALES = ['index.html', 'historial.html', 'perfil.html', 'explorar.html', 'salones.html', 'solicitud-enviada.html'];
    document.body.insertAdjacentHTML('afterbegin',
      `<header class="navbar"><div class="contenedor"><a class="marca" href="index.html">ÓPTIMA</a><nav>${links}${salir}</nav></div></header>`);
    if (!PRINCIPALES.includes(paginaActual)) {
      const m = document.querySelector('main');
      if (m) m.insertAdjacentHTML('afterbegin', '<div class="contenedor"><a href="#" class="volver-flecha">‹ Volver</a></div>');
      document.querySelector('.volver-flecha').addEventListener('click', e => {
        e.preventDefault(); if (history.length > 1) history.back(); else location.href = 'index.html'; });
    }
    const b = document.getElementById('btn-salir');
    if (b) b.addEventListener('click', e => { e.preventDefault(); DB.cerrarSesion().then(() => { location.href = 'index.html'; }); });
  }

  function pie() {
    try { const m = sessionStorage.getItem('optima_aviso'); if (m) { sessionStorage.removeItem('optima_aviso'); setTimeout(() => aviso(m), 200); } } catch (e) {}
    document.body.insertAdjacentHTML('beforeend', '<footer>ÓPTIMA · Organiza, Crea, Confía</footer>');
  }

  function aviso(texto) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = texto; t.classList.add('ver');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('ver'), 2800);
  }

  function mostrarErrores(contenedor, errores) {
    contenedor.classList.toggle('oculto', errores.length === 0);
    contenedor.innerHTML = errores.length
      ? '<button type="button" class="cerrar" title="Cerrar" aria-label="Cerrar">✕</button><b>Revisa estos datos:</b><ul>' +
        errores.map(e => `<li>${e}</li>`).join('') + '</ul>' : '';
    const x = contenedor.querySelector('.cerrar');
    if (x) x.onclick = () => { contenedor.classList.add('oculto'); contenedor.innerHTML = ''; };
    if (errores.length) contenedor.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const fotoDe = e => (e.fotos && e.fotos[0]) || 'assets/images/salon.jpg';

  // Tarjeta de evento (ejemplos y reales). Al tocarla abre el detalle.
  function tarjetaEvento(e) {
    const abiertos = DB.Ev.abiertos(e);
    return `<a class="evento" href="evento.html?id=${e.id}">
      <img src="${fotoDe(e)}" alt="">
      <div class="info">
        <div class="salon">${esc(e.salon)}</div>
        <div>${DB.Fmt.fechaCorta(e.fecha)}</div>
        <div>${e.invitados ? e.invitados + ' personas' : '&nbsp;'}</div>
        <div class="horario">${DB.Ev.horario(e)}</div>
        <div class="busca">Se busca:</div>
        <ul>${abiertos.map(p => `<li>• ${esc(DB.Ev.etiqueta(p))}</li>`).join('')}</ul>
      </div></a>`;
  }

  // Abre un archivo guardado como dataURL (ej: el CV en PDF) en otra pestaña
  function abrirArchivo(dataUrl) {
    if (!dataUrl.startsWith('data:')) { window.open(dataUrl, '_blank'); return; }   // viene del servidor como una dirección
    const [cab, b64] = dataUrl.split(','); const tipo = cab.match(/:(.*?);/)[1];
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    window.open(URL.createObjectURL(new Blob([bytes], { type: tipo })), '_blank');
  }

  // Solo entra quien tiene alguno de los roles; si no, va al inicio / login
  function requerir(...roles) {
    const c = DB.cuentaActual();
    if (!c || !roles.includes(c.rol)) { location.href = c ? 'index.html' : 'login.html'; return null; }
    return c;
  }

  // Carrusel simple: foto grande + miniaturas
  function carrusel(contenedor, fotos) {
    if (!fotos || !fotos.length) fotos = ['assets/images/salon.jpg'];
    let i = 0;
    function dibujar() {
      contenedor.innerHTML = `<div class="car-grande"><img src="${fotos[i]}" alt="">` +
        (fotos.length > 1 ? `<button class="car-flecha izq" data-d="-1">‹</button><button class="car-flecha der" data-d="1">›</button>
         <span class="car-cuenta">${i + 1} / ${fotos.length}</span>` : '') + `</div>` +
        (fotos.length > 1 ? `<div class="car-mini">${fotos.map((f, k) => `<img src="${f}" class="${k === i ? 'on' : ''}" data-k="${k}" alt="">`).join('')}</div>` : '');
      contenedor.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { i = (i + +b.dataset.d + fotos.length) % fotos.length; dibujar(); });
      contenedor.querySelectorAll('[data-k]').forEach(m => m.onclick = () => { i = +m.dataset.k; dibujar(); });
    }
    dibujar();
  }

  // Foto de perfil o, si no hay, círculo con las iniciales
  function avatar(c, tam = 56) {
    if (c.foto) return `<img class="avatar" style="width:${tam}px;height:${tam}px" src="${c.foto}" alt="">`;
    let h = 0; for (const ch of c.nombre + c.apellido) h = (h * 31 + ch.charCodeAt(0)) % 360;
    return `<div class="avatar" style="width:${tam}px;height:${tam}px;font-size:${Math.round(tam * .38)}px;background:hsl(${h},35%,38%)">${esc((c.nombre[0] || '') + (c.apellido[0] || ''))}</div>`;
  }
  const estrellas = cal => cal ? `★ ${String(cal.prom).replace('.', ',')} (${cal.cant} calificaci${cal.cant === 1 ? 'ón' : 'ones'})` : 'Sin calificaciones';

  // Selector de foto de perfil (círculo con cámara) para los formularios de registro
  function selectorFoto(contenedor, alCambiar) {
    let actual = null;
    const cam = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
    function dibujar() {
      contenedor.innerHTML = `<div class="avatar-wrap"><div class="avatar vacio-foto" style="width:96px;height:96px">${actual ? `<img src="${actual}" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover">` :
        '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>'}</div>
        <label class="cam" title="Agregar foto de perfil">${cam}<input type="file" accept="image/*" hidden></label></div>
        <small style="color:var(--hint)">${actual ? 'Tocá la cámara para cambiarla' : 'Foto de perfil (opcional)'}</small>`;
      contenedor.querySelector('input').onchange = async e => { const f = e.target.files[0]; if (!f) return;
        try { actual = await leerFoto(f, 400); alCambiar(actual); dibujar(); } catch (x) { aviso('No se pudo cargar la foto'); } };
    }
    dibujar();
  }

  // Ventana de aviso con un botón (ej: "Entendido")
  function modal(titulo, texto, boton, alCerrar) {
    const f = document.createElement('div'); f.className = 'modal-fondo';
    f.innerHTML = `<div class="modal"><h3>${titulo}</h3><p>${texto}</p><button class="boton">${boton}</button></div>`;
    f.querySelector('button').onclick = () => { f.remove(); if (alCerrar) alCerrar(); };
    document.body.appendChild(f);
  }

  // WhatsApp: abre el chat con el mensaje armado
  function whatsapp(telefono, mensaje) {
    const d = (telefono || '').replace(/\D/g, '');
    const n = d.length === 10 ? '549' + d : (d.length === 13 && d.startsWith('549') ? d : null);
    if (!n) return aviso('No hay un teléfono válido para contactar a esta persona');
    window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(mensaje), '_blank');
  }

  // Achica la foto para que entren varias en el almacenamiento del navegador
  function leerFoto(archivo, maxLado = 900) {
    return new Promise((ok, mal) => {
      const r = new FileReader();
      r.onerror = mal;
      r.onload = () => {
        const img = new Image();
        img.onerror = mal;
        img.onload = () => {
          const k = Math.min(1, maxLado / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          ok(c.toDataURL('image/jpeg', 0.8));
        };
        img.src = r.result;
      };
      r.readAsDataURL(archivo);
    });
  }

  // Recorte 4:3: arrastra para mover y usa el control para acercar. Devuelve la foto recortada (o null si cancela)
  function recortar(src) {
    return new Promise(res => {
      const W = 480, H = 360, img = new Image();
      img.onload = () => {
        const base = Math.max(W / img.width, H / img.height); let z = 1, ox = 0, oy = 0;
        const f = document.createElement('div'); f.className = 'modal-fondo';
        f.innerHTML = `<div class="modal" style="max-width:540px"><h3>Recortar foto</h3><p style="margin-bottom:10px">Arrastra la foto para moverla y usa el control para acercar.</p>
          <canvas width="${W}" height="${H}" style="width:100%;max-width:${W}px;border-radius:10px;cursor:grab;touch-action:none"></canvas>
          <input type="range" min="1" max="3" step="0.01" value="1" style="width:100%;margin:14px 0">
          <div class="acciones-fila" style="justify-content:center"><button class="boton vacio" data-x>Cancelar</button><button class="boton" data-ok>Usar foto</button></div></div>`;
        document.body.appendChild(f);
        const cv = f.querySelector('canvas'), ctx = cv.getContext('2d'), rg = f.querySelector('input');
        const limitar = () => { const w = img.width * base * z, h = img.height * base * z; ox = Math.min(0, Math.max(W - w, ox)); oy = Math.min(0, Math.max(H - h, oy)); };
        ox = (W - img.width * base) / 2; oy = (H - img.height * base) / 2;
        const dibujar = () => { limitar(); ctx.clearRect(0, 0, W, H); ctx.drawImage(img, ox, oy, img.width * base * z, img.height * base * z); };
        dibujar();
        rg.oninput = () => { const k = +rg.value / z, cx = W / 2, cy = H / 2; ox = cx - (cx - ox) * k; oy = cy - (cy - oy) * k; z = +rg.value; dibujar(); };
        let drag = null;
        cv.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, ox, oy }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; };
        cv.onpointermove = e => { if (!drag) return; const k = W / cv.getBoundingClientRect().width; ox = drag.ox + (e.clientX - drag.x) * k; oy = drag.oy + (e.clientY - drag.y) * k; dibujar(); };
        cv.onpointerup = () => { drag = null; cv.style.cursor = 'grab'; };
        f.querySelector('[data-x]').onclick = () => { f.remove(); res(null); };
        f.querySelector('[data-ok]').onclick = () => {
          const o = document.createElement('canvas'); o.width = 960; o.height = 720; const k = 960 / W;
          o.getContext('2d').drawImage(img, ox * k, oy * k, img.width * base * z * k, img.height * base * z * k);
          f.remove(); res(o.toDataURL('image/jpeg', 0.78));
        };
      };
      img.src = src;
    });
  }

  // Al agregar una foto se deja en 4:3 mostrando la foto ENTERA (sin cortar), sin preguntar. El recorte a mano se abre con el botón ✂ de cada foto
  function centrar43(src) {
    return new Promise((ok, mal) => { const img = new Image(); img.onerror = mal;
      img.onload = () => { const c = document.createElement('canvas'); c.width = 960; c.height = 720; const x = c.getContext('2d');
        const cubrir = Math.max(960 / img.width, 720 / img.height), entera = Math.min(960 / img.width, 720 / img.height);
        try { x.filter = 'blur(24px)'; } catch (e) {}
        x.drawImage(img, (960 - img.width * cubrir) / 2, (720 - img.height * cubrir) / 2, img.width * cubrir, img.height * cubrir);
        x.filter = 'none'; x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 0, 960, 720);
        x.drawImage(img, (960 - img.width * entera) / 2, (720 - img.height * entera) / 2, img.width * entera, img.height * entera);
        ok(c.toDataURL('image/jpeg', 0.78)); };
      img.src = src; });
  }

  // Grilla de fotos: agregar (máx 10) con recorte 4:3, recortar de nuevo, quitar, marcar portada (la primera)
  function grillaFotos(contenedor, lista, max = 10) {
    function dibujar() {
      contenedor.innerHTML = lista.map((src, i) => `
        <div class="foto"><img src="${src}" alt="">
          <button type="button" class="portada ${i === 0 ? 'on' : ''}" data-p="${i}" title="Poner de portada">★</button>
          <button type="button" class="recortar" data-c="${i}" title="Recortar esta foto">✂</button>
          <button type="button" class="quitar" data-q="${i}" title="Quitar">✕</button></div>`).join('') +
        (lista.length < max ? `<label class="agregar-foto"><b>+</b><span>Agregar fotos</span>
          <input type="file" accept="image/*" multiple hidden></label>` : '');
      const inp = contenedor.querySelector('input');
      if (inp) inp.addEventListener('change', async () => {
        for (const file of [...inp.files]) { if (lista.length >= max) break;
          try { lista.push(await centrar43(await leerFoto(file, 1600))); } catch (e) {} }
        dibujar();
      });
      contenedor.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { lista.splice(+b.dataset.q, 1); dibujar(); });
      contenedor.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => { const i = +b.dataset.c; const r = await recortar(lista[i]); if (r) { lista[i] = r; dibujar(); } });
      contenedor.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const [x] = lista.splice(+b.dataset.p, 1); lista.unshift(x); dibujar(); });
    }
    dibujar();
  }

  // Solo números en un input
  function soloNumeros(input, max) {
    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, max || 99); });
  }

  return { selectorFoto, leerFoto, avatar, estrellas, modal, fotoDe, abrirArchivo, requerir, carrusel, whatsapp, PUESTOS, navbar, pie, aviso, mostrarErrores, tarjetaEvento, grillaFotos, soloNumeros, esc };
})();

// Ojito en los campos de contraseña: tachado = oculta; al tocarlo se muestra y se destacha (y al revés).
// Se aplica solo a todos los <input type="password"> de cualquier página.
(() => {
  const OJO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const OJO_TACHADO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.9 10.9 0 0 1 12 19c-7 0-11-7-11-7a19.8 19.8 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.4 10.4 0 0 1 12 5c7 0 11 7 11 7a19.9 19.9 0 0 1-3.17 4.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/></svg>';
  const CSS = `
  .pass-wrap{position:relative}
  .pass-wrap input{padding-right:48px}
  .pass-wrap input::-ms-reveal,.pass-wrap input::-ms-clear{display:none}
  .pass-ojo{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:34px;height:34px;border:0;border-radius:50%;background:transparent;color:var(--azul);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
  .pass-ojo:hover{background:rgba(0,43,92,.1)}
  .pass-ojo svg{width:20px;height:20px}`;

  function agregar(inp) {
    inp.dataset.ojo = '1';
    const wrap = document.createElement('div'); wrap.className = 'pass-wrap';
    inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pass-ojo';
    const pintar = () => {
      const visible = inp.type === 'text';
      btn.innerHTML = visible ? OJO : OJO_TACHADO;
      btn.title = btn.ariaLabel = visible ? 'Ocultar contraseña' : 'Mostrar contraseña';
    };
    btn.addEventListener('click', () => { inp.type = inp.type === 'password' ? 'text' : 'password'; pintar(); inp.focus(); });
    pintar(); wrap.appendChild(btn);
  }
  function revisar() { document.querySelectorAll('input[type=password]:not([data-ojo])').forEach(agregar); }
  function iniciar() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    revisar(); new MutationObserver(revisar).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();