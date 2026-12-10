/* Nestout — aplicación (sin dependencias, funciona en GitHub Pages).
   Todo se guarda en el navegador (localStorage). Ver README para conectar un backend real. */
(function () {
  'use strict';

  const D = window.NESTOUT_DATA;
  const KEY = 'nestout_v1';

  /* ---------- Estado ---------- */
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  const DEFAULTS = () => ({ user: null, posts: null, checklist: {}, quiz: null, chats: {}, saved: [], myItems: [], reviews: {}, liked: {}, banner: true, budget: null });
  let S = Object.assign(DEFAULTS(), load());
  if (!Array.isArray(S.posts)) S.posts = JSON.parse(JSON.stringify(D.posts));
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* almacenamiento no disponible */ } }

  /* ---------- Utilidades ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => '$' + Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: 0 });
  const uid = () => Math.random().toString(36).slice(2, 9);
  const initial = (s) => esc((s || '?').trim().charAt(0).toUpperCase());
  function age(dob) {
    if (!dob) return 0;
    const b = new Date(dob + 'T00:00:00'), n = new Date();
    let a = n.getFullYear() - b.getFullYear();
    const m = n.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && n.getDate() < b.getDate())) a--;
    return a;
  }
  const isVerified = () => !!(S.user && S.user.verified);
  const isAdult = () => isVerified() && age(S.user.dob) >= 18;
  const displayName = () => S.user ? (S.user.alias || S.user.nombre.split(' ')[0] + ' ' + (S.user.nombre.split(' ')[1] || '').charAt(0) + '.').trim() : '';

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ---------- Iconos (SVG de línea) ---------- */
  const ICONS = {
    logo: ['M3 11l9-7 9 7', 'M5 10v10h8', 'M15 19l5-5', 'M16 14h4v4'],
    home: ['M3 11l9-7 9 7', 'M5 10v10h14V10'],
    search: ['c:11,11,7', 'M20 20l-3.5-3.5'],
    users: ['M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1', 'c:9,8,3.5', 'M22 20v-1a4 4 0 0 0-3-3.9', 'M16 4.1a3.5 3.5 0 0 1 0 6.8'],
    sofa: ['M4 12V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4', 'M2 13a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v5H2z', 'M5 18v2M19 18v2'],
    chat: ['M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z'],
    map: ['M9 4l-6 2v14l6-2 6 2 6-2V4l-6 2z', 'M9 4v14M15 6v14'],
    shield: ['M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z', 'M9 12l2 2 4-4'],
    check: ['M5 12l5 5 9-10'],
    heart: ['M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z'],
    flag: ['M5 21V4', 'M5 4h11l-2 4 2 4H5'],
    star: ['M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z'],
    lock: ['r:5,11,14,10,2', 'M8 11V8a4 4 0 0 1 8 0v3'],
    menu: ['M4 7h16M4 12h16M4 17h16'],
    x: ['M6 6l12 12M18 6L6 18'],
    plus: ['M12 5v14M5 12h14'],
    send: ['M4 12l16-8-6 16-2-7z'],
    pin: ['M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z', 'c:12,10,2.5'],
    clock: ['c:12,12,9', 'M12 7v5l3 2'],
    bookmark: ['M6 3h12v18l-6-4-6 4z'],
    user: ['c:12,8,4', 'M4 21a8 8 0 0 1 16 0'],
    store: ['M3 9l2-5h14l2 5', 'M4 9v11h16V9', 'M3 9h18'],
    arrow: ['M5 12h14M13 6l6 6-6 6'],
    back: ['M19 12H5M11 6l-6 6 6 6'],
    bed: ['M3 18V6', 'M3 13h18v5', 'M21 13a3 3 0 0 0-3-3h-7v3', 'c:7,10,2']
  };
  function ic(name, size, extra) {
    size = size || 20;
    const parts = (ICONS[name] || []).map((p) => {
      if (p.startsWith('c:')) { const [cx, cy, r] = p.slice(2).split(','); return `<circle cx="${cx}" cy="${cy}" r="${r}"/>`; }
      if (p.startsWith('r:')) { const [x, y, w, h, rx] = p.slice(2).split(','); return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`; }
      return `<path d="${p}"/>`;
    }).join('');
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra || ''}>${parts}</svg>`;
  }
  function stars(n) {
    let h = '';
    for (let i = 1; i <= 5; i++) h += ic('star', 16, i <= Math.round(n) ? '' : 'style="fill:none"');
    return `<span class="stars" aria-label="${n.toFixed(1)} de 5 estrellas">${h}</span>`;
  }

  /* ---------- Permisos ---------- */
  function lockBox(title, text, ctas) {
    return `<div class="lock"><span class="ico">${ic('lock', 28)}</span><h2 class="h-md">${title}</h2><p class="muted">${text}</p><div class="row" style="justify-content:center">${ctas || ''}</div></div>`;
  }
  function needVerified() {
    if (isVerified()) return '';
    return lockBox('Primero verifícate', 'Solo estudiantes verificados pueden hacer esto. Es gratis y tarda unos minutos.', '<a class="btn btn-primary" href="#/registro" data-act="close-modal">Verificarme gratis</a>');
  }
  function needAdult() {
    const v = needVerified();
    if (v) return v;
    if (isAdult()) return '';
    return lockBox('Se abre al cumplir 18', 'Los mensajes privados, roomies y la compraventa directa se activan solos cuando cumplas 18. Mientras, tienes toda la comunidad y tu plan.', '<a class="btn" href="#/comunidad" data-act="close-modal">Ir a la comunidad</a><a class="btn" href="#/plan" data-act="close-modal">Mi plan</a>');
  }
  function guard(level) {
    const box = level === 'adult' ? needAdult() : needVerified();
    if (!box) return true;
    openModal(box);
    return false;
  }
  function openModal(html) {
    const m = $('#modal');
    m.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true">${html}<button class="modal-x" data-act="close-modal" aria-label="Cerrar">${ic('x')}</button></div>`;
    m.hidden = false;
    const f = m.querySelector('a,button');
    if (f) f.focus();
  }
  function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }

  /* ---------- Navegación ---------- */
  function renderTop(route) {
    const links = [['cuartos', 'Cuartos'], ['roomies', 'Roomies'], ['muebles', 'Muebles'], ['comunidad', 'Comunidad'], ['plan', 'Mi plan']];
    const active = route === 'cuarto' ? 'cuartos' : route;
    const unread = Object.keys(S.chats).length;
    const right = isVerified()
      ? `${isAdult() ? `<a class="link ${active === 'mensajes' ? 'active' : ''}" href="#/mensajes">Mensajes${unread ? ` (${unread})` : ''}</a>` : ''}<a class="user-chip" href="#/perfil"><span class="avatar">${initial(displayName())}</span>${esc(displayName())}</a>`
      : '<a class="btn btn-ghost" href="#/registro?login=1">Iniciar sesión</a><a class="btn btn-dark" href="#/registro">Verifícate gratis</a>';
    $('#topbar').innerHTML = `
      <a class="logo" href="#/" aria-label="Nestout, inicio"><span class="logo-mark">${ic('logo', 20, 'stroke-width="2.4"')}</span>Nestout</a>
      <button class="menu-btn" data-act="menu" aria-label="Abrir menú" aria-expanded="false">${ic('menu')}</button>
      <nav class="nav" id="nav" aria-label="Principal">
        ${links.map(([k, t]) => `<a class="link ${active === k ? 'active' : ''}" href="#/${k}">${t}</a>`).join('')}
        <span class="sep"></span>${right}
      </nav>`;
    const b = $('#demo-banner');
    if (S.banner) {
      b.hidden = false;
      b.innerHTML = '<div class="wrap"><span>Versión demo: los cuartos, roomies y publicaciones son ejemplos, y lo que hagas se guarda solo en tu navegador.</span><button data-act="banner">Entendido</button></div>';
    } else b.hidden = true;
  }

  function parse() {
    const h = location.hash.slice(1) || '/';
    const i = h.indexOf('?');
    const path = i >= 0 ? h.slice(0, i) : h;
    const qs = i >= 0 ? h.slice(i + 1) : '';
    const q = {};
    new URLSearchParams(qs).forEach((v, k) => { q[k] = v; });
    return { parts: path.split('/').filter(Boolean), q };
  }

  const VIEWS = {};
  function render() {
    const { parts, q } = parse();
    const r = parts[0] || '';
    const view = VIEWS[r] || VIEWS._404;
    closeModal();
    $('#main').innerHTML = view(parts.slice(1), q);
    renderTop(r);
    document.title = (TITLES[r] ? TITLES[r] + ' · ' : '') + 'Nestout';
    window.scrollTo(0, 0);
    if (AFTER[r]) AFTER[r](parts.slice(1), q);
  }
  const TITLES = { cuartos: 'Cuartos', cuarto: 'Cuarto', roomies: 'Roomies', muebles: 'Muebles', comunidad: 'Comunidad', plan: 'Mi plan', mensajes: 'Mensajes', registro: 'Verifícate', perfil: 'Mi perfil', aliados: 'Arrendadores y aliados', privacidad: 'Aviso de privacidad' };
  const AFTER = {};

  function head(title, sub, extra) {
    return `<div class="page-head"><h1 class="h-lg">${title}</h1>${sub ? `<p class="lead">${sub}</p>` : ''}${extra || ''}</div>`;
  }
  const escuelaOptions = (sel, todas) => (todas ? `<option value="">${todas}</option>` : '') + D.escuelas.map((e) => `<option ${e === sel ? 'selected' : ''}>${esc(e)}</option>`).join('');

  /* ---------- Inicio ---------- */
  VIEWS[''] = function () {
    const modules = [
      ['cuartos', 'home', 'Cuartos', 'Solo de arrendadores verificados, con reseñas de estudiantes que ya vivieron ahí.'],
      ['roomies', 'users', 'Roomies', 'Match por escuela, horario, presupuesto y hábitos: fiestas, limpieza, mascotas.'],
      ['muebles', 'sofa', 'Muebles', 'Compra y vende de segunda entre estudiantes, más ofertas de tiendas aliadas.'],
      ['comunidad', 'chat', 'Comunidad', 'Experiencias, guías y reseñas de zonas y caseros, escritas por estudiantes.'],
      ['plan', 'map', 'Mi plan', 'Admisión, becas y presupuesto para independizarte paso a paso.']
    ];
    const posts = S.posts.slice(0, 3);
    return `
    <div class="wrap">
      <section class="hero">
        <div class="hero-main">
          <span class="chip blue" style="align-self:flex-start">${ic('shield', 16)} Solo estudiantes verificados</span>
          <h1 class="h-xl">Sal de casa con un plan, <span class="hl">no con miedo.</span></h1>
          <p class="lead" style="max-width:560px">Cuartos, roomies y muebles pensados para tu bolsillo, y una comunidad de estudiantes que ya lo vivieron y te cuentan cómo.</p>
          <form class="search" data-form="buscar" role="search">
            <label><span>Cerca de qué escuela</span><select name="escuela">${escuelaOptions('', 'Cualquier escuela')}</select></label>
            <label><span>Presupuesto al mes</span><input name="max" type="number" inputmode="numeric" min="0" step="100" placeholder="$ máximo"></label>
            <button class="btn btn-primary" type="submit">${ic('search', 18)} Buscar cuarto</button>
          </form>
        </div>
        <div class="hero-side">
          ${cuartoCard(D.cuartos[0])}
          <div class="quote"><span class="avatar" style="width:44px;height:44px"></span><p>“${esc(D.cuartos[0].resenas[0].texto)}” <small>— Reseña de ejemplo</small></p></div>
        </div>
      </section>
    </div>

    <section class="section" style="background:var(--bg-2)">
      <div class="wrap stack" style="gap:36px">
        <div class="stack" style="gap:10px;max-width:680px">
          <h2 class="h-lg">Todo lo que necesitas para independizarte, en un solo lugar</h2>
          <p class="lead">Gratis para estudiantes. Siempre.</p>
        </div>
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">
          ${modules.map(([k, i, t, d]) => `<a class="module" href="#/${k}"><span class="ico">${ic(i, 24)}</span><h3 class="h-md">${t}</h3><p class="muted">${d}</p></a>`).join('')}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap grid-2" style="align-items:start">
        <div class="stack">
          <h2 class="h-lg">Aquí todos son estudiantes de verdad</h2>
          <p class="lead">Nadie publica, comenta ni escribe sin pasar por la verificación. Así sabes con quién hablas antes de compartir depa.</p>
          <div class="panel sun stack" style="gap:6px">
            <h3 class="h-md" style="font-size:18px">¿Vas en prepa?</h3>
            <p class="muted">Tienes acceso a toda la comunidad y a tu plan. Los mensajes privados y la búsqueda de roomies se abren al cumplir 18.</p>
          </div>
          <a class="btn btn-dark btn-lg" href="#/registro" style="align-self:flex-start">Verificarme gratis ${ic('arrow', 18)}</a>
        </div>
        <ol class="steps">
          <li><span class="num">1</span><div class="stack" style="gap:4px"><h3 class="h-md" style="font-size:20px">Tu correo de la escuela</h3><p class="muted">Te mandamos un código a tu correo institucional. Es la forma más rápida.</p></div></li>
          <li><span class="num">2</span><div class="stack" style="gap:4px"><h3 class="h-md" style="font-size:20px">Credencial y selfie</h3><p class="muted">Si tu escuela no da correo, subes tu credencial vigente, tu matrícula y una selfie.</p></div></li>
          <li><span class="num">3</span><div class="stack" style="gap:4px"><h3 class="h-md" style="font-size:20px">Insignia verificada</h3><p class="muted">Se renueva cada semestre. Al egresar conservas la insignia de recién egresado.</p></div></li>
        </ol>
      </div>
    </section>

    <section class="section dark-band">
      <div class="wrap stack" style="gap:32px">
        <div class="row between" style="align-items:flex-end">
          <h2 class="h-lg" style="max-width:640px">Lo que la comunidad está compartiendo</h2>
          <a href="#/comunidad" style="color:var(--sun);font-weight:600">Ver toda la comunidad →</a>
        </div>
        <div class="grid">
          ${posts.map((p) => `<a class="post-dark" href="#/comunidad?post=${p.id}"><span class="chip dark" style="align-self:flex-start">${esc(p.tag)}</span><h3 class="h-md" style="line-height:1.25">${esc(p.titulo)}</h3><p class="muted small">${esc(p.autor)} · ${esc(p.escuela)}</p></a>`).join('')}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="cta">
          <div class="stack" style="gap:10px;flex:1 1 440px">
            <h2 class="h-lg" style="font-size:clamp(28px,3.5vw,44px)">¿Aún no entras a la uni? Arma tu plan.</h2>
            <p class="lead" style="color:#E4E9FF">Examen de admisión, becas, cuánto cuesta vivir solo y un paso a paso hasta tu primer depa.</p>
          </div>
          <a class="btn btn-lg" href="#/plan" style="border-color:#fff">Empezar mi plan gratis</a>
        </div>
      </div>
    </section>

    <section class="section-tight">
      <div class="wrap">
        <div class="panel soft row between">
          <div class="stack" style="gap:6px;flex:1 1 420px">
            <h2 class="h-md">¿Rentas cuartos o tienes un negocio para estudiantes?</h2>
            <p class="muted">Publica gratis y llega directo a estudiantes verificados de tu zona.</p>
          </div>
          <a class="btn btn-dark" href="#/aliados">Soy arrendador o aliado</a>
        </div>
      </div>
    </section>`;
  };

  /* ---------- Cuartos ---------- */
  function ratingOf(c) {
    const all = c.resenas.concat(S.reviews[c.id] || []);
    if (!all.length) return null;
    return { avg: all.reduce((a, r) => a + Number(r.estrellas), 0) / all.length, n: all.length };
  }
  const TIPO = { privado: 'Cuarto privado', compartido: 'Cuarto compartido', depa: 'Departamento' };
  function cuartoCard(c) {
    const r = ratingOf(c);
    return `<a class="card" href="#/cuarto/${c.id}">
      <div class="thumb" style="background:hsl(${c.hue} 70% 92%);color:hsl(${c.hue} 45% 35%)"><span class="chip label" style="background:#fff">Ejemplo</span>${ic('bed', 56)}</div>
      <div class="card-body">
        <div class="row between" style="align-items:baseline;gap:8px"><h3 class="h-md" style="font-size:18px">${esc(c.titulo)}</h3><span class="price">${money(c.precio)}<small>/mes</small></span></div>
        <p class="muted small">${ic('pin', 14, 'style="display:inline;vertical-align:-2px"')} ${esc(c.zona)} · ${c.minutos} min de ${esc(c.escuela)}</p>
        <div class="chips">
          ${c.verificado ? '<span class="chip ok">Arrendador verificado</span>' : ''}
          ${c.sinAval ? '<span class="chip sun">Sin aval</span>' : ''}
          ${c.amueblado ? '<span class="chip">Amueblado</span>' : ''}
          ${r ? `<span class="chip">${ic('star', 14)} ${r.avg.toFixed(1)} (${r.n})</span>` : ''}
        </div>
      </div>
    </a>`;
  }
  let FILTRO = {};
  function filtrar(f) {
    return D.cuartos.filter((c) =>
      (!f.escuela || c.escuela === f.escuela) &&
      (!f.max || c.precio <= Number(f.max)) &&
      (!f.tipo || c.tipo === f.tipo) &&
      (!f.amueblado || c.amueblado) &&
      (!f.sinAval || c.sinAval) &&
      (!f.verificado || c.verificado));
  }
  function listaCuartos() {
    const list = filtrar(FILTRO);
    return `<p class="muted small" style="margin-bottom:12px">${list.length} ${list.length === 1 ? 'resultado' : 'resultados'}</p>` +
      (list.length ? `<div class="grid">${list.map(cuartoCard).join('')}</div>` : '<div class="empty panel soft">No hay cuartos con esos filtros. Prueba subir tu presupuesto o quitar algún filtro.</div>');
  }
  VIEWS.cuartos = function (p, q) {
    FILTRO = { escuela: q.escuela || '', max: q.max || '' };
    return `<div class="wrap">${head('Cuartos para estudiantes', 'Filtra por escuela y presupuesto. Las reseñas las escriben estudiantes que vivieron ahí.')}
      <div class="layout section-tight" style="padding-top:8px">
        <aside class="aside panel">
          <form class="form" data-live="filtros" aria-label="Filtros">
            <label class="field"><span>Cerca de</span><select class="input" name="escuela">${escuelaOptions(FILTRO.escuela, 'Cualquier escuela')}</select></label>
            <label class="field"><span>Presupuesto máximo</span><input class="input" type="number" name="max" min="0" step="100" inputmode="numeric" value="${esc(FILTRO.max)}" placeholder="Ej. 3500"></label>
            <label class="field"><span>Tipo</span><select class="input" name="tipo"><option value="">Todos</option><option value="privado">Cuarto privado</option><option value="compartido">Cuarto compartido</option><option value="depa">Departamento</option></select></label>
            <label class="check"><input type="checkbox" name="amueblado"> Amueblado</label>
            <label class="check"><input type="checkbox" name="sinAval"> Sin aval</label>
            <label class="check"><input type="checkbox" name="verificado"> Solo arrendadores verificados</label>
          </form>
        </aside>
        <div class="content" id="lista">${listaCuartos()}</div>
      </div></div>`;
  };

  VIEWS.cuarto = function (p) {
    const c = D.cuartos.find((x) => x.id === p[0]);
    if (!c) return VIEWS._404();
    const r = ratingOf(c);
    const all = c.resenas.concat(S.reviews[c.id] || []);
    const saved = S.saved.includes(c.id);
    return `<div class="wrap section-tight" style="padding-top:28px">
      <a class="btn btn-ghost btn-sm" href="#/cuartos">${ic('back', 16)} Volver a cuartos</a>
      <div class="layout" style="margin-top:16px">
        <div class="content stack" style="gap:20px">
          <div class="thumb" style="border-radius:var(--r-lg);background:hsl(${c.hue} 70% 92%);color:hsl(${c.hue} 45% 35%);aspect-ratio:16/8"><span class="chip label" style="background:#fff">Foto de ejemplo</span>${ic('bed', 80)}</div>
          <div class="stack" style="gap:8px">
            <div class="chips">${c.verificado ? '<span class="chip ok">' + ic('shield', 14) + ' Arrendador verificado</span>' : '<span class="chip">Arrendador sin verificar</span>'}${c.sinAval ? '<span class="chip sun">Sin aval</span>' : '<span class="chip">Pide aval o póliza</span>'}<span class="chip">${TIPO[c.tipo]}</span><span class="chip">Ejemplo</span></div>
            <h1 class="h-lg" style="font-size:clamp(28px,3.5vw,40px)">${esc(c.titulo)}</h1>
            <p class="muted">${esc(c.zona)} · ${c.minutos} min de ${esc(c.escuela)}</p>
          </div>
          <div class="panel stack" style="gap:12px">
            <h2 class="h-md">Qué incluye</h2>
            <div class="chips">${c.servicios.map((s) => `<span class="chip blue">${ic('check', 14)} ${esc(s)}</span>`).join('')}${c.amueblado ? `<span class="chip blue">${ic('check', 14)} Amueblado</span>` : ''}</div>
            <h2 class="h-md" style="margin-top:8px">Reglas de la casa</h2>
            <p class="muted">${esc(c.reglas)}</p>
          </div>
          <div class="stack" style="gap:12px">
            <div class="row between"><h2 class="h-md">Reseñas de estudiantes</h2>${r ? `<span class="row" style="gap:6px">${stars(r.avg)} <b>${r.avg.toFixed(1)}</b> <span class="muted">(${r.n})</span></span>` : ''}</div>
            ${all.length ? all.map((x) => `<div class="post"><div class="row between"><b>${esc(x.autor)}</b>${stars(Number(x.estrellas))}</div><p class="muted small">${esc(x.escuela)}</p><p>${esc(x.texto)}</p></div>`).join('') : '<p class="muted">Aún no hay reseñas. Si viviste aquí, sé el primero.</p>'}
            <details class="panel soft"><summary style="cursor:pointer;font-weight:600">Escribir una reseña</summary>
              <div style="margin-top:16px">${isVerified() ? `<form class="form" data-form="resena" data-id="${c.id}">
                <label class="field"><span>Calificación</span><select class="input" name="estrellas" required><option value="5">5 — Excelente</option><option value="4">4 — Bien</option><option value="3">3 — Regular</option><option value="2">2 — Mal</option><option value="1">1 — Muy mal</option></select></label>
                <label class="field"><span>Tu experiencia</span><textarea class="input" name="texto" required maxlength="600" placeholder="¿Regresan el depósito? ¿Hay agua? ¿Cómo es la zona de noche?"></textarea></label>
                <button class="btn btn-primary" type="submit" style="align-self:flex-start">Publicar reseña</button></form>` : needVerified()}</div>
            </details>
          </div>
        </div>
        <aside class="aside panel stack" style="gap:14px">
          <span class="price" style="font-size:32px">${money(c.precio)}<small> /mes</small></span>
          <p class="muted small">Depósito: normalmente un mes de renta. Confírmalo con el arrendador.</p>
          <button class="btn btn-primary btn-lg" data-act="contactar" data-id="${c.id}">${ic('chat', 18)} Contactar al arrendador</button>
          <button class="btn" data-act="guardar" data-id="${c.id}">${ic('bookmark', 18)} ${saved ? 'Guardado' : 'Guardar'}</button>
          ${!c.sinAval ? '<div class="panel sun small"><b>¿No tienes aval?</b> Pregunta si aceptan póliza jurídica. Pronto podrás contratarla desde Nestout.</div>' : ''}
          <button class="icon-btn" data-act="reportar">${ic('flag', 16)} Reportar anuncio</button>
        </aside>
      </div></div>`;
  };

  /* ---------- Roomies ---------- */
  function compat(r, me) {
    let s = 100;
    const maxB = Math.max(r.presupuesto, Number(me.presupuesto) || 1);
    s -= Math.min(30, Math.abs(r.presupuesto - Number(me.presupuesto)) / maxB * 60);
    if (r.horario !== me.horario) s -= 12;
    s -= Math.abs(r.limpieza - Number(me.limpieza)) * 10;
    s -= Math.abs(r.fiestas - Number(me.fiestas)) * 9;
    if ((r.mascotas === 'tengo' && me.mascotas === 'no') || (me.mascotas === 'tengo' && r.mascotas === 'no')) s -= 20;
    if (r.fuma !== (me.fuma === 'si')) s -= 15;
    if (r.escuela === me.escuela) s += 6;
    return Math.max(30, Math.min(98, Math.round(s)));
  }
  const FIESTAS = ['Casi nunca', 'A veces', 'Seguido'];
  const LIMPIEZA = ['', 'Relajado', 'Normal', 'Muy ordenado'];
  function quizForm(prev) {
    prev = prev || {};
    const sel = (v, x) => (String(v) === String(x) ? 'selected' : '');
    return `<form class="panel form" data-form="quiz" style="max-width:720px">
      <h2 class="h-md">Tu test de convivencia</h2>
      <p class="muted">Contesta en 1 minuto y te mostramos a los roomies más compatibles contigo.</p>
      <div class="f-row">
        <label class="field"><span>Tu escuela</span><select class="input" name="escuela">${escuelaOptions(prev.escuela || (S.user && S.user.escuela))}</select></label>
        <label class="field"><span>Cuánto puedes pagar al mes</span><input class="input" type="number" name="presupuesto" min="500" step="100" required value="${esc(prev.presupuesto || '')}" placeholder="Ej. 3000"></label>
      </div>
      <div class="f-row">
        <label class="field"><span>¿A qué hora estás más en casa?</span><select class="input" name="horario"><option value="mañana" ${sel(prev.horario, 'mañana')}>Mañana</option><option value="tarde" ${sel(prev.horario, 'tarde')}>Tarde</option><option value="noche" ${sel(prev.horario, 'noche')}>Noche</option></select></label>
        <label class="field"><span>Orden y limpieza</span><select class="input" name="limpieza"><option value="1" ${sel(prev.limpieza, 1)}>Relajado</option><option value="2" ${sel(prev.limpieza, 2)}>Normal</option><option value="3" ${sel(prev.limpieza, 3)}>Muy ordenado</option></select></label>
      </div>
      <div class="f-row">
        <label class="field"><span>Reuniones o fiestas en casa</span><select class="input" name="fiestas"><option value="0" ${sel(prev.fiestas, 0)}>Casi nunca</option><option value="1" ${sel(prev.fiestas, 1)}>A veces</option><option value="2" ${sel(prev.fiestas, 2)}>Seguido</option></select></label>
        <label class="field"><span>Mascotas</span><select class="input" name="mascotas"><option value="tengo" ${sel(prev.mascotas, 'tengo')}>Tengo mascota</option><option value="me gustan" ${sel(prev.mascotas, 'me gustan')}>No tengo, pero me gustan</option><option value="no" ${sel(prev.mascotas, 'no')}>Prefiero sin mascotas</option></select></label>
        <label class="field"><span>¿Fumas?</span><select class="input" name="fuma"><option value="no" ${sel(prev.fuma, 'no')}>No</option><option value="si" ${sel(prev.fuma, 'si')}>Sí</option></select></label>
      </div>
      <button class="btn btn-primary btn-lg" type="submit" style="align-self:flex-start">Ver mis matches</button>
    </form>`;
  }
  VIEWS.roomies = function (p, q) {
    const lock = needAdult();
    if (lock) return `<div class="wrap">${head('Roomies', 'Encuentra con quién compartir depa según tus hábitos, no solo tu presupuesto.')}${lock}</div>`;
    if (!S.quiz || q.test) return `<div class="wrap">${head('Roomies', 'Encuentra con quién compartir depa según tus hábitos, no solo tu presupuesto.')}<div class="section-tight" style="padding-top:8px">${quizForm(S.quiz)}</div></div>`;
    const list = D.roomies.map((r) => Object.assign({}, r, { m: compat(r, S.quiz) })).sort((a, b) => b.m - a.m);
    return `<div class="wrap">${head('Tus matches de roomie', 'Ordenados por compatibilidad. Perfiles de ejemplo.', `<a class="btn btn-sm" href="#/roomies?test=1" style="align-self:flex-start">Rehacer mi test</a>`)}
      <div class="grid section-tight" style="padding-top:8px">
        ${list.map((r) => `<div class="card"><div class="card-body" style="gap:14px">
          <div class="row" style="gap:14px;flex-wrap:nowrap"><span class="avatar" style="width:52px;height:52px;font-size:20px">${initial(r.nombre)}</span>
            <div class="stack" style="gap:2px;min-width:0"><b style="font-size:18px">${esc(r.nombre)}, ${r.edad}</b><span class="muted small">${esc(r.carrera)} · ${esc(r.escuela)}</span></div></div>
          <div class="row" style="gap:12px;flex-wrap:nowrap"><div class="meter" style="flex:1" aria-hidden="true"><i style="width:${r.m}%"></i></div><span class="match" style="font-size:22px">${r.m}%</span><span class="muted small">compatible</span></div>
          <p>${esc(r.bio)}</p>
          <div class="facts"><span>Presupuesto: <b>${money(r.presupuesto)}</b></span><span>Horario: <b>${esc(r.horario)}</b></span><span>Limpieza: <b>${LIMPIEZA[r.limpieza]}</b></span><span>Fiestas: <b>${FIESTAS[r.fiestas]}</b></span><span>Mascotas: <b>${esc(r.mascotas)}</b></span><span>Fuma: <b>${r.fuma ? 'sí' : 'no'}</b></span></div>
          <span class="chip blue" style="align-self:flex-start">${esc(r.busca)}</span>
          <button class="btn btn-primary" data-act="roomie" data-id="${r.id}">${ic('chat', 18)} Mandar mensaje</button>
        </div></div>`).join('')}
      </div></div>`;
  };

  /* ---------- Muebles ---------- */
  let CAT = '';
  function allItems() { return S.myItems.concat(D.muebles); }
  function listaMuebles() {
    const list = allItems().filter((m) => !CAT || m.categoria === CAT);
    return list.length ? `<div class="grid">${list.map((m) => `<div class="card">
      <div class="thumb" style="background:${m.tipoVendedor === 'aliado' ? 'var(--sun-soft)' : 'var(--accent-soft)'};color:var(--ink-2)"><span class="chip label" style="background:#fff">${m.mine ? 'Tu publicación' : 'Ejemplo'}</span>${ic('sofa', 52)}</div>
      <div class="card-body">
        <div class="row between" style="align-items:baseline"><h3 class="h-md" style="font-size:18px">${esc(m.titulo)}</h3><span class="price">${money(m.precio)}</span></div>
        <div class="chips"><span class="chip">${esc(m.estado)}</span><span class="chip">${esc(m.categoria)}</span>${m.tipoVendedor === 'aliado' ? '<span class="chip sun">Tienda aliada</span>' : ''}</div>
        <p class="muted small">${esc(m.vendedor)}</p>
        ${m.mine ? `<button class="btn btn-sm danger" data-act="borrar-item" data-id="${m.id}">Quitar publicación</button>` : `<button class="btn btn-primary btn-sm" data-act="interesa" data-id="${m.id}">Me interesa</button>`}
      </div></div>`).join('')}</div>` : '<div class="empty panel soft">No hay muebles en esta categoría todavía.</div>';
  }
  VIEWS.muebles = function () {
    const cats = ['', 'Recámara', 'Estudio', 'Cocina', 'Sala', 'Otros'];
    const form = isAdult() ? `<form class="form" data-form="mueble">
        <label class="field"><span>Qué vendes</span><input class="input" name="titulo" required maxlength="80" placeholder="Ej. Escritorio blanco"></label>
        <div class="f-row"><label class="field"><span>Precio</span><input class="input" name="precio" type="number" min="0" step="10" required inputmode="numeric"></label>
        <label class="field"><span>Categoría</span><select class="input" name="categoria">${cats.slice(1).map((c) => `<option>${c}</option>`).join('')}</select></label>
        <label class="field"><span>Estado</span><select class="input" name="estado"><option>Como nuevo</option><option>Buen estado</option><option>Con detalles</option></select></label></div>
        <button class="btn btn-primary" type="submit" style="align-self:flex-start">Publicar</button></form>` : needAdult();
    return `<div class="wrap">${head('Muebles', 'Lo que dejan los que se gradúan, a precio de estudiante. Y ofertas de tiendas aliadas.')}
      <div class="stack section-tight" style="padding-top:8px">
        <div class="row between">
          <div class="chips" role="group" aria-label="Categorías">${cats.map((c) => `<button class="filter-chip ${CAT === c ? 'on' : ''}" data-act="cat" data-cat="${c}">${c || 'Todo'}</button>`).join('')}</div>
        </div>
        <details class="panel"><summary style="cursor:pointer;font-weight:600">${ic('plus', 16, 'style="display:inline;vertical-align:-3px"')} Vender un mueble</summary><div style="margin-top:16px">${form}</div></details>
        <div class="panel sun small">¿Necesitas moverlo? Pronto podrás pedir flete con nuestros aliados desde aquí.</div>
        <div id="lista-muebles">${listaMuebles()}</div>
      </div></div>`;
  };

  /* ---------- Comunidad ---------- */
  let TAG = '';
  const TAGS = ['Presupuesto', 'Roomies', 'Muebles', 'Caseros', 'Admisión', 'Becas', 'Zonas'];
  function postHTML(p, open) {
    const liked = !!S.liked[p.id];
    return `<article class="post" id="post-${p.id}">
      <div class="post-head"><span class="avatar">${initial(p.autor)}</span><div class="stack" style="gap:0;flex:1"><b>${esc(p.autor)}</b><span class="muted small">${esc(p.escuela)}${p.mine ? ' · Tú' : ''}</span></div><span class="chip blue">${esc(p.tag)}</span></div>
      <h3 class="h-md" style="font-size:20px;line-height:1.25">${esc(p.titulo)}</h3>
      <p style="white-space:pre-line">${esc(p.texto)}</p>
      <div class="post-actions">
        <button class="icon-btn ${liked ? 'on' : ''}" data-act="like" data-id="${p.id}" aria-pressed="${liked}">${ic('heart', 18, liked ? 'style="fill:currentColor"' : '')} ${p.likes + (liked ? 1 : 0)}</button>
        <button class="icon-btn" data-act="comentarios" data-id="${p.id}" aria-expanded="${!!open}">${ic('chat', 18)} ${p.comentarios.length} comentarios</button>
        <button class="icon-btn" data-act="reportar" style="margin-left:auto">${ic('flag', 16)} Reportar</button>
      </div>
      <div class="comments" id="com-${p.id}" ${open ? '' : 'hidden'}>
        ${p.comentarios.map((c) => `<div class="comment"><b>${esc(c.autor)}</b><p>${esc(c.texto)}</p></div>`).join('') || '<p class="muted small">Sin comentarios todavía.</p>'}
        ${isVerified() ? `<form class="inline-form" data-form="comentario" data-id="${p.id}"><input class="input" name="texto" required maxlength="400" placeholder="Escribe un comentario" aria-label="Comentario"><button class="btn btn-primary" type="submit" aria-label="Enviar">${ic('send', 18)}</button></form>` : '<a class="small" href="#/registro">Verifícate para comentar</a>'}
      </div>
    </article>`;
  }
  function listaPosts(openId) {
    const list = S.posts.filter((p) => !TAG || p.tag === TAG);
    return list.length ? list.map((p) => postHTML(p, p.id === openId)).join('') : '<div class="empty panel soft">Nadie ha escrito de este tema. ¡Sé el primero!</div>';
  }
  VIEWS.comunidad = function (p, q) {
    TAG = '';
    const nuevo = isVerified() ? `<form class="panel form" data-form="post">
        <div class="row" style="gap:12px"><span class="avatar">${initial(displayName())}</span><b>Comparte tu experiencia</b></div>
        <input class="input" name="titulo" required maxlength="120" placeholder="Título: ej. Lo que aprendí en mi primer depa" aria-label="Título">
        <textarea class="input" name="texto" required maxlength="2000" placeholder="Cuenta lo que te hubiera gustado saber antes…" aria-label="Texto"></textarea>
        <div class="row between"><select class="input" name="tag" style="max-width:220px" aria-label="Tema">${TAGS.map((t) => `<option>${t}</option>`).join('')}</select><button class="btn btn-primary" type="submit">Publicar</button></div>
      </form>` : `<div class="panel soft row between"><p class="muted" style="flex:1 1 300px">Puedes leer todo. Para publicar y comentar, verifícate como estudiante.</p><a class="btn btn-dark" href="#/registro">Verificarme</a></div>`;
    return `<div class="wrap">${head('Comunidad', 'Experiencias reales de estudiantes que ya se independizaron. Para que no empieces de cero.')}
      <div class="layout section-tight" style="padding-top:8px">
        <div class="content stack">
          ${nuevo}
          <div class="chips" role="group" aria-label="Temas"><button class="filter-chip on" data-act="tag" data-tag="">Todo</button>${TAGS.map((t) => `<button class="filter-chip" data-act="tag" data-tag="${t}">${t}</button>`).join('')}</div>
          <div class="stack" id="posts">${listaPosts(q.post)}</div>
        </div>
        <aside class="aside panel stack" style="gap:12px">
          <h2 class="h-md" style="font-size:18px">Reglas de la comunidad</h2>
          <ul class="muted small" style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px">
            <li>Habla con respeto. Nada de acoso ni discriminación.</li>
            <li>No compartas datos personales en publicaciones (dirección, teléfono).</li>
            <li>Las reseñas son de experiencias propias.</li>
            <li>Nada de spam ni ventas fuera de la sección Muebles.</li>
          </ul>
          <p class="small muted">Si algo no está bien, usa “Reportar”. Lo revisamos.</p>
        </aside>
      </div></div>`;
  };
  AFTER.comunidad = function (p, q) {
    if (q.post) { const el = document.getElementById('post-' + q.post); if (el) el.scrollIntoView({ block: 'start' }); }
  };

  /* ---------- Mi plan ---------- */
  function budgetResult(b) {
    const gastos = ['renta', 'servicios', 'comida', 'transporte', 'escuela', 'otros'].reduce((a, k) => a + (Number(b[k]) || 0), 0);
    const ingreso = Number(b.ingreso) || 0;
    const libre = ingreso - gastos;
    const rentaMax = Math.round(ingreso * 0.35 / 100) * 100;
    let msg;
    if (!ingreso) msg = 'Pon cuánto recibes al mes para ver tu resultado.';
    else if (libre < 0) msg = `Te faltan <b>${money(-libre)}</b> al mes. Busca un cuarto más barato, un roomie o un trabajo de medio tiempo.`;
    else if (libre < ingreso * 0.1) msg = `Te quedan <b>${money(libre)}</b>. Alcanza, pero sin colchón para emergencias.`;
    else msg = `Te quedan <b>${money(libre)}</b> al mes. Bien: aparta una parte para emergencias.`;
    return `<div class="stack" style="gap:10px">
      <div class="row between"><span class="muted">Gastos al mes</span><b>${money(gastos)}</b></div>
      <div class="row between"><span class="muted">Lo que te queda</span><b style="color:${libre < 0 ? 'var(--bad)' : 'var(--ok)'}">${money(libre)}</b></div>
      ${ingreso ? `<div class="row between"><span class="muted">Renta recomendada (máx. ~35%)</span><b>${money(rentaMax)}</b></div>` : ''}
      <p class="panel soft small">${msg}</p>
      ${ingreso ? `<a class="btn btn-sm" href="#/cuartos?max=${rentaMax}" style="align-self:flex-start">Ver cuartos hasta ${money(rentaMax)}</a>` : ''}
    </div>`;
  }
  VIEWS.plan = function () {
    const total = D.checklist.reduce((a, g) => a + g.items.length, 0);
    const done = D.checklist.reduce((a, g) => a + g.items.filter((i) => S.checklist[i.id]).length, 0);
    const b = S.budget || { ingreso: '', renta: '', servicios: '', comida: '', transporte: '', escuela: '', otros: '' };
    const f = (k, l, ph) => `<label class="field"><span>${l}</span><input class="input" type="number" min="0" step="50" inputmode="numeric" name="${k}" value="${esc(b[k])}" placeholder="${ph}"></label>`;
    return `<div class="wrap">${head('Mi plan para independizarme', 'Paso a paso, desde el examen de admisión hasta tu primer mes viviendo solo.')}
      <div class="grid-2 section-tight" style="padding-top:8px;align-items:start">
        <section class="panel stack" aria-labelledby="t-check">
          <div class="row between"><h2 class="h-md" id="t-check">Checklist para mudarte</h2><b id="pct">${Math.round(done / total * 100)}%</b></div>
          <div class="progress" aria-hidden="true"><i id="bar" style="width:${done / total * 100}%"></i></div>
          ${D.checklist.map((g) => `<div class="stack" style="gap:6px"><h3 style="font-size:16px;margin-top:8px">${g.grupo}</h3>${g.items.map((i) => `<label class="check"><input type="checkbox" data-check="${i.id}" ${S.checklist[i.id] ? 'checked' : ''}> ${esc(i.t)}</label>`).join('')}</div>`).join('')}
        </section>
        <div class="stack">
          <section class="panel stack" aria-labelledby="t-bud">
            <h2 class="h-md" id="t-bud">¿Me alcanza para vivir solo?</h2>
            <form class="form" data-live="presupuesto">
              ${f('ingreso', 'Lo que recibes al mes (beca, trabajo, apoyo)', 'Ej. 8000')}
              <div class="f-row">${f('renta', 'Renta', 'Ej. 3000')}${f('servicios', 'Luz, agua, gas, internet', 'Ej. 500')}</div>
              <div class="f-row">${f('comida', 'Comida', 'Ej. 2000')}${f('transporte', 'Transporte', 'Ej. 800')}</div>
              <div class="f-row">${f('escuela', 'Escuela (copias, material)', 'Ej. 400')}${f('otros', 'Otros', 'Ej. 500')}</div>
            </form>
            <div id="bud-res">${budgetResult(b)}</div>
          </section>
          <section class="panel stack" style="gap:10px">
            <h2 class="h-md">Si aún no entras a la uni</h2>
            <ul class="muted" style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:8px">
              <li>Revisa la <b>convocatoria oficial</b> de cada escuela: fechas, guía y costo del examen cambian cada año.</li>
              <li>Haz un examen de práctica por semana y repasa lo que fallas, no lo que ya sabes.</li>
              <li>Busca <b>becas</b> federales, de tu estado y de la propia escuela. Muchas abren al inicio del semestre.</li>
              <li>Pregunta en la comunidad: otros estudiantes comparten sus guías y experiencias.</li>
            </ul>
            <a class="btn btn-sm" href="#/comunidad" style="align-self:flex-start">Ver guías de admisión</a>
          </section>
        </div>
      </div></div>`;
  };

  /* ---------- Mensajes ---------- */
  function openChat(key, name, context) {
    if (!S.chats[key]) S.chats[key] = { name, context, msgs: [], replied: false };
    save();
    location.hash = '#/mensajes/' + key;
  }
  VIEWS.mensajes = function (p) {
    const lock = needAdult();
    if (lock) return `<div class="wrap">${head('Mensajes')}${lock}</div>`;
    const keys = Object.keys(S.chats);
    if (!keys.length) return `<div class="wrap">${head('Mensajes')}<div class="empty panel soft stack" style="align-items:center">${ic('chat', 32)}<p>Aún no tienes conversaciones. Escríbele a un arrendador, a un roomie o a quien vende un mueble.</p><div class="row" style="justify-content:center"><a class="btn" href="#/cuartos">Ver cuartos</a><a class="btn" href="#/roomies">Ver roomies</a></div></div></div>`;
    const cur = S.chats[p[0]] ? p[0] : keys[0];
    const c = S.chats[cur];
    return `<div class="wrap">${head('Mensajes')}
      <div class="chat section-tight" style="padding-top:8px">
        <nav class="chat-list" aria-label="Conversaciones">${keys.map((k) => `<a class="chat-item ${k === cur ? 'on' : ''}" href="#/mensajes/${k}"><span class="avatar">${initial(S.chats[k].name)}</span><span class="stack" style="gap:0;min-width:0"><b>${esc(S.chats[k].name)}</b><span class="muted small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(S.chats[k].context)}</span></span></a>`).join('')}</nav>
        <section class="chat-main" aria-label="Conversación con ${esc(c.name)}">
          <div class="chat-top"><span class="avatar">${initial(c.name)}</span><div class="stack" style="gap:0;flex:1"><b>${esc(c.name)}</b><span class="muted small">${esc(c.context)}</span></div><button class="icon-btn" data-act="reportar">${ic('flag', 16)} Reportar</button></div>
          <div class="msgs" id="msgs">
            <p class="muted small" style="text-align:center">Por tu seguridad: no envíes dinero antes de ver el lugar y firmar un contrato.</p>
            ${c.msgs.map((m) => `<div class="msg ${m.me ? 'me' : ''}">${esc(m.t)}</div>`).join('')}
          </div>
          <form class="chat-form" data-form="msg" data-id="${esc(cur)}"><input class="input" name="t" required maxlength="1000" autocomplete="off" placeholder="Escribe un mensaje" aria-label="Mensaje"><button class="btn btn-primary" type="submit" aria-label="Enviar">${ic('send', 18)}</button></form>
        </section>
      </div></div>`;
  };
  AFTER.mensajes = function () { const m = $('#msgs'); if (m) m.scrollTop = m.scrollHeight; };

  /* ---------- Registro / verificación ---------- */
  const PERSONAL = ['gmail.com', 'hotmail.com', 'hotmail.es', 'outlook.com', 'outlook.es', 'live.com', 'live.com.mx', 'yahoo.com', 'yahoo.com.mx', 'icloud.com', 'me.com', 'aol.com', 'protonmail.com', 'proton.me', 'gmx.com'];
  let REG = { step: 1, d: {}, err: '' };
  VIEWS.registro = function (p, q) {
    if (isVerified()) { setTimeout(() => { location.hash = '#/perfil'; }, 0); return ''; }
    const st = REG.step;
    const bar = `<div class="stepper" aria-label="Paso ${st} de 3"><i class="on"></i><i class="${st >= 2 ? 'on' : ''}"></i><i class="${st >= 3 ? 'on' : ''}"></i></div>`;
    const err = REG.err ? `<p class="error" role="alert">${esc(REG.err)}</p>` : '';
    const d = REG.d;
    let body = '';
    if (st === 1) {
      body = `<form class="form" data-form="reg1">
        <h2 class="h-md">Tus datos</h2>
        ${q.login ? '<p class="panel soft small">En esta demo no hay cuentas en servidor: tu sesión vive en este navegador. Si ya te verificaste aquí, entrarás directo.</p>' : ''}
        <div class="f-row">
          <label class="field"><span>Nombre completo</span><input class="input" name="nombre" required maxlength="80" autocomplete="name" value="${esc(d.nombre)}"></label>
          <label class="field"><span>Cómo te verán en la comunidad</span><input class="input" name="alias" maxlength="30" value="${esc(d.alias)}" placeholder="Ej. Cris A."><small>Opcional. Si lo dejas vacío usamos tu nombre e inicial.</small></label>
        </div>
        <div class="f-row">
          <label class="field"><span>Fecha de nacimiento</span><input class="input" type="date" name="dob" required value="${esc(d.dob)}"></label>
          <label class="field"><span>Nivel</span><select class="input" name="nivel"><option value="prepa" ${d.nivel === 'prepa' ? 'selected' : ''}>Preparatoria</option><option value="uni" ${!d.nivel || d.nivel === 'uni' ? 'selected' : ''}>Universidad</option><option value="egresado" ${d.nivel === 'egresado' ? 'selected' : ''}>Recién egresado (menos de 2 años)</option></select></label>
        </div>
        <div class="f-row">
          <label class="field"><span>Escuela</span><select class="input" name="escuela" required>${escuelaOptions(d.escuela, 'Elige tu escuela')}</select></label>
          <label class="field"><span>Matrícula o número de cuenta</span><input class="input" name="matricula" required maxlength="20" value="${esc(d.matricula)}" inputmode="numeric"></label>
        </div>
        <label class="check"><input type="checkbox" name="acepto" required> Acepto el <a href="#/privacidad" target="_blank">aviso de privacidad</a> y las reglas de la comunidad.</label>
        ${err}
        <button class="btn btn-primary btn-lg" type="submit" style="align-self:flex-start">Continuar ${ic('arrow', 18)}</button>
      </form>`;
    } else if (st === 2) {
      const minor = age(d.dob) < 18;
      body = `<form class="form" data-form="reg2">
        <h2 class="h-md">¿Cómo comprobamos que estudias?</h2>
        ${minor ? '<p class="panel sun small">Como eres menor de 18, tendrás acceso a la comunidad y a tu plan. Mensajes privados, roomies y compraventa se abren solos cuando cumplas 18.</p>' : ''}
        <label class="radio-card"><input type="radio" name="metodo" value="correo" ${d.metodo !== 'credencial' ? 'checked' : ''}><span class="stack" style="gap:2px"><b>Correo institucional</b><span class="muted small">El más rápido. Te mandamos un código.</span></span></label>
        <label class="field"><span>Tu correo de la escuela</span><input class="input" type="email" name="email" value="${esc(d.email)}" placeholder="tu.nombre@alumno.tuescuela.mx" autocomplete="email"><small>No sirven Gmail, Hotmail, Outlook ni Yahoo personales.</small></label>
        <label class="radio-card"><input type="radio" name="metodo" value="credencial" ${d.metodo === 'credencial' ? 'checked' : ''}><span class="stack" style="gap:2px"><b>Credencial + selfie</b><span class="muted small">Si tu escuela no te da correo. La revisamos en menos de 48 h.</span></span></label>
        <div class="f-row">
          <label class="field"><span>Foto de tu credencial vigente</span><input class="input" type="file" name="credencial" accept="image/*"></label>
          <label class="field"><span>Selfie sosteniendo la credencial</span><input class="input" type="file" name="selfie" accept="image/*" capture="user"></label>
        </div>
        <p class="muted small">En esta demo las fotos no se suben a ningún lado.</p>
        ${err}
        <div class="row"><button class="btn" type="button" data-act="reg-back">${ic('back', 18)} Atrás</button><button class="btn btn-primary btn-lg" type="submit">Continuar ${ic('arrow', 18)}</button></div>
      </form>`;
    } else {
      body = `<form class="form" data-form="reg3">
        <h2 class="h-md">${d.metodo === 'correo' ? 'Escribe el código que te mandamos' : 'Tu credencial está en revisión'}</h2>
        <p class="muted">${d.metodo === 'correo' ? `Lo enviamos a <b>${esc(d.email)}</b>.` : 'Normalmente tarda menos de 48 horas.'}</p>
        <div class="panel soft stack" style="gap:8px"><span class="small muted">Código de demostración (en la versión real llega a tu correo o te avisamos al aprobarte):</span><span class="code-box">${REG.code}</span></div>
        <label class="field"><span>Código de 6 dígitos</span><input class="input" name="code" required inputmode="numeric" maxlength="6" autocomplete="one-time-code" style="max-width:220px;font-size:22px;letter-spacing:4px"></label>
        ${err}
        <div class="row"><button class="btn" type="button" data-act="reg-back">${ic('back', 18)} Atrás</button><button class="btn btn-primary btn-lg" type="submit">Verificarme</button></div>
      </form>`;
    }
    return `<div class="wrap section-tight" style="max-width:820px;padding-top:40px">
      <div class="stack"><span class="chip blue" style="align-self:flex-start">${ic('shield', 16)} Verificación de estudiante</span>
      <h1 class="h-lg">Entra a Nestout</h1><p class="lead">Solo estudiantes reales. Así todos están más seguros.</p>${bar}
      <div class="panel" style="margin-top:8px">${body}</div></div></div>`;
  };

  /* ---------- Perfil ---------- */
  function semestreVence() {
    const n = new Date();
    return n.getMonth() < 6 ? `${n.getFullYear()}-07-31` : `${n.getFullYear() + 1}-01-31`;
  }
  VIEWS.perfil = function () {
    if (!isVerified()) return `<div class="wrap">${head('Mi perfil')}${needVerified()}</div>`;
    const u = S.user;
    const adult = isAdult();
    const badge = !adult ? '<span class="chip sun">Prepa · comunidad</span>' : u.nivel === 'egresado' ? `<span class="chip ok">${ic('shield', 14)} Recién egresado</span>` : `<span class="chip ok">${ic('shield', 14)} Estudiante verificado</span>`;
    const perm = (t, ok) => `<div class="perm"><span>${t}</span>${ok ? `<span class="yes">${ic('check', 16)} Activo</span>` : `<span class="no">${ic('lock', 16)} Al cumplir 18</span>`}</div>`;
    const saved = D.cuartos.filter((c) => S.saved.includes(c.id));
    return `<div class="wrap section-tight" style="padding-top:40px">
      <div class="grid-2" style="align-items:start">
        <div class="stack">
          <div class="panel row" style="gap:18px">
            <span class="avatar lg">${initial(displayName())}</span>
            <div class="stack" style="gap:6px;flex:1;align-items:flex-start"><h1 class="h-md" style="font-size:26px">${esc(u.nombre)}</h1><span class="muted">${esc(u.escuela)} · ${u.nivel === 'prepa' ? 'Preparatoria' : u.nivel === 'egresado' ? 'Egresado' : 'Universidad'}</span>${badge}</div>
          </div>
          <div class="panel">
            <h2 class="h-md" style="margin-bottom:8px">Qué puedes usar</h2>
            ${perm('Comunidad: leer, publicar y comentar', true)}${perm('Mi plan y calculadora', true)}${perm('Ver cuartos y reseñas', true)}
            ${perm('Mensajes privados', adult)}${perm('Roomies', adult)}${perm('Comprar y vender muebles', adult)}
          </div>
          <div class="panel small muted stack" style="gap:6px">
            <span>Verificado por: <b>${u.metodo === 'correo' ? 'correo institucional' : 'credencial y selfie'}</b></span>
            <span>Tu verificación se renueva el <b>${new Date(u.vence + 'T00:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}</b></span>
          </div>
        </div>
        <div class="stack">
          <div class="panel stack" style="gap:12px">
            <h2 class="h-md">Cuartos guardados</h2>
            ${saved.length ? saved.map((c) => `<a class="chat-item" href="#/cuarto/${c.id}"><span class="avatar" style="background:hsl(${c.hue} 70% 88%)">${ic('bed', 16)}</span><span class="stack" style="gap:0;flex:1"><b>${esc(c.titulo)}</b><span class="muted small">${money(c.precio)}/mes · ${esc(c.zona)}</span></span></a>`).join('') : '<p class="muted">Aún no guardas ninguno.</p>'}
          </div>
          <div class="panel stack" style="gap:10px">
            <h2 class="h-md">Cuenta</h2>
            <div class="row"><button class="btn" data-act="logout">Cerrar sesión</button><button class="btn danger" data-act="wipe">Borrar todos mis datos</button></div>
            <p class="muted small">Cerrar sesión te saca en este navegador. Borrar elimina tu perfil, mensajes, publicaciones y avances.</p>
          </div>
        </div>
      </div></div>`;
  };

  /* ---------- Aliados (lado de negocio) ---------- */
  VIEWS.aliados = function () {
    const box = (i, t, d) => `<div class="module"><span class="ico">${ic(i, 24)}</span><h3 class="h-md">${t}</h3><p class="muted">${d}</p></div>`;
    return `<div class="wrap">${head('Para arrendadores y aliados', 'Nestout es gratis para estudiantes. Lo sostienen los negocios que quieren llegar a ellos.')}
      <section class="section-tight" style="padding-top:8px">
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">
          ${box('home', 'Arrendadores', 'Publica tus cuartos gratis. Con la insignia de arrendador verificado y los anuncios destacados, llegas primero a estudiantes de la escuela de al lado.')}
          ${box('map', 'Escuelas y cursos', 'Universidades privadas y cursos de preparación para el examen: aparece en “Mi plan” frente a aspirantes que están decidiendo dónde estudiar.')}
          ${box('sofa', 'Mueblerías y fletes', 'Ofertas para quien se está mudando, y servicio de flete para los muebles que se venden entre estudiantes.')}
          ${box('store', 'Marcas', 'Descuentos para un público 100% estudiante y verificado: tecnología, internet, comida, transporte.')}
          ${box('shield', 'Pólizas jurídicas', 'Para estudiantes sin aval. Te mandamos clientes listos para rentar.')}
          ${box('users', 'Empleo', 'Publica trabajos de medio tiempo con horarios compatibles con la escuela.')}
        </div>
      </section>
      <section class="section-tight">
        <form class="panel form" data-form="aliado" style="max-width:720px">
          <h2 class="h-md">Quiero ser aliado</h2>
          <div class="f-row"><label class="field"><span>Nombre o negocio</span><input class="input" name="nombre" required maxlength="80"></label>
          <label class="field"><span>Tipo</span><select class="input" name="tipo"><option>Arrendador</option><option>Escuela o curso</option><option>Mueblería o flete</option><option>Marca</option><option>Póliza jurídica</option><option>Empleo</option></select></label></div>
          <div class="f-row"><label class="field"><span>Correo o WhatsApp</span><input class="input" name="contacto" required maxlength="80"></label>
          <label class="field"><span>Zona</span><input class="input" name="zona" maxlength="60" placeholder="Ej. Cuautitlán Izcalli"></label></div>
          <button class="btn btn-primary" type="submit" style="align-self:flex-start">Enviar</button>
          <p class="muted small">Demo: este formulario aún no envía nada. Conéctalo a un servicio como Formspree o a tu correo (ver README).</p>
        </form>
      </section></div>`;
  };

  /* ---------- Aviso de privacidad (borrador) ---------- */
  VIEWS.privacidad = function () {
    return `<div class="wrap section-tight" style="padding-top:40px"><div class="prose">
      <h1 class="h-lg">Aviso de privacidad</h1>
      <p class="panel sun small"><b>Borrador.</b> Antes de lanzar, pide a un abogado que lo revise y complete los datos entre corchetes conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares.</p>
      <h2>Quién es responsable</h2><p>[NOMBRE DEL RESPONSABLE], con domicilio en [DOMICILIO] y correo [CORREO DE CONTACTO], es responsable del tratamiento de tus datos personales en Nestout.</p>
      <h2>Qué datos usamos</h2><ul><li>Nombre, fecha de nacimiento y escuela.</li><li>Matrícula o número de cuenta y correo institucional.</li><li>Foto de credencial y selfie, solo para verificar que estudias.</li><li>Lo que publicas en la comunidad y tus mensajes.</li></ul>
      <h2>Para qué</h2><ul><li>Verificar que eres estudiante y tu edad.</li><li>Darte acceso a las funciones que te corresponden.</li><li>Mantener la comunidad segura y atender reportes.</li></ul>
      <p>Las fotos de credencial y selfie se borran al terminar la verificación. No vendemos tus datos. Con aliados solo compartimos datos cuando tú lo pides (por ejemplo, al contactar a un arrendador).</p>
      <h2>Tus derechos</h2><p>Puedes acceder, corregir, cancelar u oponerte al uso de tus datos escribiendo a [CORREO DE CONTACTO]. También puedes borrar todo desde tu perfil.</p>
      <h2>Menores de edad</h2><p>Los estudiantes menores de 18 años no pueden enviar ni recibir mensajes privados, buscar roomies ni comprar o vender a otros usuarios.</p>
    </div></div>`;
  };

  VIEWS._404 = function () {
    return `<div class="wrap"><div class="lock"><h1 class="h-md">No encontramos esta página</h1><a class="btn btn-primary" href="#/">Ir al inicio</a></div></div>`;
  };

  /* ---------- Acciones (clics) ---------- */
  const ACTS = {
    'menu': (el) => { const n = $('#nav'); const o = n.classList.toggle('open'); el.setAttribute('aria-expanded', o); },
    'banner': () => { S.banner = false; save(); $('#demo-banner').hidden = true; },
    'close-modal': () => closeModal(),
    'guardar': (el) => {
      const id = el.dataset.id;
      S.saved = S.saved.includes(id) ? S.saved.filter((x) => x !== id) : S.saved.concat(id);
      save();
      el.innerHTML = ic('bookmark', 18) + (S.saved.includes(id) ? ' Guardado' : ' Guardar');
      toast(S.saved.includes(id) ? 'Guardado en tu perfil' : 'Quitado de guardados');
    },
    'contactar': (el) => {
      if (!guard('adult')) return;
      const c = D.cuartos.find((x) => x.id === el.dataset.id);
      openChat('cuarto-' + c.id, 'Arrendador · ' + c.zona, c.titulo + ' · ' + money(c.precio) + '/mes');
    },
    'roomie': (el) => {
      if (!guard('adult')) return;
      const r = D.roomies.find((x) => x.id === el.dataset.id);
      openChat('roomie-' + r.id, r.nombre, 'Roomie · ' + r.escuela);
    },
    'interesa': (el) => {
      if (!guard('adult')) return;
      const m = allItems().find((x) => x.id === el.dataset.id);
      openChat('mueble-' + m.id, m.vendedor, m.titulo + ' · ' + money(m.precio));
    },
    'borrar-item': (el) => { S.myItems = S.myItems.filter((x) => x.id !== el.dataset.id); save(); $('#lista-muebles').innerHTML = listaMuebles(); toast('Publicación quitada'); },
    'cat': (el) => {
      CAT = el.dataset.cat;
      document.querySelectorAll('[data-act="cat"]').forEach((b) => b.classList.toggle('on', b.dataset.cat === CAT));
      $('#lista-muebles').innerHTML = listaMuebles();
    },
    'tag': (el) => {
      TAG = el.dataset.tag;
      document.querySelectorAll('[data-act="tag"]').forEach((b) => b.classList.toggle('on', b.dataset.tag === TAG));
      $('#posts').innerHTML = listaPosts();
    },
    'like': (el) => {
      if (!guard('verified')) return;
      const id = el.dataset.id;
      S.liked[id] = !S.liked[id];
      save();
      const p = S.posts.find((x) => x.id === id);
      const on = S.liked[id];
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', on);
      el.innerHTML = ic('heart', 18, on ? 'style="fill:currentColor"' : '') + ' ' + (p.likes + (on ? 1 : 0));
    },
    'comentarios': (el) => {
      const box = $('#com-' + el.dataset.id);
      box.hidden = !box.hidden;
      el.setAttribute('aria-expanded', !box.hidden);
      if (!box.hidden) { const i = box.querySelector('input'); if (i) i.focus(); }
    },
    'reportar': () => toast('Gracias. Lo revisaremos pronto.'),
    'reg-back': () => { REG.step = Math.max(1, REG.step - 1); REG.err = ''; render(); },
    'logout': () => { S.user = null; save(); toast('Sesión cerrada'); location.hash = '#/'; },
    'wipe': (el) => {
      if (!el.dataset.sure) { el.dataset.sure = '1'; el.textContent = '¿Seguro? Toca otra vez para borrar'; return; }
      try { localStorage.removeItem(KEY); } catch (e) { /* nada */ }
      S = Object.assign(DEFAULTS(), { posts: JSON.parse(JSON.stringify(D.posts)) });
      REG = { step: 1, d: {}, err: '' };
      toast('Tus datos se borraron');
      location.hash = '#/';
    }
  };

  /* ---------- Formularios ---------- */
  const FORMS = {
    'buscar': (f, v) => {
      const qs = new URLSearchParams();
      if (v.escuela) qs.set('escuela', v.escuela);
      if (v.max) qs.set('max', v.max);
      location.hash = '#/cuartos' + (qs.toString() ? '?' + qs : '');
    },
    'resena': (f, v) => {
      const id = f.dataset.id;
      (S.reviews[id] = S.reviews[id] || []).push({ autor: displayName(), escuela: S.user.escuela, estrellas: Number(v.estrellas), texto: v.texto.trim() });
      save(); toast('¡Gracias por tu reseña!'); render();
    },
    'quiz': (f, v) => { S.quiz = v; save(); location.hash = '#/roomies'; if (parse().parts[0] === 'roomies' && !parse().q.test) render(); },
    'mueble': (f, v) => {
      S.myItems.unshift({ id: 'u' + uid(), titulo: v.titulo.trim(), precio: Number(v.precio), categoria: v.categoria, estado: v.estado, vendedor: displayName() + ' · ' + S.user.escuela, tipoVendedor: 'estudiante', mine: true });
      save(); f.reset(); f.closest('details').open = false; CAT = '';
      document.querySelectorAll('[data-act="cat"]').forEach((b) => b.classList.toggle('on', b.dataset.cat === ''));
      $('#lista-muebles').innerHTML = listaMuebles(); toast('¡Tu mueble ya está publicado!');
    },
    'post': (f, v) => {
      S.posts.unshift({ id: 'u' + uid(), autor: displayName(), escuela: S.user.escuela, tag: v.tag, titulo: v.titulo.trim(), texto: v.texto.trim(), likes: 0, comentarios: [], mine: true });
      save(); f.reset(); TAG = '';
      document.querySelectorAll('[data-act="tag"]').forEach((b) => b.classList.toggle('on', b.dataset.tag === ''));
      $('#posts').innerHTML = listaPosts(); toast('Publicado');
    },
    'comentario': (f, v) => {
      const p = S.posts.find((x) => x.id === f.dataset.id);
      p.comentarios.push({ autor: displayName(), texto: v.texto.trim() });
      save();
      const el = $('#post-' + p.id);
      el.outerHTML = postHTML(p, true);
      const inp = $('#com-' + p.id + ' input'); if (inp) inp.focus();
    },
    'msg': (f, v) => {
      const key = f.dataset.id, c = S.chats[key];
      if (!c || !v.t.trim()) return;
      c.msgs.push({ me: true, t: v.t.trim() });
      save(); render();
      if (!c.replied) {
        c.replied = true; save();
        setTimeout(() => {
          c.msgs.push({ me: false, t: 'Demo: ¡Hola! Gracias por escribir. En la versión real aquí te contestaría la persona.' });
          save();
          if (parse().parts[0] === 'mensajes') render();
        }, 1100);
      }
    },
    'reg1': (f, v) => {
      const a = age(v.dob);
      REG.err = '';
      if (!v.dob || a < 13 || a > 80) REG.err = 'Revisa tu fecha de nacimiento. Necesitas al menos 13 años.';
      else if (!v.escuela) REG.err = 'Elige tu escuela.';
      else if (v.nivel === 'uni' && a < 16) REG.err = 'Revisa tu nivel de estudios.';
      if (REG.err) return render();
      Object.assign(REG.d, { nombre: v.nombre.trim(), alias: v.alias.trim(), dob: v.dob, nivel: v.nivel, escuela: v.escuela, matricula: v.matricula.trim() });
      REG.step = 2; render();
    },
    'reg2': (f, v) => {
      REG.err = '';
      REG.d.metodo = v.metodo;
      if (v.metodo === 'correo') {
        const e = (v.email || '').trim().toLowerCase();
        const dom = e.split('@')[1] || '';
        REG.d.email = e;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) REG.err = 'Escribe un correo válido.';
        else if (PERSONAL.includes(dom)) REG.err = 'Ese es un correo personal. Usa el que te dio tu escuela, o elige credencial + selfie.';
      } else {
        if (!f.credencial.files.length || !f.selfie.files.length) REG.err = 'Sube la foto de tu credencial y tu selfie.';
      }
      if (REG.err) return render();
      REG.code = String(Math.floor(100000 + Math.random() * 900000));
      REG.step = 3; render();
    },
    'reg3': (f, v) => {
      if ((v.code || '').trim() !== REG.code) { REG.err = 'El código no coincide. Revísalo e inténtalo otra vez.'; return render(); }
      const d = REG.d;
      S.user = { nombre: d.nombre, alias: d.alias, dob: d.dob, nivel: d.nivel, escuela: d.escuela, matricula: d.matricula, metodo: d.metodo, email: d.metodo === 'correo' ? d.email : '', verified: true, verifiedAt: new Date().toISOString(), vence: semestreVence() };
      REG = { step: 1, d: {}, err: '' };
      save();
      toast(isAdult() ? '¡Listo! Ya eres estudiante verificado.' : '¡Listo! Ya puedes usar la comunidad y tu plan.');
      location.hash = '#/perfil';
    },
    'aliado': (f) => { f.reset(); toast('¡Gracias! Te contactaremos pronto (demo).'); }
  };

  /* ---------- Formularios en vivo ---------- */
  const LIVE = {
    'filtros': (f) => {
      const v = new FormData(f);
      FILTRO = { escuela: v.get('escuela'), max: v.get('max'), tipo: v.get('tipo'), amueblado: v.get('amueblado'), sinAval: v.get('sinAval'), verificado: v.get('verificado') };
      $('#lista').innerHTML = listaCuartos();
    },
    'presupuesto': (f) => {
      const b = {};
      new FormData(f).forEach((val, k) => { b[k] = val; });
      S.budget = b; save();
      $('#bud-res').innerHTML = budgetResult(b);
    }
  };

  /* ---------- Eventos globales ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && ACTS[el.dataset.act]) {
      if (el.tagName === 'A') { ACTS[el.dataset.act](el); return; }
      e.preventDefault(); ACTS[el.dataset.act](el); return;
    }
    if (e.target.id === 'modal') closeModal();
    if (e.target.closest('#nav a')) { const n = $('#nav'); if (n) n.classList.remove('open'); }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('form');
    if (!f) return;
    e.preventDefault();
    const fn = FORMS[f.dataset.form];
    if (!fn) return;
    const v = {};
    new FormData(f).forEach((val, k) => { if (typeof val === 'string') v[k] = val; });
    fn(f, v);
  });
  document.addEventListener('input', (e) => {
    const f = e.target.closest('form[data-live]');
    if (f && LIVE[f.dataset.live]) LIVE[f.dataset.live](f);
  });
  document.addEventListener('change', (e) => {
    const lf = e.target.closest && e.target.closest('form[data-live]');
    if (lf && e.target.type === 'checkbox' && LIVE[lf.dataset.live]) LIVE[lf.dataset.live](lf);
    const id = e.target.dataset && e.target.dataset.check;
    if (!id) return;
    S.checklist[id] = e.target.checked; save();
    const total = D.checklist.reduce((a, g) => a + g.items.length, 0);
    const done = Object.keys(S.checklist).filter((k) => S.checklist[k]).length;
    $('#bar').style.width = (done / total * 100) + '%';
    $('#pct').textContent = Math.round(done / total * 100) + '%';
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

  window.addEventListener('hashchange', render);
  $('#footer-logo').innerHTML = ic('logo', 20, 'stroke-width="2.4"');
  $('#year').textContent = new Date().getFullYear();
  render();
})();
