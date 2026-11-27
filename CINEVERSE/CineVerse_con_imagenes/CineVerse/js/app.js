'use strict';
const $ = id => document.getElementById(id);
const leer = (clave, defecto) => { try { return JSON.parse(localStorage.getItem(clave)) ?? defecto; } catch { return defecto; } };
const guardar = (clave, dato) => { try { localStorage.setItem(clave, JSON.stringify(dato)); return true; } catch { return false; } };
const dinero = n => '$' + n.toFixed(2);
const poster = p => `assets/${p.id}.jpg`;
const normalizar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const fechaLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
let favoritas = leer('cv-favoritas', []);
let reservas = leer('cv-reservas', []);

// Navegación y preferencia de tema compartidas entre páginas.
$('menu').addEventListener('click', () => { const abierto = $('nav').classList.toggle('open'); $('menu').setAttribute('aria-expanded', abierto); });
function aplicarTema(tema) { document.documentElement.dataset.theme = tema; $('tema').textContent = tema === 'light' ? '☾' : '☀'; }
aplicarTema(leer('cv-tema', 'dark'));
$('tema').addEventListener('click', () => { const tema = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; aplicarTema(tema); guardar('cv-tema', tema); });

function tarjeta(p, detalle = false) {
  return `<article class="movie-card"><div class="poster-wrap"><img src="${poster(p)}" alt="Ilustración de ${p.title}"><span class="rating">${p.rating}</span><button class="icon-btn fav" data-fav="${p.id}" aria-pressed="${favoritas.includes(p.id)}" aria-label="Favorita: ${p.title}">${favoritas.includes(p.id) ? '♥' : '♡'}</button></div><div class="movie-body"><h3>${p.title}</h3><p class="meta">${p.genre} · ${p.duration}</p><p class="desc">${p.desc}</p><div class="movie-bottom"><strong>${dinero(p.price)}</strong><div class="actions">${detalle ? `<button class="btn outline" data-detalle="${p.id}">Detalles</button>` : ''}<a class="btn primary" href="reservas.html?pelicula=${p.id}">Reservar</a></div></div></div></article>`;
}
function mostrarFavoritas() {
  if (!$('favoritas')) return;
  const lista = peliculas.filter(p => favoritas.includes(p.id));
  $('favoritas').innerHTML = lista.length ? lista.map(p => tarjeta(p)).join('') : '<div class="empty"><h2>Aún no tienes favoritas</h2><p>Visita la cartelera y pulsa el corazón de una película.</p><a class="btn primary" href="cartelera.html">Explorar cartelera</a></div>';
}
document.addEventListener('click', e => {
  const boton = e.target.closest('[data-fav]');
  if (!boton) return;
  const id = boton.dataset.fav;
  favoritas = favoritas.includes(id) ? favoritas.filter(f => f !== id) : [...favoritas, id];
  guardar('cv-favoritas', favoritas);
  document.querySelectorAll(`[data-fav="${id}"]`).forEach(b => { b.setAttribute('aria-pressed', favoritas.includes(id)); b.textContent = favoritas.includes(id) ? '♥' : '♡'; });
  mostrarFavoritas();
});

// Galería de inicio: tres películas, navegación manual y puntos indicadores.
if ($('hero-title')) {
  const destacados = peliculas.slice(0, 3); let indice = 0;
  $('dots').innerHTML = destacados.map((p,i) => `<button class="dot" data-slide="${i}" aria-label="Mostrar ${p.title}"></button>`).join('');
  function diapositiva(i) {
    indice = (i + destacados.length) % destacados.length;
    const p = destacados[indice];
    $('hero-title').textContent = p.title; $('hero-meta').textContent = `${p.genre} · ${p.duration} · ${p.rating}`;
    $('hero-desc').textContent = p.desc; $('hero-art').style.backgroundImage = `url('${poster(p)}')`;
    $('hero-book').href = `reservas.html?pelicula=${p.id}`;
    document.querySelectorAll('[data-slide]').forEach((b,j) => { b.classList.toggle('active', j === indice); b.setAttribute('aria-pressed', j === indice); });
  }
  $('prev').onclick = () => diapositiva(indice - 1); $('next').onclick = () => diapositiva(indice + 1);
  $('dots').onclick = e => { if (e.target.dataset.slide !== undefined) diapositiva(Number(e.target.dataset.slide)); };
  diapositiva(0); $('destacadas').innerHTML = destacados.map(p => tarjeta(p)).join('');
}

