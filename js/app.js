/* Nestout — aplicación conectada a Supabase (funciona en GitHub Pages, sin compilación). */
(function () {
  'use strict';

  const D = window.NESTOUT_DATA;
  const C = window.NESTOUT_CONFIG || {};
  const LKEY = 'nestout_local_v2';
  const main = document.getElementById('main');

  /* ---------- Estado local (solo cosas personales que no necesitan servidor) ---------- */
  function loadLocal() { try { return JSON.parse(localStorage.getItem(LKEY)) || {}; } catch (e) { return {}; } }
  let L = Object.assign({ checklist: {}, budget: null, banner: true, saved: [] }, loadLocal());
  function saveLocal() { try { localStorage.setItem(LKEY, JSON.stringify(L)); } catch (e) { /* sin almacenamiento */ } }

  /* ---------- Supabase ---------- */
  const READY = !!(C.url && C.key && window.supabase);
  const sb = READY ? window.supabase.createClient(C.url, C.key, {
    auth: { flowType: 'implicit', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true }
  }) : null;
  let SESSION = null;
  let ME = null;

  /* ---------- Utilidades ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => '$' + Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: 0 });
  const initial = (s) => esc((s || '?').trim().charAt(0).toUpperCase());
  const today = () => new Date().toISOString().slice(0, 10);
  const fecha = (d) => new Date(d).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
  function age(dob) {
    if (!dob) return 0;
    const b = new Date(dob + 'T00:00:00'), n = new Date();
    let a = n.getFullYear() - b.getFullYear();
    const m = n.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && n.getDate() < b.getDate())) a--;
    return a;
  }
  const PERSONAL = ['gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.es', 'hotmail.com.mx', 'outlook.com', 'outlook.es', 'live.com', 'live.com.mx', 'msn.com', 'yahoo.com', 'yahoo.com.mx', 'yahoo.es', 'icloud.com', 'me.com', 'aol.com', 'protonmail.com', 'proton.me', 'gmx.com', 'mail.com', 'prodigy.net.mx'];
  const esPersonal = (email) => PERSONAL.includes(String(email || '').split('@')[1] || '');

  const isVerified = () => !!(ME && ME.estado === 'verificado' && (!ME.vence || ME.vence >= today()));
  const isAdult = () => isVerified() && age(ME.dob) >= 18;
  const isAdmin = () => !!(ME && ME.is_admin);
  const displayName = () => {
    if (!ME) return SESSION ? SESSION.user.email.split('@')[0] : '';
    if (ME.alias) return ME.alias;
    const p = ME.nombre.trim().split(/\s+/);
    return p[0] + (p[1] ? ' ' + p[1].charAt(0) + '.' : '');
  };

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 3200);
  }
  function friendly(err) {
    const m = (err && (err.message || err.error_description)) || String(err || '');
    if (/row-level security|42501|permission|not authorized|no disponible/i.test(m)) return 'No tienes permiso para hacer eso con esta cuenta.';
    if (/duplicate key|unique/i.test(m)) return 'Eso ya existe.';
    if (/rate limit|too many/i.test(m)) return 'Demasiados intentos. Espera unos minutos y vuelve a intentar.';
    if (/Email address not authorized/i.test(m)) return 'Todavía no podemos enviar correos a esa dirección (estamos configurando el servicio de correo).';
    if (/fetch|network/i.test(m)) return 'Sin conexión. Revisa tu internet.';
    return m || 'Algo salió mal. Intenta de nuevo.';
  }
  function fail(err) { console.error(err); toast(friendly(err)); }
  async function q(promise) { const r = await promise; if (r.error) throw r.error; return r.data; }

  /* Nombres públicos (con caché) */
  const NAMES = {};
  async function names(ids) {
    const need = [...new Set(ids)].filter((id) => id && !(id in NAMES));
    if (need.length) {
      const data = await q(sb.rpc('nombres_publicos', { p_ids: need }));
      data.forEach((p) => { NAMES[p.id] = p; });
      need.forEach((id) => { if (!NAMES[id]) NAMES[id] = { nombre_publico: 'Estudiante', escuela: '' }; });
    }
    return NAMES;
  }

  /* ---------- Iconos ---------- */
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
    store: ['M3 9l2-5h14l2 5', 'M4 9v11h16V9', 'M3 9h18'],
    arrow: ['M5 12h14M13 6l6 6-6 6'],
    back: ['M19 12H5M11 6l-6 6 6 6'],
    mail: ['r:3,5,18,14,2', 'M3 7l9 6 9-6'],
    trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13'],
    eye: ['M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z', 'c:12,12,3'],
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
    if (ME && ME.estado === 'pendiente') return lockBox('Tu verificación está en revisión', 'Revisamos tu credencial en menos de 48 horas. Mientras, puedes leer la comunidad y usar tu plan.', '<a class="btn" href="#/perfil" data-act="close-modal">Ver mi perfil</a>');
    if (ME && ME.estado === 'rechazado') return lockBox('No pudimos verificarte', 'Revisa tu perfil para volver a enviar tu credencial.', '<a class="btn btn-primary" href="#/perfil" data-act="close-modal">Ir a mi perfil</a>');
    if (ME && ME.estado === 'verificado') return lockBox('Tu verificación venció', 'Renuévala desde tu perfil. Tarda un minuto.', '<a class="btn btn-primary" href="#/perfil" data-act="close-modal">Renovar</a>');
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
    const f = m.querySelector('a,button,input');
    if (f) f.focus();
  }
  function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }

  /* ---------- Barra superior ---------- */
  function renderTop(route) {
    const links = [['cuartos', 'Cuartos'], ['roomies', 'Roomies'], ['muebles', 'Muebles'], ['comunidad', 'Comunidad'], ['plan', 'Mi plan']];
    const active = route === 'cuarto' ? 'cuartos' : route;
    let right;
    if (SESSION) {
      right = (isAdult() ? `<a class="link ${active === 'mensajes' ? 'active' : ''}" href="#/mensajes">Mensajes</a>` : '') +
        (isAdmin() ? `<a class="link ${active === 'admin' ? 'active' : ''}" href="#/admin">Admin</a>` : '') +
        `<a class="user-chip" href="#/perfil"><span class="avatar">${initial(displayName())}</span>${esc(displayName())}</a>`;
    } else {
      right = '<a class="btn btn-ghost" href="#/registro">Iniciar sesión</a><a class="btn btn-dark" href="#/registro">Verifícate gratis</a>';
    }
    $('#topbar').innerHTML = `
      <a class="logo" href="#/" aria-label="Nestout, inicio"><span class="logo-mark">${ic('logo', 20, 'stroke-width="2.4"')}</span>Nestout</a>
      <button class="menu-btn" data-act="menu" aria-label="Abrir menú" aria-expanded="false">${ic('menu')}</button>
      <nav class="nav" id="nav" aria-label="Principal">
        ${links.map(([k, t]) => `<a class="link ${active === k ? 'active' : ''}" href="#/${k}">${t}</a>`).join('')}
        <span class="sep"></span>${right}
      </nav>`;
    const b = $('#demo-banner');
    if (L.banner) {
      b.hidden = false;
      b.innerHTML = '<div class="wrap"><span>Versión beta: estamos empezando. Los cuartos marcados como “Ejemplo” son de muestra.</span><button data-act="banner">Entendido</button></div>';
    } else b.hidden = true;
  }

  /* ---------- Router ---------- */
  function parse() {
    const h = location.hash.slice(1) || '/';
    const i = h.indexOf('?');
    const path = i >= 0 ? h.slice(0, i) : h;
    const qs = new URLSearchParams(i >= 0 ? h.slice(i + 1) : '');
    const query = {};
    qs.forEach((v, k) => { query[k] = v; });
    return { parts: path.split('/').filter(Boolean), q: query };
  }
  const VIEWS = {};
  const AFTER = {};
  const TITLES = { cuartos: 'Cuartos', cuarto: 'Cuarto', roomies: 'Roomies', muebles: 'Muebles', comunidad: 'Comunidad', plan: 'Mi plan', mensajes: 'Mensajes', registro: 'Entrar', perfil: 'Mi perfil', aliados: 'Arrendadores y aliados', privacidad: 'Aviso de privacidad', admin: 'Admin' };
  let RID = 0;
  let POLL = null;
  async function render(keepScroll) {
    const my = ++RID;
    clearInterval(POLL); POLL = null;
    const { parts, q: query } = parse();
    const r = parts[0] || '';
    closeModal();
    renderTop(r);
    const slow = setTimeout(() => { if (my === RID) main.innerHTML = '<div class="wrap"><div class="empty">Cargando…</div></div>'; }, 180);
    let html;
    try {
      html = READY ? await (VIEWS[r] || VIEWS._404)(parts.slice(1), query) : setupMissing();
    } catch (e) {
      console.error(e);
      html = `<div class="wrap"><div class="lock"><h2 class="h-md">No se pudo cargar</h2><p class="muted">${esc(friendly(e))}</p><button class="btn btn-primary" data-act="reload">Reintentar</button></div></div>`;
    }
    clearTimeout(slow);
    if (my !== RID) return;
    const y = window.scrollY;
    main.innerHTML = html;
    document.title = (TITLES[r] ? TITLES[r] + ' · ' : '') + 'Nestout';
    window.scrollTo(0, keepScroll ? y : 0);
    if (AFTER[r]) AFTER[r](parts.slice(1), query);
  }
  const refresh = () => render(true);
  function setupMissing() {
    return '<div class="wrap"><div class="lock"><h2 class="h-md">Falta la configuración</h2><p class="muted">Revisa js/config.js (URL y llave de Supabase).</p></div></div>';
  }

  function head(title, sub, extra) {
    return `<div class="page-head"><h1 class="h-lg">${title}</h1>${sub ? `<p class="lead">${sub}</p>` : ''}${extra || ''}</div>`;
  }
  const escuelaOptions = (sel, todas) => (todas ? `<option value="">${todas}</option>` : '') + D.escuelas.map((e) => `<option ${e === sel ? 'selected' : ''}>${esc(e)}</option>`).join('');

  /* ---------- Cuartos (compartido) ---------- */
  const TIPO = { privado: 'Cuarto privado', compartido: 'Cuarto compartido', depa: 'Departamento' };
  let CUARTOS = null;
  async function getCuartos() {
    if (!CUARTOS) CUARTOS = await q(sb.from('cuartos').select('*').eq('activo', true).order('created_at'));
    return CUARTOS;
  }
  let RATINGS = null;
  async function getRatings() {
    if (!RATINGS) {
      const data = await q(sb.from('resenas').select('cuarto_id,estrellas'));
      RATINGS = {};
      data.forEach((r) => { const x = RATINGS[r.cuarto_id] || (RATINGS[r.cuarto_id] = { s: 0, n: 0 }); x.s += r.estrellas; x.n++; });
    }
    return RATINGS;
  }
  function cuartoCard(c, rt) {
    const r = rt && rt[c.id];
    return `<a class="card" href="#/cuarto/${c.id}">
      <div class="thumb" style="background:hsl(${c.hue} 70% 92%);color:hsl(${c.hue} 45% 35%)">${c.ejemplo ? '<span class="chip label" style="background:#fff">Ejemplo</span>' : ''}${ic('bed', 56)}</div>
      <div class="card-body">
        <div class="row between" style="align-items:baseline;gap:8px"><h3 class="h-md" style="font-size:18px">${esc(c.titulo)}</h3><span class="price">${money(c.precio)}<small>/mes</small></span></div>
        <p class="muted small">${ic('pin', 14, 'style="display:inline;vertical-align:-2px"')} ${esc(c.zona)}${c.minutos != null ? ` · ${c.minutos} min de ${esc(c.escuela)}` : ''}</p>
        <div class="chips">
          ${c.verificado ? '<span class="chip ok">Arrendador verificado</span>' : ''}
          ${c.sin_aval ? '<span class="chip sun">Sin aval</span>' : ''}
          ${c.amueblado ? '<span class="chip">Amueblado</span>' : ''}
          ${r ? `<span class="chip">${ic('star', 14)} ${(r.s / r.n).toFixed(1)} (${r.n})</span>` : ''}
        </div>
      </div>
    </a>`;
  }

  /* ---------- Inicio ---------- */
  VIEWS[''] = async function () {
    const [cuartos, rt, posts] = await Promise.all([getCuartos(), getRatings(), q(sb.rpc('posts_feed', { p_tag: null, p_limit: 3 }))]);
    const modules = [
      ['cuartos', 'home', 'Cuartos', 'Con reseñas de estudiantes que ya vivieron ahí y arrendadores verificados.'],
      ['roomies', 'users', 'Roomies', 'Match por escuela, horario, presupuesto y hábitos: fiestas, limpieza, mascotas.'],
      ['muebles', 'sofa', 'Muebles', 'Compra y vende de segunda entre estudiantes verificados.'],
      ['comunidad', 'chat', 'Comunidad', 'Experiencias, guías y reseñas de zonas y caseros, escritas por estudiantes.'],
      ['plan', 'map', 'Mi plan', 'Admisión, becas y presupuesto para independizarte paso a paso.']
    ];
    const destacado = cuartos[0];
    const postsHTML = posts.length
      ? posts.map((p) => `<a class="post-dark" href="#/comunidad?post=${p.id}"><span class="chip dark" style="align-self:flex-start">${esc(p.tag)}</span><h3 class="h-md" style="line-height:1.25">${esc(p.titulo)}</h3><p class="muted small">${esc(p.autor)}${p.escuela ? ' · ' + esc(p.escuela) : ''}</p></a>`).join('')
      : ['Presupuesto: en qué se va el dinero el primer mes', 'Roomies: reglas antes de mudarse juntos', 'Caseros: qué revisar antes de firmar'].map((t) => `<a class="post-dark" href="#/comunidad"><span class="chip dark" style="align-self:flex-start">Escribe la primera</span><h3 class="h-md" style="line-height:1.25">${t}</h3><p class="muted small">Comparte tu experiencia</p></a>`).join('');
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
        <div class="hero-side">${destacado ? cuartoCard(destacado, rt) : ''}
          <div class="quote"><span class="avatar" style="width:44px;height:44px"></span><p>Antes de rentar, lee lo que dicen otros estudiantes del lugar y del casero.</p></div>
        </div>
      </section>
    </div>
    <section class="section" style="background:var(--bg-2)">
      <div class="wrap stack" style="gap:36px">
        <div class="stack" style="gap:10px;max-width:680px"><h2 class="h-lg">Todo lo que necesitas para independizarte, en un solo lugar</h2><p class="lead">Gratis para estudiantes. Siempre.</p></div>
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
          <div class="panel sun stack" style="gap:6px"><h3 class="h-md" style="font-size:18px">¿Vas en prepa?</h3><p class="muted">Tienes acceso a toda la comunidad y a tu plan. Los mensajes privados y la búsqueda de roomies se abren al cumplir 18.</p></div>
          <a class="btn btn-dark btn-lg" href="#/registro" style="align-self:flex-start">Verificarme gratis ${ic('arrow', 18)}</a>
        </div>
        <ol class="steps">
          <li><span class="num">1</span><div class="stack" style="gap:4px"><h3 class="h-md" style="font-size:20px">Entra con tu correo de la escuela</h3><p class="muted">Te mandamos un enlace. Si tu correo es institucional, quedas verificado al instante.</p></div></li>
          <li><span class="num">2</span><div class="stack" style="gap:4px"><h3 class="h-md" style="font-size:20px">¿Sin correo escolar? Credencial y selfie</h3><p class="muted">Sube tu credencial vigente y una selfie. Las revisamos y las borramos al terminar.</p></div></li>
          <li><span class="num">3</span><div class="stack" style="gap:4px"><h3 class="h-md" style="font-size:20px">Insignia verificada</h3><p class="muted">Se renueva cada semestre. Al egresar conservas la insignia de recién egresado.</p></div></li>
        </ol>
      </div>
    </section>
    <section class="section dark-band">
      <div class="wrap stack" style="gap:32px">
        <div class="row between" style="align-items:flex-end"><h2 class="h-lg" style="max-width:640px">Lo que la comunidad está compartiendo</h2><a href="#/comunidad" style="color:var(--sun);font-weight:600">Ver toda la comunidad →</a></div>
        <div class="grid">${postsHTML}</div>
      </div>
    </section>
    <section class="section">
      <div class="wrap"><div class="cta">
        <div class="stack" style="gap:10px;flex:1 1 440px"><h2 class="h-lg" style="font-size:clamp(28px,3.5vw,44px)">¿Aún no entras a la uni? Arma tu plan.</h2><p class="lead" style="color:#E4E9FF">Examen de admisión, becas, cuánto cuesta vivir solo y un paso a paso hasta tu primer depa.</p></div>
        <a class="btn btn-lg" href="#/plan" style="border-color:#fff">Empezar mi plan gratis</a>
      </div></div>
    </section>
    <section class="section-tight"><div class="wrap"><div class="panel soft row between">
      <div class="stack" style="gap:6px;flex:1 1 420px"><h2 class="h-md">¿Rentas cuartos o tienes un negocio para estudiantes?</h2><p class="muted">Publica gratis y llega directo a estudiantes verificados de tu zona.</p></div>
      <a class="btn btn-dark" href="#/aliados">Soy arrendador o aliado</a>
    </div></div></section>`;
  };

  /* ---------- Cuartos ---------- */
  let FILTRO = {};
  function filtrar(list, f) {
    return list.filter((c) => (!f.escuela || c.escuela === f.escuela) && (!f.max || c.precio <= Number(f.max)) &&
      (!f.tipo || c.tipo === f.tipo) && (!f.amueblado || c.amueblado) && (!f.sinAval || c.sin_aval) && (!f.verificado || c.verificado));
  }
  function listaCuartos() {
    const list = filtrar(CUARTOS || [], FILTRO);
    return `<p class="muted small" style="margin-bottom:12px">${list.length} ${list.length === 1 ? 'resultado' : 'resultados'}</p>` +
      (list.length ? `<div class="grid">${list.map((c) => cuartoCard(c, RATINGS)).join('')}</div>` : '<div class="empty panel soft">No hay cuartos con esos filtros. Prueba subir tu presupuesto o quitar algún filtro.</div>');
  }
  VIEWS.cuartos = async function (p, query) {
    await Promise.all([getCuartos(), getRatings()]);
    FILTRO = { escuela: query.escuela || '', max: query.max || '' };
    return `<div class="wrap">${head('Cuartos para estudiantes', 'Filtra por escuela y presupuesto. Las reseñas las escriben estudiantes que vivieron ahí.')}
      <div class="layout section-tight" style="padding-top:8px">
        <aside class="aside">
          <details class="panel filtros" ${window.innerWidth > 860 || FILTRO.escuela || FILTRO.max ? 'open' : ''}>
          <summary>${ic('search', 18)} Filtros</summary>
          <form class="form" data-live="filtros" aria-label="Filtros" style="margin-top:16px">
            <label class="field"><span>Cerca de</span><select class="input" name="escuela">${escuelaOptions(FILTRO.escuela, 'Cualquier escuela')}</select></label>
            <label class="field"><span>Presupuesto máximo</span><input class="input" type="number" name="max" min="0" step="100" inputmode="numeric" value="${esc(FILTRO.max)}" placeholder="Ej. 3500"></label>
            <label class="field"><span>Tipo</span><select class="input" name="tipo"><option value="">Todos</option><option value="privado">Cuarto privado</option><option value="compartido">Cuarto compartido</option><option value="depa">Departamento</option></select></label>
            <label class="check"><input type="checkbox" name="amueblado"> Amueblado</label>
            <label class="check"><input type="checkbox" name="sinAval"> Sin aval</label>
            <label class="check"><input type="checkbox" name="verificado"> Solo arrendadores verificados</label>
          </form>
          </details>
        </aside>
        <div class="content" id="lista">${listaCuartos()}</div>
      </div></div>`;
  };

  VIEWS.cuarto = async function (p) {
    const c = (await q(sb.from('cuartos').select('*').eq('id', p[0]).maybeSingle()));
    if (!c) return VIEWS._404();
    const res = await q(sb.from('resenas').select('*').eq('cuarto_id', c.id).order('created_at', { ascending: false }));
    const nm = await names(res.map((r) => r.autor_id));
    const avg = res.length ? res.reduce((a, r) => a + r.estrellas, 0) / res.length : 0;
    const mine = ME && res.some((r) => r.autor_id === ME.id);
    const saved = L.saved.includes(c.id);
    return `<div class="wrap section-tight" style="padding-top:28px">
      <a class="btn btn-ghost btn-sm" href="#/cuartos">${ic('back', 16)} Volver a cuartos</a>
      <div class="layout" style="margin-top:16px">
        <div class="content stack" style="gap:20px">
          <div class="thumb" style="border-radius:var(--r-lg);background:hsl(${c.hue} 70% 92%);color:hsl(${c.hue} 45% 35%);aspect-ratio:16/8">${c.ejemplo ? '<span class="chip label" style="background:#fff">Anuncio de ejemplo</span>' : ''}${ic('bed', 80)}</div>
          <div class="stack" style="gap:8px">
            <div class="chips">${c.verificado ? '<span class="chip ok">' + ic('shield', 14) + ' Arrendador verificado</span>' : '<span class="chip">Arrendador sin verificar</span>'}${c.sin_aval ? '<span class="chip sun">Sin aval</span>' : '<span class="chip">Pide aval o póliza</span>'}<span class="chip">${TIPO[c.tipo]}</span></div>
            <h1 class="h-lg" style="font-size:clamp(28px,3.5vw,40px)">${esc(c.titulo)}</h1>
            <p class="muted">${esc(c.zona)}${c.minutos != null ? ` · ${c.minutos} min de ${esc(c.escuela)}` : ''}</p>
          </div>
          <div class="panel stack" style="gap:12px">
            <h2 class="h-md">Qué incluye</h2>
            <div class="chips">${(c.servicios || []).map((s) => `<span class="chip blue">${ic('check', 14)} ${esc(s)}</span>`).join('')}${c.amueblado ? `<span class="chip blue">${ic('check', 14)} Amueblado</span>` : ''}</div>
            ${c.reglas ? `<h2 class="h-md" style="margin-top:8px">Reglas de la casa</h2><p class="muted">${esc(c.reglas)}</p>` : ''}
          </div>
          <div class="stack" style="gap:12px">
            <div class="row between"><h2 class="h-md">Reseñas de estudiantes</h2>${res.length ? `<span class="row" style="gap:6px">${stars(avg)} <b>${avg.toFixed(1)}</b> <span class="muted">(${res.length})</span></span>` : ''}</div>
            ${res.length ? res.map((x) => `<div class="post"><div class="row between"><b>${esc(nm[x.autor_id].nombre_publico)}</b>${stars(x.estrellas)}</div><p class="muted small">${esc(nm[x.autor_id].escuela)} · ${fecha(x.created_at)}</p><p>${esc(x.texto)}</p>${ME && x.autor_id === ME.id ? `<button class="icon-btn" data-act="borrar-resena" data-id="${x.id}" style="align-self:flex-start">${ic('trash', 16)} Borrar mi reseña</button>` : ''}</div>`).join('') : '<p class="muted">Aún no hay reseñas. Si viviste aquí, sé el primero.</p>'}
            ${mine ? '' : `<details class="panel soft"><summary style="cursor:pointer;font-weight:600">Escribir una reseña</summary>
              <div style="margin-top:16px">${isVerified() ? `<form class="form" data-form="resena" data-id="${c.id}">
                <label class="field"><span>Calificación</span><select class="input" name="estrellas" required><option value="5">5 — Excelente</option><option value="4">4 — Bien</option><option value="3">3 — Regular</option><option value="2">2 — Mal</option><option value="1">1 — Muy mal</option></select></label>
                <label class="field"><span>Tu experiencia</span><textarea class="input" name="texto" required minlength="3" maxlength="600" placeholder="¿Regresan el depósito? ¿Hay agua? ¿Cómo es la zona de noche?"></textarea></label>
                <button class="btn btn-primary" type="submit" style="align-self:flex-start">Publicar reseña</button></form>` : needVerified()}</div>
            </details>`}
          </div>
        </div>
        <aside class="aside panel stack" style="gap:14px">
          <span class="price" style="font-size:32px">${money(c.precio)}<small> /mes</small></span>
          <p class="muted small">Depósito: normalmente un mes de renta. Confírmalo con el arrendador.</p>
          <button class="btn btn-primary btn-lg" data-act="contactar" data-id="${c.id}">${ic('chat', 18)} Contactar al arrendador</button>
          <button class="btn" data-act="guardar" data-id="${c.id}">${ic('bookmark', 18)} ${saved ? 'Guardado' : 'Guardar'}</button>
          ${!c.sin_aval ? '<div class="panel sun small"><b>¿No tienes aval?</b> Pregunta si aceptan póliza jurídica.</div>' : ''}
          <button class="icon-btn" data-act="reportar" data-tipo="cuarto" data-id="${c.id}">${ic('flag', 16)} Reportar anuncio</button>
          ${isAdmin() ? `<button class="btn btn-sm danger" data-act="desactivar-cuarto" data-id="${c.id}">Desactivar anuncio</button>` : ''}
        </aside>
      </div></div>`;
  };

  /* ---------- Roomies ---------- */
  function compat(r, me) {
    let s = 100;
    const maxB = Math.max(r.presupuesto, me.presupuesto || 1);
    s -= Math.min(30, Math.abs(r.presupuesto - me.presupuesto) / maxB * 60);
    if (r.horario !== me.horario) s -= 12;
    s -= Math.abs(r.limpieza - me.limpieza) * 10;
    s -= Math.abs(r.fiestas - me.fiestas) * 9;
    if ((r.mascotas === 'tengo' && me.mascotas === 'no') || (me.mascotas === 'tengo' && r.mascotas === 'no')) s -= 20;
    if (r.fuma !== me.fuma) s -= 15;
    if (r.escuela === ME.escuela) s += 6;
    return Math.max(30, Math.min(98, Math.round(s)));
  }
  const FIESTAS = ['Casi nunca', 'A veces', 'Seguido'];
  const LIMPIEZA = ['', 'Relajado', 'Normal', 'Muy ordenado'];
  function quizForm(prev) {
    prev = prev || {};
    const sel = (v, x) => (String(v) === String(x) ? 'selected' : '');
    return `<form class="panel form" data-form="quiz" style="max-width:760px">
      <h2 class="h-md">Tu perfil de roomie</h2>
      <p class="muted">Contesta en 1 minuto. Otros estudiantes mayores de 18 verán tu nombre, escuela, edad y estas respuestas.</p>
      <div class="f-row">
        <label class="field"><span>Cuánto puedes pagar al mes</span><input class="input" type="number" name="presupuesto" min="300" step="100" required value="${esc(prev.presupuesto || '')}" placeholder="Ej. 3000"></label>
        <label class="field"><span>¿A qué hora estás más en casa?</span><select class="input" name="horario"><option value="mañana" ${sel(prev.horario, 'mañana')}>Mañana</option><option value="tarde" ${sel(prev.horario, 'tarde')}>Tarde</option><option value="noche" ${sel(prev.horario, 'noche')}>Noche</option></select></label>
      </div>
      <div class="f-row">
        <label class="field"><span>Orden y limpieza</span><select class="input" name="limpieza"><option value="1" ${sel(prev.limpieza, 1)}>Relajado</option><option value="2" ${sel(prev.limpieza || 2, 2)}>Normal</option><option value="3" ${sel(prev.limpieza, 3)}>Muy ordenado</option></select></label>
        <label class="field"><span>Reuniones o fiestas en casa</span><select class="input" name="fiestas"><option value="0" ${sel(prev.fiestas, 0)}>Casi nunca</option><option value="1" ${sel(prev.fiestas, 1)}>A veces</option><option value="2" ${sel(prev.fiestas, 2)}>Seguido</option></select></label>
      </div>
      <div class="f-row">
        <label class="field"><span>Mascotas</span><select class="input" name="mascotas"><option value="tengo" ${sel(prev.mascotas, 'tengo')}>Tengo mascota</option><option value="me gustan" ${sel(prev.mascotas, 'me gustan')}>No tengo, pero me gustan</option><option value="no" ${sel(prev.mascotas, 'no')}>Prefiero sin mascotas</option></select></label>
        <label class="field"><span>¿Fumas?</span><select class="input" name="fuma"><option value="no" ${prev.fuma ? '' : 'selected'}>No</option><option value="si" ${prev.fuma ? 'selected' : ''}>Sí</option></select></label>
      </div>
      <label class="field"><span>Qué buscas</span><input class="input" name="busca" maxlength="80" value="${esc(prev.busca || '')}" placeholder="Ej. Roomie para buscar depa juntos"></label>
      <label class="field"><span>Cuéntales de ti</span><textarea class="input" name="bio" maxlength="300" placeholder="Ej. Madrugo, cocino mucho y me gusta el orden.">${esc(prev.bio || '')}</textarea></label>
      <button class="btn btn-primary btn-lg" type="submit" style="align-self:flex-start">Guardar y ver mis matches</button>
    </form>`;
  }
  VIEWS.roomies = async function (p, query) {
    const top = head('Roomies', 'Encuentra con quién compartir depa según tus hábitos, no solo tu presupuesto.');
    const lock = needAdult();
    if (lock) return `<div class="wrap">${top}${lock}</div>`;
    const mine = await q(sb.from('roomies').select('*').eq('user_id', ME.id).maybeSingle());
    if (!mine || query.editar) return `<div class="wrap">${top}<div class="section-tight" style="padding-top:8px">${quizForm(mine)}</div></div>`;
    const list = (await q(sb.rpc('roomies_lista'))).map((r) => Object.assign(r, { m: compat(r, mine) })).sort((a, b) => b.m - a.m);
    const cards = list.length ? `<div class="grid section-tight" style="padding-top:8px">${list.map((r) => `<div class="card"><div class="card-body" style="gap:14px">
          <div class="row" style="gap:14px;flex-wrap:nowrap"><span class="avatar" style="width:52px;height:52px;font-size:20px">${initial(r.nombre)}</span>
            <div class="stack" style="gap:2px;min-width:0"><b style="font-size:18px">${esc(r.nombre)}, ${r.edad}</b><span class="muted small">${esc(r.escuela)}</span></div></div>
          <div class="row" style="gap:12px;flex-wrap:nowrap"><div class="meter" style="flex:1" aria-hidden="true"><i style="width:${r.m}%"></i></div><span class="match" style="font-size:22px">${r.m}%</span><span class="muted small">compatible</span></div>
          ${r.bio ? `<p>${esc(r.bio)}</p>` : ''}
          <div class="facts"><span>Presupuesto: <b>${money(r.presupuesto)}</b></span><span>Horario: <b>${esc(r.horario)}</b></span><span>Limpieza: <b>${LIMPIEZA[r.limpieza]}</b></span><span>Fiestas: <b>${FIESTAS[r.fiestas]}</b></span><span>Mascotas: <b>${esc(r.mascotas)}</b></span><span>Fuma: <b>${r.fuma ? 'sí' : 'no'}</b></span></div>
          ${r.busca ? `<span class="chip blue" style="align-self:flex-start">${esc(r.busca)}</span>` : ''}
          <button class="btn btn-primary" data-act="mensaje-a" data-id="${r.user_id}" data-ctx="Roomies">${ic('chat', 18)} Mandar mensaje</button>
        </div></div>`).join('')}</div>`
      : '<div class="empty panel soft section-tight">Todavía no hay más roomies registrados. Comparte Nestout con tus compañeros para que aparezcan aquí.</div>';
    return `<div class="wrap">${head('Tus matches de roomie', 'Ordenados por compatibilidad con tus respuestas.', `<div class="row"><a class="btn btn-sm" href="#/roomies?editar=1">Editar mi perfil de roomie</a><button class="btn btn-sm" data-act="roomie-visible" data-v="${mine.visible ? '0' : '1'}">${mine.visible ? 'Ocultarme de la lista' : 'Mostrarme en la lista'}</button></div>`)}${cards}</div>`;
  };

  /* ---------- Muebles ---------- */
  let CAT = '';
  let MUEBLES = [];
  function listaMuebles() {
    const list = MUEBLES.filter((m) => !CAT || m.categoria === CAT);
    return list.length ? `<div class="grid">${list.map((m) => {
      const mine = ME && m.vendedor_id === ME.id;
      const v = NAMES[m.vendedor_id] || { nombre_publico: 'Estudiante', escuela: '' };
      return `<div class="card">
      <div class="thumb" style="background:var(--accent-soft);color:var(--ink-2)">${mine ? '<span class="chip label" style="background:#fff">Tu publicación</span>' : ''}${ic('sofa', 52)}</div>
      <div class="card-body">
        <div class="row between" style="align-items:baseline"><h3 class="h-md" style="font-size:18px">${esc(m.titulo)}</h3><span class="price">${money(m.precio)}</span></div>
        <div class="chips"><span class="chip">${esc(m.estado)}</span><span class="chip">${esc(m.categoria)}</span></div>
        <p class="muted small">${esc(v.nombre_publico)}${v.escuela ? ' · ' + esc(v.escuela) : ''}</p>
        ${mine ? `<button class="btn btn-sm danger" data-act="vendido" data-id="${m.id}">Marcar como vendido</button>` : `<button class="btn btn-primary btn-sm" data-act="mensaje-a" data-id="${m.vendedor_id}" data-ctx="${esc(m.titulo + ' · ' + money(m.precio))}">Me interesa</button>`}
      </div></div>`;
    }).join('')}</div>` : '<div class="empty panel soft">Todavía no hay muebles aquí. ¿Tienes algo que ya no uses? Publícalo.</div>';
  }
  VIEWS.muebles = async function () {
    MUEBLES = await q(sb.from('muebles').select('*').eq('activo', true).order('created_at', { ascending: false }));
    await names(MUEBLES.map((m) => m.vendedor_id));
    const cats = ['', 'Recámara', 'Estudio', 'Cocina', 'Sala', 'Otros'];
    const form = isAdult() ? `<form class="form" data-form="mueble">
        <label class="field"><span>Qué vendes</span><input class="input" name="titulo" required minlength="3" maxlength="80" placeholder="Ej. Escritorio blanco"></label>
        <div class="f-row"><label class="field"><span>Precio</span><input class="input" name="precio" type="number" min="0" max="100000" step="10" required inputmode="numeric"></label>
        <label class="field"><span>Categoría</span><select class="input" name="categoria">${cats.slice(1).map((c) => `<option>${c}</option>`).join('')}</select></label>
        <label class="field"><span>Estado</span><select class="input" name="estado"><option>Como nuevo</option><option>Buen estado</option><option>Con detalles</option><option>Nuevo</option></select></label></div>
        <button class="btn btn-primary" type="submit" style="align-self:flex-start">Publicar</button></form>` : needAdult();
    return `<div class="wrap">${head('Muebles', 'Lo que dejan los que se gradúan, a precio de estudiante.')}
      <div class="stack section-tight" style="padding-top:8px">
        <div class="chips" role="group" aria-label="Categorías">${cats.map((c) => `<button class="filter-chip ${CAT === c ? 'on' : ''}" data-act="cat" data-cat="${c}">${c || 'Todo'}</button>`).join('')}</div>
        <details class="panel"><summary style="cursor:pointer;font-weight:600">${ic('plus', 16, 'style="display:inline;vertical-align:-3px"')} Vender un mueble</summary><div style="margin-top:16px">${form}</div></details>
        <div id="lista-muebles">${listaMuebles()}</div>
      </div></div>`;
  };

  /* ---------- Comunidad ---------- */
  let TAG = '';
  let POSTS = [];
  const TAGS = ['Presupuesto', 'Roomies', 'Muebles', 'Caseros', 'Admisión', 'Becas', 'Zonas'];
  function postHTML(p) {
    const mine = ME && p.autor_id === ME.id;
    return `<article class="post" id="post-${p.id}">
      <div class="post-head"><span class="avatar">${initial(p.autor)}</span><div class="stack" style="gap:0;flex:1"><b>${esc(p.autor)}</b><span class="muted small">${esc(p.escuela)}${p.escuela ? ' · ' : ''}${fecha(p.created_at)}${mine ? ' · Tú' : ''}</span></div><span class="chip blue">${esc(p.tag)}</span></div>
      ${p.oculto ? '<span class="chip" style="align-self:flex-start">Oculto por moderación</span>' : ''}
      <h3 class="h-md" style="font-size:20px;line-height:1.25">${esc(p.titulo)}</h3>
      <p style="white-space:pre-line">${esc(p.texto)}</p>
      <div class="post-actions">
        <button class="icon-btn ${p.me_gusta ? 'on' : ''}" data-act="like" data-id="${p.id}" aria-pressed="${p.me_gusta}">${ic('heart', 18, p.me_gusta ? 'style="fill:currentColor"' : '')} ${p.likes}</button>
        <button class="icon-btn" data-act="comentarios" data-id="${p.id}" aria-expanded="false">${ic('chat', 18)} ${p.comentarios} comentarios</button>
        <span style="margin-left:auto;display:flex;gap:4px">
          ${mine ? `<button class="icon-btn" data-act="borrar-post" data-id="${p.id}">${ic('trash', 16)} Borrar</button>` : `<button class="icon-btn" data-act="reportar" data-tipo="post" data-id="${p.id}">${ic('flag', 16)} Reportar</button>`}
          ${isAdmin() ? `<button class="icon-btn" data-act="ocultar-post" data-id="${p.id}" data-v="${p.oculto ? '0' : '1'}">${ic('eye', 16)} ${p.oculto ? 'Mostrar' : 'Ocultar'}</button>` : ''}
        </span>
      </div>
      <div class="comments" id="com-${p.id}" hidden></div>
    </article>`;
  }
  async function loadComments(id) {
    const box = $('#com-' + id);
    box.innerHTML = '<p class="muted small">Cargando…</p>';
    const list = await q(sb.from('comentarios').select('*').eq('post_id', id).order('created_at'));
    const nm = await names(list.map((c) => c.autor_id));
    box.innerHTML = (list.map((c) => `<div class="comment"><div class="row between"><b>${esc(nm[c.autor_id].nombre_publico)}</b><span class="row" style="gap:2px">${ME && c.autor_id === ME.id ? `<button class="icon-btn" data-act="borrar-comentario" data-id="${c.id}" data-post="${id}" aria-label="Borrar comentario">${ic('trash', 14)}</button>` : `<button class="icon-btn" data-act="reportar" data-tipo="comentario" data-id="${c.id}" aria-label="Reportar comentario">${ic('flag', 14)}</button>`}</span></div><p>${esc(c.texto)}</p></div>`).join('') || '<p class="muted small">Sin comentarios todavía.</p>') +
      (isVerified() ? `<form class="inline-form" data-form="comentario" data-id="${id}"><input class="input" name="texto" required maxlength="400" placeholder="Escribe un comentario" aria-label="Comentario"><button class="btn btn-primary" type="submit" aria-label="Enviar">${ic('send', 18)}</button></form>` : '<a class="small" href="#/registro">Verifícate para comentar</a>');
  }
  async function loadPosts() {
    POSTS = await q(sb.rpc('posts_feed', { p_tag: TAG || null, p_limit: 60 }));
    return POSTS.length ? POSTS.map(postHTML).join('') : '<div class="empty panel soft">Nadie ha escrito de este tema todavía. ¡Sé el primero!</div>';
  }
  VIEWS.comunidad = async function () {
    TAG = '';
    const posts = await loadPosts();
    const nuevo = isVerified() ? `<form class="panel form" data-form="post">
        <div class="row" style="gap:12px"><span class="avatar">${initial(displayName())}</span><b>Comparte tu experiencia</b></div>
        <input class="input" name="titulo" required minlength="3" maxlength="120" placeholder="Título: ej. Lo que aprendí en mi primer depa" aria-label="Título">
        <textarea class="input" name="texto" required minlength="3" maxlength="2000" placeholder="Cuenta lo que te hubiera gustado saber antes…" aria-label="Texto"></textarea>
        <div class="row between"><select class="input" name="tag" style="max-width:220px" aria-label="Tema">${TAGS.map((t) => `<option>${t}</option>`).join('')}</select><button class="btn btn-primary" type="submit">Publicar</button></div>
      </form>` : `<div class="panel soft row between"><p class="muted" style="flex:1 1 300px">${SESSION && ME && ME.estado === 'pendiente' ? 'Tu verificación está en revisión. Cuando te aprobemos podrás publicar y comentar.' : 'Puedes leer todo. Para publicar y comentar, verifícate como estudiante.'}</p>${SESSION && ME ? '' : '<a class="btn btn-dark" href="#/registro">Verificarme</a>'}</div>`;
    return `<div class="wrap">${head('Comunidad', 'Experiencias reales de estudiantes que ya se independizaron. Para que no empieces de cero.')}
      <div class="layout section-tight" style="padding-top:8px">
        <div class="content stack">
          ${nuevo}
          <div class="chips" role="group" aria-label="Temas"><button class="filter-chip on" data-act="tag" data-tag="">Todo</button>${TAGS.map((t) => `<button class="filter-chip" data-act="tag" data-tag="${t}">${t}</button>`).join('')}</div>
          <div class="stack" id="posts">${posts}</div>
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
  AFTER.comunidad = function (p, query) {
    if (query.post) { const el = document.getElementById('post-' + query.post); if (el) el.scrollIntoView({ block: 'start' }); }
  };

  /* ---------- Mi plan (se guarda en el navegador) ---------- */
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
  VIEWS.plan = async function () {
    const total = D.checklist.reduce((a, g) => a + g.items.length, 0);
    const done = D.checklist.reduce((a, g) => a + g.items.filter((i) => L.checklist[i.id]).length, 0);
    const b = L.budget || {};
    const f = (k, l, ph) => `<label class="field"><span>${l}</span><input class="input" type="number" min="0" step="50" inputmode="numeric" name="${k}" value="${esc(b[k] || '')}" placeholder="${ph}"></label>`;
    return `<div class="wrap">${head('Mi plan para independizarme', 'Paso a paso, desde el examen de admisión hasta tu primer mes viviendo solo. Se guarda en este dispositivo.')}
      <div class="grid-2 section-tight" style="padding-top:8px;align-items:start">
        <section class="panel stack" aria-labelledby="t-check">
          <div class="row between"><h2 class="h-md" id="t-check">Checklist para mudarte</h2><b id="pct">${Math.round(done / total * 100)}%</b></div>
          <div class="progress" aria-hidden="true"><i id="bar" style="width:${done / total * 100}%"></i></div>
          ${D.checklist.map((g) => `<div class="stack" style="gap:6px"><h3 style="font-size:16px;margin-top:8px">${g.grupo}</h3>${g.items.map((i) => `<label class="check"><input type="checkbox" data-check="${i.id}" ${L.checklist[i.id] ? 'checked' : ''}> ${esc(i.t)}</label>`).join('')}</div>`).join('')}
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
            <a class="btn btn-sm" href="#/comunidad" style="align-self:flex-start">Ver la comunidad</a>
          </section>
        </div>
      </div></div>`;
  };

  /* ---------- Mensajes ---------- */
  async function abrirChat(otro, ctx) {
    if (!guard('adult')) return;
    try {
      const id = await q(sb.rpc('iniciar_conversacion', { p_otro: otro, p_contexto: ctx }));
      location.hash = '#/mensajes/' + id;
    } catch (e) { fail(e); }
  }
  VIEWS.mensajes = async function (p) {
    const lock = needAdult();
    if (lock) return `<div class="wrap">${head('Mensajes')}${lock}</div>`;
    const convs = await q(sb.rpc('mis_conversaciones'));
    if (!convs.length) return `<div class="wrap">${head('Mensajes')}<div class="empty panel soft stack" style="align-items:center">${ic('chat', 32)}<p>Aún no tienes conversaciones. Escríbele a un roomie o a quien vende un mueble.</p><div class="row" style="justify-content:center"><a class="btn" href="#/roomies">Ver roomies</a><a class="btn" href="#/muebles">Ver muebles</a></div></div></div>`;
    const cur = convs.find((c) => c.id === p[0]) || convs[0];
    const msgs = await q(sb.from('mensajes').select('*').eq('conversacion_id', cur.id).order('created_at'));
    return `<div class="wrap">${head('Mensajes')}
      <div class="chat section-tight" style="padding-top:8px">
        <nav class="chat-list" aria-label="Conversaciones">${convs.map((c) => `<a class="chat-item ${c.id === cur.id ? 'on' : ''}" href="#/mensajes/${c.id}"><span class="avatar">${initial(c.otro_nombre)}</span><span class="stack" style="gap:0;min-width:0"><b>${esc(c.otro_nombre)}</b><span class="muted small" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.ultimo || c.contexto)}</span></span></a>`).join('')}</nav>
        <section class="chat-main" aria-label="Conversación con ${esc(cur.otro_nombre)}">
          <div class="chat-top"><span class="avatar">${initial(cur.otro_nombre)}</span><div class="stack" style="gap:0;flex:1"><b>${esc(cur.otro_nombre)}</b><span class="muted small">${esc(cur.contexto)}</span></div><button class="icon-btn" data-act="reportar" data-tipo="perfil" data-id="${cur.otro}">${ic('flag', 16)} Reportar</button></div>
          <div class="msgs" id="msgs" data-conv="${cur.id}" data-n="${msgs.length}">
            <p class="muted small" style="text-align:center">Por tu seguridad: no envíes dinero antes de ver el lugar o el mueble en persona.</p>
            ${msgs.map((m) => `<div class="msg ${m.autor_id === ME.id ? 'me' : ''}">${esc(m.texto)}</div>`).join('')}
          </div>
          <form class="chat-form" data-form="msg" data-id="${cur.id}"><input class="input" name="t" required maxlength="1000" autocomplete="off" placeholder="Escribe un mensaje" aria-label="Mensaje"><button class="btn btn-primary" type="submit" aria-label="Enviar">${ic('send', 18)}</button></form>
        </section>
      </div></div>`;
  };
  async function pollMsgs() {
    const box = $('#msgs');
    if (!box) return;
    try {
      const msgs = await q(sb.from('mensajes').select('*').eq('conversacion_id', box.dataset.conv).order('created_at'));
      if (msgs.length !== Number(box.dataset.n)) {
        const note = box.firstElementChild.outerHTML;
        box.innerHTML = note + msgs.map((m) => `<div class="msg ${m.autor_id === ME.id ? 'me' : ''}">${esc(m.texto)}</div>`).join('');
        box.dataset.n = msgs.length;
        box.scrollTop = box.scrollHeight;
      }
    } catch (e) { /* reintenta en el siguiente ciclo */ }
  }
  AFTER.mensajes = function () {
    const m = $('#msgs');
    if (m) { m.scrollTop = m.scrollHeight; POLL = setInterval(pollMsgs, 4000); }
  };

  /* ---------- Entrar / registro ---------- */
  let SENT_TO = '';
  VIEWS.registro = async function () {
    if (SESSION && ME) { setTimeout(() => { location.hash = '#/perfil'; }, 0); return ''; }
    const wrapTop = (step, body) => `<div class="wrap section-tight" style="max-width:820px;padding-top:40px">
      <div class="stack"><span class="chip blue" style="align-self:flex-start">${ic('shield', 16)} Verificación de estudiante</span>
      <h1 class="h-lg">Entra a Nestout</h1><p class="lead">Solo estudiantes reales. Así todos están más seguros.</p>
      <div class="stepper" aria-label="Paso ${step} de 2"><i class="on"></i><i class="${step >= 2 ? 'on' : ''}"></i></div>
      <div class="panel" style="margin-top:8px">${body}</div></div></div>`;

    if (!SESSION) {
      if (SENT_TO) {
        return wrapTop(1, `<div class="form">
          <span class="ico" style="color:var(--accent-dark)">${ic('mail', 36)}</span>
          <h2 class="h-md">Revisa tu correo</h2>
          <p class="muted">Te mandamos un enlace a <b>${esc(SENT_TO)}</b>. Ábrelo en el celular o computadora donde quieras usar Nestout y entrarás directo. Si no llega en unos minutos, revisa la carpeta de spam.</p>
          <button class="btn btn-ghost btn-sm" data-act="otro-correo" style="align-self:flex-start">${ic('back', 16)} Usar otro correo</button>
        </div>`);
      }
      return wrapTop(1, `<form class="form" data-form="login">
        <h2 class="h-md">Escribe tu correo</h2>
        <p class="muted">Usa el <b>correo de tu escuela</b> y quedas verificado al instante. Si tu escuela no te da correo, usa tu correo personal y después subes tu credencial.</p>
        <label class="field"><span>Correo</span><input class="input" type="email" name="email" required autocomplete="email" placeholder="tu.nombre@alumno.tuescuela.mx"></label>
        <button class="btn btn-primary btn-lg" type="submit" style="align-self:flex-start">Enviarme el enlace ${ic('arrow', 18)}</button>
        <p class="muted small">No usamos contraseñas: cada vez que entres te mandamos un enlace.</p>
      </form>`);
    }

    const email = SESSION.user.email;
    const personal = esPersonal(email);
    return wrapTop(2, `<form class="form" data-form="perfil">
      <h2 class="h-md">Completa tus datos</h2>
      <p class="muted small">Entraste como <b>${esc(email)}</b>. ${personal ? 'Como es un correo personal, necesitamos tu credencial para verificarte.' : 'Es un correo escolar: al guardar quedas verificado.'}</p>
      <div class="f-row">
        <label class="field"><span>Nombre completo</span><input class="input" name="nombre" required minlength="2" maxlength="80" autocomplete="name"></label>
        <label class="field"><span>Cómo te verán en la comunidad</span><input class="input" name="alias" maxlength="30" placeholder="Ej. Cris A."><small>Opcional. Si lo dejas vacío usamos tu nombre e inicial.</small></label>
      </div>
      <div class="f-row">
        <label class="field"><span>Fecha de nacimiento</span><input class="input" type="date" name="dob" required max="${today()}"><small>No se puede cambiar después.</small></label>
        <label class="field"><span>Nivel</span><select class="input" name="nivel"><option value="prepa">Preparatoria</option><option value="uni" selected>Universidad</option><option value="egresado">Recién egresado (menos de 2 años)</option></select></label>
      </div>
      <div class="f-row">
        <label class="field"><span>Escuela</span><select class="input" name="escuela" required>${escuelaOptions('', 'Elige tu escuela')}</select></label>
        <label class="field"><span>Matrícula o número de cuenta</span><input class="input" name="matricula" required maxlength="20"></label>
      </div>
      ${personal ? `<div class="f-row">
        <label class="field"><span>Foto de tu credencial vigente</span><input class="input" type="file" name="credencial" accept="image/*" required></label>
        <label class="field"><span>Selfie sosteniendo la credencial</span><input class="input" type="file" name="selfie" accept="image/*" capture="user" required></label>
      </div><p class="muted small">Solo el equipo de Nestout las ve, y las borramos en cuanto terminamos de revisarlas.</p>` : ''}
      <label class="check"><input type="checkbox" name="acepto" required> Acepto el <a href="#/privacidad" target="_blank">aviso de privacidad</a> y las reglas de la comunidad.</label>
      <p class="error" id="reg-err" role="alert" hidden></p>
      <div class="row"><button class="btn btn-primary btn-lg" type="submit">Guardar</button><button class="btn btn-ghost" type="button" data-act="logout">Salir</button></div>
    </form>`);
  };

  /* ---------- Perfil ---------- */
  VIEWS.perfil = async function () {
    if (!SESSION) return `<div class="wrap">${head('Mi perfil')}${needVerified()}</div>`;
    if (!ME) { setTimeout(() => { location.hash = '#/registro'; }, 0); return ''; }
    const u = ME;
    const adult = isAdult();
    const vencida = u.estado === 'verificado' && u.vence && u.vence < today();
    let badge;
    if (u.estado === 'pendiente') badge = `<span class="chip sun">${ic('clock', 14)} En revisión</span>`;
    else if (u.estado === 'rechazado') badge = '<span class="chip" style="background:var(--bad-soft);color:var(--bad)">No verificado</span>';
    else if (vencida) badge = '<span class="chip sun">Verificación vencida</span>';
    else if (!adult) badge = '<span class="chip sun">Prepa · comunidad</span>';
    else badge = `<span class="chip ok">${ic('shield', 14)} ${u.nivel === 'egresado' ? 'Recién egresado' : 'Estudiante verificado'}</span>`;
    const ok = isVerified();
    const perm = (t, on, why) => `<div class="perm"><span>${t}</span>${on ? `<span class="yes">${ic('check', 16)} Activo</span>` : `<span class="no">${ic('lock', 16)} ${why}</span>`}</div>`;
    const why = !ok ? 'Al verificarte' : 'Al cumplir 18';
    let saved = [];
    if (L.saved.length) saved = await q(sb.from('cuartos').select('id,titulo,precio,zona,hue').in('id', L.saved));
    const rechazo = u.estado === 'rechazado' ? `<form class="panel form" data-form="reenviar">
        <h2 class="h-md">Vuelve a enviar tu credencial</h2>
        <p class="muted small">No pudimos confirmar tu credencial. Asegúrate de que se lea tu nombre, tu escuela y que esté vigente.</p>
        <div class="f-row"><label class="field"><span>Credencial vigente</span><input class="input" type="file" name="credencial" accept="image/*" required></label>
        <label class="field"><span>Selfie con la credencial</span><input class="input" type="file" name="selfie" accept="image/*" capture="user" required></label></div>
        <button class="btn btn-primary" type="submit" style="align-self:flex-start">Enviar</button></form>` : '';
    return `<div class="wrap section-tight" style="padding-top:40px">
      <div class="grid-2" style="align-items:start">
        <div class="stack">
          <div class="panel row" style="gap:18px">
            <span class="avatar lg">${initial(displayName())}</span>
            <div class="stack" style="gap:6px;flex:1;align-items:flex-start"><h1 class="h-md" style="font-size:26px">${esc(u.nombre)}</h1><span class="muted">${esc(u.escuela)} · ${u.nivel === 'prepa' ? 'Preparatoria' : u.nivel === 'egresado' ? 'Egresado' : 'Universidad'}</span>${badge}</div>
          </div>
          ${u.estado === 'pendiente' ? '<div class="panel sun small">Estamos revisando tu credencial. Normalmente tarda menos de 48 horas. Mientras, puedes leer la comunidad y usar tu plan.</div>' : ''}
          ${rechazo}
          <div class="panel">
            <h2 class="h-md" style="margin-bottom:8px">Qué puedes usar</h2>
            ${perm('Leer la comunidad, ver cuartos y Mi plan', true)}
            ${perm('Publicar, comentar y escribir reseñas', ok, 'Al verificarte')}
            ${perm('Mensajes privados', adult, why)}${perm('Roomies', adult, why)}${perm('Comprar y vender muebles', adult, why)}
          </div>
          <div class="panel small muted stack" style="gap:6px">
            <span>Entraste con: <b>${esc(SESSION.user.email)}</b></span>
            <span>Verificación por: <b>${u.metodo === 'correo' ? 'correo institucional' : 'credencial y selfie'}</b></span>
            ${u.vence ? `<span>Se renueva el <b>${new Date(u.vence + 'T00:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}</b>${u.metodo === 'correo' ? ' (automático al entrar con tu correo escolar)' : ''}</span>` : ''}
          </div>
        </div>
        <div class="stack">
          <div class="panel stack" style="gap:12px">
            <h2 class="h-md">Cuartos guardados</h2>
            ${saved.length ? saved.map((c) => `<a class="chat-item" href="#/cuarto/${c.id}"><span class="avatar" style="background:hsl(${c.hue} 70% 88%)">${ic('bed', 16)}</span><span class="stack" style="gap:0;flex:1"><b>${esc(c.titulo)}</b><span class="muted small">${money(c.precio)}/mes · ${esc(c.zona)}</span></span></a>`).join('') : '<p class="muted">Aún no guardas ninguno.</p>'}
          </div>
          <form class="panel form" data-form="alias">
            <h2 class="h-md">Nombre en la comunidad</h2>
            <div class="inline-form"><input class="input" name="alias" maxlength="30" value="${esc(u.alias || '')}" placeholder="${esc(displayName())}" aria-label="Nombre en la comunidad"><button class="btn" type="submit">Guardar</button></div>
          </form>
          <div class="panel stack" style="gap:10px">
            <h2 class="h-md">Cuenta</h2>
            <div class="row"><button class="btn" data-act="logout">Cerrar sesión</button><button class="btn danger" data-act="borrar-cuenta">Borrar mi cuenta</button></div>
            <p class="muted small">Borrar tu cuenta elimina tu perfil, publicaciones, comentarios, mensajes y fotos. No se puede deshacer.</p>
          </div>
        </div>
      </div></div>`;
  };

  /* ---------- Aliados ---------- */
  VIEWS.aliados = async function () {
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
          <div class="f-row"><label class="field"><span>Nombre o negocio</span><input class="input" name="nombre" required minlength="2" maxlength="80"></label>
          <label class="field"><span>Tipo</span><select class="input" name="tipo"><option>Arrendador</option><option>Escuela o curso</option><option>Mueblería o flete</option><option>Marca</option><option>Póliza jurídica</option><option>Empleo</option></select></label></div>
          <div class="f-row"><label class="field"><span>Correo o WhatsApp</span><input class="input" name="contacto" required minlength="3" maxlength="80"></label>
          <label class="field"><span>Zona</span><input class="input" name="zona" maxlength="60" placeholder="Ej. Cuautitlán Izcalli"></label></div>
          <button class="btn btn-primary" type="submit" style="align-self:flex-start">Enviar</button>
        </form>
      </section></div>`;
  };

  /* ---------- Admin ---------- */
  VIEWS.admin = async function () {
    if (!isAdmin()) return VIEWS._404();
    const [pend, reps, alis] = await Promise.all([
      q(sb.from('profiles').select('*').eq('estado', 'pendiente').order('created_at')),
      q(sb.from('reportes').select('*').eq('resuelto', false).order('created_at', { ascending: false })),
      q(sb.from('aliados').select('*').order('created_at', { ascending: false }).limit(50))
    ]);
    const fotos = {};
    await Promise.all(pend.map(async (p) => {
      const files = await q(sb.storage.from('credenciales').list(p.id));
      if (files.length) {
        const urls = await q(sb.storage.from('credenciales').createSignedUrls(files.map((f) => p.id + '/' + f.name), 600));
        fotos[p.id] = urls.filter((u) => u.signedUrl).map((u) => u.signedUrl);
      } else fotos[p.id] = [];
    }));
    const pendHTML = pend.length ? pend.map((p) => `<div class="panel stack" style="gap:10px">
        <div class="row between"><b>${esc(p.nombre)}</b><span class="muted small">${fecha(p.created_at)}</span></div>
        <span class="muted small">${esc(p.escuela)} · ${esc(p.nivel)} · Matrícula ${esc(p.matricula)} · ${age(p.dob)} años</span>
        <div class="row" style="gap:10px">${(fotos[p.id] || []).map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Foto enviada por ${esc(p.nombre)}" style="width:200px;height:140px;object-fit:cover;border-radius:12px;border:1px solid var(--line)"></a>`).join('') || '<span class="muted small">Sin fotos</span>'}</div>
        <div class="row"><button class="btn btn-primary btn-sm" data-act="aprobar" data-id="${p.id}">Aprobar</button><button class="btn btn-sm danger" data-act="rechazar" data-id="${p.id}">Rechazar</button></div>
      </div>`).join('') : '<p class="muted">No hay verificaciones pendientes.</p>';
    const repHTML = reps.length ? reps.map((r) => `<div class="perm"><span><b>${esc(r.tipo)}</b> · ${esc(r.ref)}<br><span class="muted small">${fecha(r.created_at)}</span></span><span class="row">${r.tipo === 'post' ? `<a class="btn btn-sm" href="#/comunidad?post=${esc(r.ref)}">Ver</a>` : r.tipo === 'cuarto' ? `<a class="btn btn-sm" href="#/cuarto/${esc(r.ref)}">Ver</a>` : ''}<button class="btn btn-sm" data-act="resolver" data-id="${r.id}">Resuelto</button></span></div>`).join('') : '<p class="muted">Sin reportes abiertos.</p>';
    const aliHTML = alis.length ? alis.map((a) => `<div class="perm"><span><b>${esc(a.nombre)}</b> · ${esc(a.tipo)}<br><span class="muted small">${esc(a.contacto)}${a.zona ? ' · ' + esc(a.zona) : ''}</span></span><span class="muted small">${fecha(a.created_at)}</span></div>`).join('') : '<p class="muted">Aún no hay solicitudes.</p>';
    return `<div class="wrap">${head('Panel de administración', 'Solo tú ves esta página.')}
      <div class="stack section-tight" style="padding-top:8px;gap:28px">
        <section class="stack"><h2 class="h-md">Verificaciones pendientes (${pend.length})</h2>${pendHTML}</section>
        <section class="panel"><h2 class="h-md" style="margin-bottom:8px">Reportes abiertos (${reps.length})</h2>${repHTML}</section>
        <section class="panel"><h2 class="h-md" style="margin-bottom:8px">Solicitudes de aliados</h2>${aliHTML}</section>
        <form class="panel form" data-form="nuevo-cuarto">
          <h2 class="h-md">Publicar un cuarto</h2>
          <label class="field"><span>Título</span><input class="input" name="titulo" required minlength="3" maxlength="100"></label>
          <div class="f-row"><label class="field"><span>Zona / colonia</span><input class="input" name="zona" required maxlength="60"></label>
          <label class="field"><span>Escuela cercana</span><select class="input" name="escuela" required>${escuelaOptions('', 'Elige')}</select></label>
          <label class="field"><span>Minutos a la escuela</span><input class="input" type="number" name="minutos" min="0" max="300"></label></div>
          <div class="f-row"><label class="field"><span>Precio al mes</span><input class="input" type="number" name="precio" required min="0" max="100000"></label>
          <label class="field"><span>Tipo</span><select class="input" name="tipo"><option value="privado">Cuarto privado</option><option value="compartido">Cuarto compartido</option><option value="depa">Departamento</option></select></label>
          <label class="field"><span>Contacto del arrendador</span><input class="input" name="contacto" maxlength="120" placeholder="WhatsApp 55 1234 5678"><small>Solo lo ven estudiantes verificados mayores de 18.</small></label></div>
          <label class="field"><span>Servicios incluidos (separados por coma)</span><input class="input" name="servicios" placeholder="Internet, Agua, Luz, Gas"></label>
          <label class="field"><span>Reglas de la casa</span><textarea class="input" name="reglas" maxlength="400"></textarea></label>
          <div class="row"><label class="check"><input type="checkbox" name="amueblado"> Amueblado</label><label class="check"><input type="checkbox" name="sin_aval"> Sin aval</label><label class="check"><input type="checkbox" name="verificado"> Arrendador verificado (lo visitaste o revisaste)</label></div>
          <button class="btn btn-primary" type="submit" style="align-self:flex-start">Publicar cuarto</button>
        </form>
      </div></div>`;
  };

  /* ---------- Aviso de privacidad (borrador) ---------- */
  VIEWS.privacidad = async function () {
    return `<div class="wrap section-tight" style="padding-top:40px"><div class="prose">
      <h1 class="h-lg">Aviso de privacidad</h1>
      <p class="panel sun small"><b>Borrador.</b> Antes del lanzamiento público, un abogado debe revisarlo y completar los datos entre corchetes conforme a la ley de protección de datos personales vigente.</p>
      <h2>Quién es responsable</h2><p>[NOMBRE DEL RESPONSABLE], con domicilio en [DOMICILIO] y correo [CORREO DE CONTACTO], es responsable del tratamiento de tus datos personales en Nestout.</p>
      <h2>Qué datos usamos</h2><ul><li>Tu correo, nombre, fecha de nacimiento y escuela.</li><li>Tu matrícula o número de cuenta.</li><li>Foto de credencial y selfie, solo si te verificas con ese método.</li><li>Lo que publicas en la comunidad y tus mensajes.</li></ul>
      <h2>Para qué</h2><ul><li>Verificar que eres estudiante y tu edad.</li><li>Darte acceso a las funciones que te corresponden.</li><li>Mantener la comunidad segura y atender reportes.</li></ul>
      <p>Las fotos de credencial y selfie se borran al terminar la verificación. No vendemos tus datos. Con aliados solo se comparte información cuando tú lo pides.</p>
      <h2>Tus derechos</h2><p>Puedes acceder, corregir, cancelar u oponerte al uso de tus datos escribiendo a [CORREO DE CONTACTO]. También puedes borrar tu cuenta desde tu perfil.</p>
      <h2>Menores de edad</h2><p>Los estudiantes menores de 18 años no pueden enviar ni recibir mensajes privados, buscar roomies ni comprar o vender a otros usuarios.</p>
    </div></div>`;
  };

  VIEWS._404 = async function () {
    return '<div class="wrap"><div class="lock"><h1 class="h-md">No encontramos esta página</h1><a class="btn btn-primary" href="#/">Ir al inicio</a></div></div>';
  };

  /* ---------- Acciones ---------- */
  async function subirFotos(form) {
    const uid = SESSION.user.id;
    for (const k of ['credencial', 'selfie']) {
      const file = form[k] && form[k].files[0];
      if (!file) throw new Error('Falta la foto: ' + k);
      if (file.size > 5 * 1024 * 1024) throw new Error('Cada foto debe pesar menos de 5 MB.');
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
      await q(sb.storage.from('credenciales').upload(`${uid}/${k}.${ext}`, file, { upsert: true, contentType: file.type || 'image/jpeg' }));
    }
  }
  async function borrarFotos(uid) {
    const files = await q(sb.storage.from('credenciales').list(uid));
    if (files.length) await q(sb.storage.from('credenciales').remove(files.map((f) => uid + '/' + f.name)));
  }
  async function busy(el, fn) {
    if (el.dataset.busy) return;
    el.dataset.busy = '1';
    const btns = el.tagName === 'FORM' ? el.querySelectorAll('button') : [el];
    btns.forEach((b) => { b.disabled = true; });
    try { await fn(); } catch (e) { fail(e); } finally { delete el.dataset.busy; btns.forEach((b) => { b.disabled = false; }); }
  }

  const ACTS = {
    'menu': (el) => { const n = $('#nav'); const o = n.classList.toggle('open'); el.setAttribute('aria-expanded', o); },
    'banner': () => { L.banner = false; saveLocal(); $('#demo-banner').hidden = true; },
    'close-modal': () => closeModal(),
    'reload': () => render(),
    'guardar': (el) => {
      const id = el.dataset.id;
      L.saved = L.saved.includes(id) ? L.saved.filter((x) => x !== id) : L.saved.concat(id);
      saveLocal();
      el.innerHTML = ic('bookmark', 18) + (L.saved.includes(id) ? ' Guardado' : ' Guardar');
      toast(L.saved.includes(id) ? 'Guardado en tu perfil' : 'Quitado de guardados');
    },
    'contactar': (el) => busy(el, async () => {
      if (!guard('adult')) return;
      const c = await q(sb.from('cuartos_contacto').select('contacto').eq('cuarto_id', el.dataset.id).maybeSingle());
      if (!c) { openModal('<div class="lock"><h2 class="h-md">Este anuncio aún no tiene contacto</h2><p class="muted">Es un anuncio de ejemplo o el arrendador todavía no deja sus datos.</p></div>'); return; }
      const digits = c.contacto.replace(/\D/g, '');
      const wa = digits.length >= 10 ? `https://wa.me/${digits.length === 10 ? '52' + digits : digits}` : '';
      openModal(`<div class="lock"><span class="ico">${ic('chat', 28)}</span><h2 class="h-md">Contacto del arrendador</h2><p style="font-size:20px;font-weight:600">${esc(c.contacto)}</p>${wa ? `<a class="btn btn-primary" href="${wa}" target="_blank" rel="noopener">Abrir WhatsApp</a>` : ''}<p class="muted small">No envíes dinero antes de ver el lugar y firmar un contrato.</p></div>`);
    }),
    'mensaje-a': (el) => abrirChat(el.dataset.id, el.dataset.ctx || ''),
    'roomie-visible': (el) => busy(el, async () => { await q(sb.from('roomies').update({ visible: el.dataset.v === '1' }).eq('user_id', ME.id)); refresh(); }),
    'vendido': (el) => busy(el, async () => { await q(sb.from('muebles').update({ activo: false }).eq('id', el.dataset.id)); toast('Marcado como vendido'); refresh(); }),
    'cat': (el) => {
      CAT = el.dataset.cat;
      document.querySelectorAll('[data-act="cat"]').forEach((b) => b.classList.toggle('on', b.dataset.cat === CAT));
      $('#lista-muebles').innerHTML = listaMuebles();
    },
    'tag': (el) => busy(el, async () => {
      TAG = el.dataset.tag;
      document.querySelectorAll('[data-act="tag"]').forEach((b) => b.classList.toggle('on', b.dataset.tag === TAG));
      $('#posts').innerHTML = await loadPosts();
    }),
    'like': (el) => busy(el, async () => {
      if (!guard('verified')) return;
      const p = POSTS.find((x) => x.id === el.dataset.id);
      if (p.me_gusta) { await q(sb.from('likes').delete().eq('post_id', p.id).eq('user_id', ME.id)); p.likes--; } else { await q(sb.from('likes').insert({ post_id: p.id })); p.likes++; }
      p.me_gusta = !p.me_gusta;
      el.classList.toggle('on', p.me_gusta);
      el.setAttribute('aria-pressed', p.me_gusta);
      el.innerHTML = ic('heart', 18, p.me_gusta ? 'style="fill:currentColor"' : '') + ' ' + p.likes;
    }),
    'comentarios': (el) => busy(el, async () => {
      const box = $('#com-' + el.dataset.id);
      box.hidden = !box.hidden;
      el.setAttribute('aria-expanded', !box.hidden);
      if (!box.hidden) { await loadComments(el.dataset.id); const i = box.querySelector('input'); if (i) i.focus(); }
    }),
    'borrar-post': (el) => busy(el, async () => {
      if (!el.dataset.sure) { el.dataset.sure = '1'; el.innerHTML = ic('trash', 16) + ' ¿Seguro? Toca otra vez'; return; }
      await q(sb.from('posts').delete().eq('id', el.dataset.id));
      toast('Publicación borrada'); refresh();
    }),
    'borrar-comentario': (el) => busy(el, async () => { await q(sb.from('comentarios').delete().eq('id', el.dataset.id)); await loadComments(el.dataset.post); }),
    'borrar-resena': (el) => busy(el, async () => { await q(sb.from('resenas').delete().eq('id', el.dataset.id)); RATINGS = null; toast('Reseña borrada'); refresh(); }),
    'ocultar-post': (el) => busy(el, async () => { await q(sb.from('posts').update({ oculto: el.dataset.v === '1' }).eq('id', el.dataset.id)); refresh(); }),
    'desactivar-cuarto': (el) => busy(el, async () => { await q(sb.from('cuartos').update({ activo: false }).eq('id', el.dataset.id)); CUARTOS = null; toast('Anuncio desactivado'); location.hash = '#/cuartos'; }),
    'reportar': (el) => busy(el, async () => {
      if (!SESSION) { openModal(lockBox('Inicia sesión para reportar', 'Así evitamos reportes falsos.', '<a class="btn btn-primary" href="#/registro" data-act="close-modal">Entrar</a>')); return; }
      await q(sb.from('reportes').insert({ tipo: el.dataset.tipo, ref: el.dataset.id }));
      toast('Gracias. Lo revisaremos pronto.');
    }),
    'otro-correo': () => { SENT_TO = ''; render(); },
    'logout': (el) => busy(el, async () => { await sb.auth.signOut(); toast('Sesión cerrada'); location.hash = '#/'; }),
    'borrar-cuenta': (el) => busy(el, async () => {
      if (!el.dataset.sure) { el.dataset.sure = '1'; el.textContent = '¿Seguro? Toca otra vez para borrar todo'; return; }
      try { await borrarFotos(SESSION.user.id); } catch (e) { /* sin fotos */ }
      await q(sb.rpc('borrar_mi_cuenta'));
      await sb.auth.signOut();
      toast('Tu cuenta se borró'); location.hash = '#/';
    }),
    'aprobar': (el) => busy(el, async () => {
      await q(sb.from('profiles').update({ estado: 'verificado' }).eq('id', el.dataset.id));
      try { await borrarFotos(el.dataset.id); } catch (e) { toast('Aprobado, pero no se pudieron borrar las fotos'); }
      toast('Aprobado'); refresh();
    }),
    'rechazar': (el) => busy(el, async () => {
      await q(sb.from('profiles').update({ estado: 'rechazado' }).eq('id', el.dataset.id));
      try { await borrarFotos(el.dataset.id); } catch (e) { /* sin permiso de borrar aún */ }
      toast('Rechazado'); refresh();
    }),
    'resolver': (el) => busy(el, async () => { await q(sb.from('reportes').update({ resuelto: true }).eq('id', el.dataset.id)); refresh(); })
  };

  /* ---------- Formularios ---------- */
  const FORMS = {
    'buscar': (f, v) => {
      const qs = new URLSearchParams();
      if (v.escuela) qs.set('escuela', v.escuela);
      if (v.max) qs.set('max', v.max);
      location.hash = '#/cuartos' + (qs.toString() ? '?' + qs : '');
    },
    'login': (f, v) => busy(f, async () => {
      const email = v.email.trim().toLowerCase();
      await q(sb.auth.signInWithOtp({ email, options: { emailRedirectTo: C.siteUrl, shouldCreateUser: true } }));
      SENT_TO = email; render();
    }),
    'otp': (f, v) => busy(f, async () => {
      const token = (v.token || '').replace(/\s/g, '');
      if (!token) return;
      await q(sb.auth.verifyOtp({ email: SENT_TO, token, type: 'email' }));
    }),
    'perfil': (f, v) => busy(f, async () => {
      const err = $('#reg-err');
      err.hidden = true;
      const a = age(v.dob);
      let msg = '';
      if (!v.dob || a < 13 || a > 80) msg = 'Revisa tu fecha de nacimiento. Necesitas al menos 13 años.';
      else if (!v.escuela) msg = 'Elige tu escuela.';
      else if (v.nivel === 'uni' && a < 16) msg = 'Revisa tu nivel de estudios.';
      if (msg) { err.textContent = msg; err.hidden = false; return; }
      const personal = esPersonal(SESSION.user.email);
      if (personal) await subirFotos(f);
      await q(sb.from('profiles').insert({ id: SESSION.user.id, nombre: v.nombre.trim(), alias: v.alias.trim() || null, dob: v.dob, nivel: v.nivel, escuela: v.escuela, matricula: v.matricula.trim(), metodo: personal ? 'credencial' : 'correo' }));
      await loadMe();
      toast(isVerified() ? (isAdult() ? '¡Listo! Ya eres estudiante verificado.' : '¡Listo! Ya puedes usar la comunidad y tu plan.') : 'Recibimos tu credencial. Te avisamos al aprobarla.');
      location.hash = '#/perfil';
    }),
    'reenviar': (f) => busy(f, async () => {
      await subirFotos(f);
      await q(sb.rpc('reenviar_verificacion'));
      await loadMe(); toast('Enviado. Lo revisamos pronto.'); render();
    }),
    'alias': (f, v) => busy(f, async () => {
      await q(sb.from('profiles').update({ alias: v.alias.trim() || null }).eq('id', ME.id));
      await loadMe(); toast('Guardado'); refresh();
    }),
    'resena': (f, v) => busy(f, async () => {
      await q(sb.from('resenas').insert({ cuarto_id: f.dataset.id, estrellas: Number(v.estrellas), texto: v.texto.trim() }));
      RATINGS = null; toast('¡Gracias por tu reseña!'); refresh();
    }),
    'quiz': (f, v) => busy(f, async () => {
      const row = { user_id: ME.id, presupuesto: Number(v.presupuesto), horario: v.horario, limpieza: Number(v.limpieza), fiestas: Number(v.fiestas), mascotas: v.mascotas, fuma: v.fuma === 'si', busca: v.busca.trim() || null, bio: v.bio.trim() || null, updated_at: new Date().toISOString() };
      await q(sb.from('roomies').upsert(row));
      if (parse().q.editar) location.hash = '#/roomies'; else render();
    }),
    'mueble': (f, v) => busy(f, async () => {
      await q(sb.from('muebles').insert({ titulo: v.titulo.trim(), precio: Number(v.precio), categoria: v.categoria, estado: v.estado }));
      toast('¡Tu mueble ya está publicado!'); CAT = ''; refresh();
    }),
    'post': (f, v) => busy(f, async () => {
      await q(sb.from('posts').insert({ tag: v.tag, titulo: v.titulo.trim(), texto: v.texto.trim() }));
      f.reset(); TAG = '';
      document.querySelectorAll('[data-act="tag"]').forEach((b) => b.classList.toggle('on', b.dataset.tag === ''));
      $('#posts').innerHTML = await loadPosts(); toast('Publicado');
    }),
    'comentario': (f, v) => busy(f, async () => {
      await q(sb.from('comentarios').insert({ post_id: f.dataset.id, texto: v.texto.trim() }));
      await loadComments(f.dataset.id);
      const inp = $('#com-' + f.dataset.id + ' input'); if (inp) inp.focus();
    }),
    'msg': (f, v) => busy(f, async () => {
      const t = (v.t || '').trim();
      if (!t) return;
      await q(sb.from('mensajes').insert({ conversacion_id: f.dataset.id, texto: t }));
      f.reset(); await pollMsgs(); f.t.focus();
    }),
    'aliado': (f, v) => busy(f, async () => {
      await q(sb.from('aliados').insert({ nombre: v.nombre.trim(), tipo: v.tipo, contacto: v.contacto.trim(), zona: v.zona.trim() || null }));
      f.reset(); toast('¡Gracias! Te contactaremos pronto.');
    }),
    'nuevo-cuarto': (f, v) => busy(f, async () => {
      const row = { titulo: v.titulo.trim(), zona: v.zona.trim(), escuela: v.escuela, minutos: v.minutos ? Number(v.minutos) : null, precio: Number(v.precio), tipo: v.tipo, amueblado: !!v.amueblado, sin_aval: !!v.sin_aval, verificado: !!v.verificado, reglas: v.reglas.trim() || null, servicios: v.servicios.split(',').map((s) => s.trim()).filter(Boolean), hue: Math.floor(Math.random() * 360) };
      const c = await q(sb.from('cuartos').insert(row).select('id').single());
      if (v.contacto.trim()) await q(sb.from('cuartos_contacto').insert({ cuarto_id: c.id, contacto: v.contacto.trim() }));
      CUARTOS = null; toast('Cuarto publicado'); location.hash = '#/cuarto/' + c.id;
    })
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
      L.budget = b; saveLocal();
      $('#bud-res').innerHTML = budgetResult(b);
    }
  };

  /* ---------- Eventos globales ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && ACTS[el.dataset.act]) {
      if (el.tagName !== 'A') e.preventDefault();
      ACTS[el.dataset.act](el);
      return;
    }
    if (e.target.id === 'modal') closeModal();
    if (e.target.closest('#nav a')) { const n = $('#nav'); if (n) n.classList.remove('open'); }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('form');
    if (!f || !f.dataset.form) return;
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
    L.checklist[id] = e.target.checked; saveLocal();
    const total = D.checklist.reduce((a, g) => a + g.items.length, 0);
    const done = Object.keys(L.checklist).filter((k) => L.checklist[k]).length;
    $('#bar').style.width = (done / total * 100) + '%';
    $('#pct').textContent = Math.round(done / total * 100) + '%';
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

  /* ---------- Sesión ---------- */
  async function loadMe() {
    if (!SESSION) { ME = null; return; }
    ME = await q(sb.from('profiles').select('*').eq('id', SESSION.user.id).maybeSingle());
    if (ME && ME.metodo === 'correo' && ME.estado === 'verificado' && ME.vence) {
      const dias = (new Date(ME.vence) - new Date()) / 864e5;
      if (dias < 30) {
        try { await q(sb.rpc('renovar_verificacion')); ME = await q(sb.from('profiles').select('*').eq('id', SESSION.user.id).maybeSingle()); } catch (e) { /* se intenta la próxima vez */ }
      }
    }
  }

  async function init() {
    $('#footer-logo').innerHTML = ic('logo', 20, 'stroke-width="2.4"');
    $('#year').textContent = new Date().getFullYear();
    window.addEventListener('hashchange', () => render());
    if (!READY) { render(); return; }
    const { data } = await sb.auth.getSession();
    SESSION = data.session;
    const codigo = /[?&]code=([^&#]+)/.exec(location.search);
    if (codigo && !SESSION) {
      try { const r = await sb.auth.exchangeCodeForSession(decodeURIComponent(codigo[1])); if (!r.error) SESSION = r.data.session; } catch (e) { console.error(e); }
    }
    const vieneDeCorreo = /access_token=|error_description=/.test(location.hash) || /[?&](code|error)=/.test(location.search);
    if (vieneDeCorreo) {
      const errLink = /error_description=([^&]+)/.exec(location.hash) || (codigo && !SESSION);
      history.replaceState(null, '', location.pathname + '#/registro');
      if (errLink && !SESSION) setTimeout(() => toast('El enlace ya no sirve (caducó o ya se usó). Pide uno nuevo.'), 300);
    }
    try { await loadMe(); } catch (e) { console.error(e); }
    if (SESSION && !ME && !/^#\/(registro|privacidad)/.test(location.hash)) location.hash = '#/registro';
    sb.auth.onAuthStateChange((ev, s) => {
      const before = SESSION && SESSION.user.id;
      SESSION = s;
      if ((s && s.user.id) === before) return;
      setTimeout(async () => {
        try { await loadMe(); } catch (e) { console.error(e); }
        SENT_TO = '';
        if (SESSION && !ME) { if (location.hash !== '#/registro') { location.hash = '#/registro'; return; } }
        render();
      }, 0);
    });
    render();
  }
  init();
})();