// Búsqueda sin distinguir acentos, filtro por género y orden de resultados.
if ($('catalogo')) {
  $('genero').innerHTML += [...new Set(peliculas.map(p => p.genre))].sort().map(g => `<option>${g}</option>`).join('');
  function filtrar() {
    const q = normalizar($('buscar').value.trim()); const genero = $('genero').value;
    let lista = peliculas.filter(p => normalizar(p.title).includes(q) && (!genero || p.genre === genero));
    if ($('orden').value === 'precio') lista.sort((a,b) => a.price-b.price);
    if ($('orden').value === 'nombre') lista.sort((a,b) => a.title.localeCompare(b.title,'es'));
    $('cantidad').textContent = `${lista.length} película${lista.length === 1 ? '' : 's'}`;
    $('catalogo').innerHTML = lista.length ? lista.map(p => tarjeta(p,true)).join('') : '<div class="empty">No encontramos películas. Prueba otra búsqueda.</div>';
  }
  $('buscar').addEventListener('input', filtrar); $('genero').addEventListener('change', filtrar); $('orden').addEventListener('change', filtrar); filtrar();
  $('catalogo').addEventListener('click', e => { const id = e.target.closest('[data-detalle]')?.dataset.detalle; if (!id) return; const p = peliculas.find(p => p.id === id); $('detalle-contenido').innerHTML = `<div class="detail-grid"><img src="${poster(p)}" alt="Póster de ${p.title}"><div><span class="eyebrow">FICHA DE PELÍCULA</span><h2>${p.title}</h2><p class="meta">${p.genre} · ${p.duration} · ${p.rating}</p><p>${p.desc}</p><p>Horarios: ${p.show.join(' / ')}</p><a class="btn primary" href="reservas.html?pelicula=${p.id}">Reservar desde ${dinero(p.price)}</a></div></div>`; $('detalle').showModal(); });
  $('cerrar').onclick = () => $('detalle').close();
  $('detalle').addEventListener('click', e => { if (e.target === $('detalle')) $('detalle').close(); });
}
mostrarFavoritas();

// Reserva: los asientos ocupados dependen de película, fecha y horario.
if ($('asientos')) {
  const ocupadosBase = ['A3','B6','C4','D2','E7'];
  let seleccion = new Set();
  $('pelicula').innerHTML = peliculas.map(p => `<option value="${p.id}">${p.title}</option>`).join('');
  const pedido = new URLSearchParams(location.search).get('pelicula');
  if (peliculas.some(p => p.id === pedido)) $('pelicula').value = pedido;
  $('fecha').min = fechaLocal(); $('fecha').value = fechaLocal();
  const actual = () => peliculas.find(p => p.id === $('pelicula').value);
  const clave = () => `${actual().id}|${$('fecha').value}|${$('hora').value}`;
  const ocupados = () => new Set([...ocupadosBase, ...reservas.filter(r => r.clave === clave()).flatMap(r => r.asientos)]);
  function resumen() {
    const p = actual(); $('res-poster').src = poster(p); $('res-titulo').textContent = p.title;
    $('res-funcion').textContent = `${$('fecha').value || 'Sin fecha'} · ${$('hora').value}`;
    $('res-asientos').textContent = [...seleccion].sort().join(', ') || 'Ninguno'; $('res-cantidad').textContent = seleccion.size;
    $('res-precio').textContent = dinero(p.price); $('res-total').textContent = dinero(p.price * seleccion.size);
    $('confirmar').disabled = !seleccion.size || !$('fecha').value || !$('fecha').checkValidity();
  }
  function dibujar() {
    const noDisponibles = ocupados(); $('asientos').innerHTML = '';
    for (const fila of ['A','B','C','D','E']) for (let n=1;n<=8;n++) {
      const id = fila+n; const b = document.createElement('button'); b.className = 'seat'; b.type = 'button'; b.textContent = id;
      b.disabled = noDisponibles.has(id); b.setAttribute('aria-label', `Asiento ${id}${b.disabled ? ', ocupado' : ''}`); b.setAttribute('aria-pressed', seleccion.has(id));
      b.onclick = () => { if (seleccion.has(id)) seleccion.delete(id); else if (seleccion.size < 6) seleccion.add(id); else { $('res-msg').textContent = 'Puedes seleccionar hasta seis asientos.'; return; } $('res-msg').textContent = ''; b.setAttribute('aria-pressed', seleccion.has(id)); resumen(); }; $('asientos').append(b);
    } resumen();
  }
  function cambiarFuncion(cambiarHorarios = false) {
    if (cambiarHorarios) $('hora').innerHTML = actual().show.map(h => `<option>${h}</option>`).join('');
    seleccion.clear(); $('res-msg').textContent = ''; dibujar();
  }
  function historial() {
    const cont = $('historial'); cont.replaceChildren();
    if (!reservas.length) { cont.textContent = 'Todavía no tienes reservas guardadas.'; return; }
    [...reservas].reverse().forEach(r => { const fila = document.createElement('article'); fila.className = 'history-row'; const info = document.createElement('div'); const titulo = document.createElement('strong'); titulo.textContent = `${r.titulo} · ${r.codigo}`; const desc = document.createElement('p'); desc.className = 'meta'; desc.textContent = `${r.fecha} · ${r.hora} · ${r.asientos.join(', ')}`; info.append(titulo,desc); const total = document.createElement('strong'); total.textContent = dinero(r.total); fila.append(info,total); cont.append(fila); });
  }
  $('pelicula').onchange = () => cambiarFuncion(true); $('fecha').onchange = () => cambiarFuncion(); $('hora').onchange = () => cambiarFuncion();
  $('confirmar').onclick = () => {
    if (!seleccion.size || !$('fecha').checkValidity()) return;
    reservas = leer('cv-reservas', reservas);
    if ([...seleccion].some(a => ocupados().has(a))) { seleccion.clear(); dibujar(); $('res-msg').textContent = 'Un asiento ya no está disponible. Elige nuevamente.'; return; }
    const p = actual(); const codigo = 'CV-' + Date.now().toString(36).toUpperCase();
    const r = {codigo, clave:clave(), titulo:p.title, fecha:$('fecha').value, hora:$('hora').value, asientos:[...seleccion].sort(), total:p.price * seleccion.size};
    const nuevaLista = [...reservas,r]; if (!guardar('cv-reservas', nuevaLista)) { $('res-msg').textContent = 'No se pudo guardar la reserva en este navegador.'; return; }
    reservas = nuevaLista; seleccion.clear(); dibujar(); historial(); $('res-msg').textContent = `Reserva guardada: ${codigo}.`;
  };
  $('borrar-reservas').onclick = () => { if (reservas.length && confirm('¿Limpiar todas tus reservas de demostración?')) { if (!guardar('cv-reservas', [])) return; reservas = []; cambiarFuncion(); historial(); } };
  cambiarFuncion(true); historial();
}

// Validación del formulario. Los datos se guardan localmente, sin servidor.
if ($('contacto')) {
  const campos = ['nombre','email','asunto','mensaje'];
  const validar = id => {
    const el = $(id); const valor = el.value.trim(); let error = '';
    if (!valor) error = 'Completa este campo.';
    else if (id === 'nombre' && valor.length < 3) error = 'Escribe al menos 3 caracteres.';
    else if (id === 'email' && !el.checkValidity()) error = 'Escribe un correo válido.';
    else if (id === 'mensaje' && valor.length < 10) error = 'Escribe al menos 10 caracteres.';
    $('err-'+id).textContent = error; el.setAttribute('aria-invalid', Boolean(error)); el.setAttribute('aria-describedby','err-'+id); return !error;
  };
  campos.forEach(id => $(id).addEventListener('input', () => { if ($(id).getAttribute('aria-invalid') === 'true') validar(id); }));
  $('contacto').addEventListener('submit', e => {
    e.preventDefault(); $('contacto-msg').textContent = '';
    const errores = campos.filter(id => !validar(id)); if (errores.length) { $(errores[0]).focus(); return; }
    const datos = Object.fromEntries(campos.map(id => [id,$(id).value.trim()]));
    const consultas = leer('cv-consultas', []); consultas.push({...datos, fecha:new Date().toISOString()});
    if (!guardar('cv-consultas', consultas)) { $('contacto-msg').textContent = 'No se pudo guardar la consulta.'; return; }
    $('contacto').reset(); $('contacto-msg').textContent = 'Tu consulta se guardó correctamente en este navegador.';
  });
}
