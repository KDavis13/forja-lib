/*! Lannita Codes · https://lannitacodes.tumblr.com/ · editor de tablillas (Forja 0.2.0) · módulos: pestanas, copiar, personalizar, insertar, editar */
(function () {
var propios = [];
/* =============================================================================
 * Forja · núcleo de la librería (window.FORJA)
 * -----------------------------------------------------------------------------
 * Utilidades para skins y scripts de Foroactivo. Sin dependencias (jQuery 1.7
 * de Foroactivo NO se usa). Funciona en cualquier skin, no solo en las de Forja.
 *
 * Configuración: define window.FORJA_CONFIG antes de cargar la librería, o
 * llama a FORJA.configurar({...}) después. Ver docs/libreria.md.
 * ========================================================================== */
(function (w, d) {
  'use strict';
  if (w.FORJA && w.FORJA.version) return;

  var modulos = [];
  var DEFECTO = {
    skin: (d.documentElement.getAttribute('data-fj-skin') || 'forja'),
    modulos: null,            // null = todos los registrados; o lista de nombres
    pausa: 300,               // ms entre peticiones encadenadas a otras páginas
    cacheMinutos: 10,         // caché de páginas traídas (sessionStorage)
    modos: ['oscuro', 'claro'],
    modoInicial: null,        // null = el del <html data-fj-mode>; 'sistema' = prefers-color-scheme
    temas: [],                // subtemas disponibles (data-fj-theme)
    tamanos: [0.9, 1, 1.07, 1.14],
    staff: [],                // [{ id, nombre, rol, color, avatar }]
    selectorAvatarPerfil: '#profile-advanced-right .module img, #profile-advanced-right img, .profile-avatar img, dl.left-box dt img',
    tooltips: '[data-fj-tip]',
    depurar: false
  };

  var F = {
    version: '0.2.0',
    config: {},
    _modulos: modulos
  };

  function mezclar(destino, origen) {
    for (var k in origen) if (Object.prototype.hasOwnProperty.call(origen, k)) destino[k] = origen[k];
    return destino;
  }
  F.configurar = function (obj) { mezclar(F.config, obj || {}); return F.config; };
  F.configurar(DEFECTO);
  if (w.FORJA_CONFIG) F.configurar(w.FORJA_CONFIG);

  F.log = function () { if (F.config.depurar && w.console) console.log.apply(console, ['[forja]'].concat([].slice.call(arguments))); };

  /* --- Listo (DOM) ------------------------------------------------------- */
  F.listo = function (fn) {
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', fn);
    else fn();
  };

  /* --- Selección ---------------------------------------------------------- */
  F.$ = function (sel, raiz) { return (raiz || d).querySelector(sel); };
  F.$$ = function (sel, raiz) { return [].slice.call((raiz || d).querySelectorAll(sel)); };

  /* --- Texto ---------------------------------------------------------------- */
  F.slug = function (s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  };

  /* --- Iconos de Lannita Icons -------------------------------------------------
   * "li-crown" (contorno) o "li-heraldic li-wolf" (heráldico) → url("…/icons/outline/crown.svg") para usarlo como máscara
   * (-webkit-mask: <url> center/contain). La hoja #fj-lannita-icons (la pone build.mjs en overall_header) dice dónde están. */
  F.iconoLannita = function (valor) {
    var l = d.getElementById('fj-lannita-icons'), base = l ? l.href.replace(/css\/lannita-icons\.css.*$/, '') : '';
    var partes = String(valor || '').split(/\s+/), heraldico = partes.indexOf('li-heraldic') !== -1;
    var nombre = partes.filter(function (c) { return c.indexOf('li-') === 0 && c !== 'li-heraldic'; })[0];
    if (!nombre || !base) return null;
    return 'url("' + base + 'icons/' + (heraldico ? 'heraldic' : 'outline') + '/' + nombre.slice(3).replace(/[^a-z0-9-]/g, '') + '.svg")';
  };

  /* --- Página actual -------------------------------------------------------- */
  F.pagina = (function () {
    var p = w.location.pathname, m;
    var r = { ruta: p, tipo: 'otra', id: null };
    if (p === '/' || p === '/forum' || p === '/index.htm' || p === '/index.php') r.tipo = 'indice';
    else if ((m = p.match(/^\/f(\d+)/))) { r.tipo = 'foro'; r.id = +m[1]; }
    else if ((m = p.match(/^\/t(\d+)/))) { r.tipo = 'tema'; r.id = +m[1]; }
    else if ((m = p.match(/^\/u(\d+)/))) { r.tipo = 'perfil'; r.id = +m[1]; }
    else if ((m = p.match(/^\/g(\d+)/))) { r.tipo = 'grupo'; r.id = +m[1]; }
    else if ((m = p.match(/^\/h(\d+)/))) { r.tipo = 'html'; r.id = +m[1]; }
    else if (/^\/post/.test(p)) r.tipo = 'publicar';
    else if (/^\/privmsg/.test(p)) r.tipo = 'mp';
    else if (/^\/memberlist/.test(p)) r.tipo = 'miembros';
    else if (/^\/groups/.test(p)) r.tipo = 'grupos';
    else if (/^\/search/.test(p)) r.tipo = 'buscar';
    else if (/^\/portal/.test(p)) r.tipo = 'portal';
    else if (/^\/profile/.test(p)) r.tipo = 'editar-perfil';
    else if (/^\/(login|register)/.test(p)) r.tipo = 'acceso';
    var forzada = d.documentElement.getAttribute('data-fj-pagina'); // para vistas previas y páginas HTML
    if (forzada) r.tipo = forzada;
    return r;
  })();

  /* --- Usuario actual (de _userdata) ---------------------------------------- */
  F.usuario = (function () {
    var u = w._userdata || {};
    return {
      conectado: u.session_logged_in === 1 || u.session_logged_in === '1',
      id: +u.user_id || -1,
      nombre: u.username || '',
      nivel: +u.user_level || 0,          // 1 = admin, 2 = moderador
      avatar: u.avatar_link || '',
      avatarHtml: u.avatar || '',
      color: u.groupcolor ? '#' + String(u.groupcolor).replace('#', '') : '',
      mensajes: +u.user_posts || 0,
      mp: +u.user_nb_privmsg || 0,
      toolbar: u.activate_toolbar === 1 || u.activate_toolbar === '1',
      toolbarFija: u.fix_toolbar === 1 || u.fix_toolbar === '1'
    };
  })();

  /* --- Almacenamiento local seguro ------------------------------------------- */
  function clave(k) { return 'fj:' + F.config.skin + ':' + k; }
  F.guardar = function (k, v) { try { w.localStorage.setItem(clave(k), JSON.stringify(v)); } catch (e) { /* navegación privada */ } };
  F.leer = function (k, defecto) {
    try { var v = w.localStorage.getItem(clave(k)); return v === null ? defecto : JSON.parse(v); } catch (e) { return defecto; }
  };

  /* --- Traer otras páginas del foro (cola + caché) ---------------------------- */
  var cola = Promise.resolve();
  F.traer = function (url, opciones) {
    opciones = opciones || {};
    var minutos = opciones.cacheMinutos != null ? opciones.cacheMinutos : F.config.cacheMinutos;
    var kc = 'fj:pag:' + url;
    if (minutos > 0) {
      try {
        var c = JSON.parse(w.sessionStorage.getItem(kc) || 'null');
        if (c && Date.now() - c.t < minutos * 60000) return Promise.resolve(new DOMParser().parseFromString(c.h, 'text/html'));
      } catch (e) { /* sin caché */ }
    }
    var p = cola.then(function () {
      return fetch(url, { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status + ' en ' + url);
        return r.text();
      }).then(function (html) {
        if (minutos > 0) { try { w.sessionStorage.setItem(kc, JSON.stringify({ t: Date.now(), h: html })); } catch (e) { /* lleno */ } }
        return new DOMParser().parseFromString(html, 'text/html');
      });
    });
    cola = p.catch(function () {}).then(function () { return new Promise(function (ok) { setTimeout(ok, F.config.pausa); }); });
    return p;
  };

  /* --- Color: lee el color de grupo de un nombre de usuario ------------------ */
  F.colorDe = function (el) {
    if (!el) return '';
    var con = el.matches && el.matches('[style*="color"]') ? el : el.querySelector('[style*="color"]');
    if (!con) return '';
    var m = con.getAttribute('style').match(/color\s*:\s*([^;]+)/i);
    return m ? m[1].trim() : '';
  };

  F.vars = function (el, obj) { for (var k in obj) el.style.setProperty(k, obj[k]); };

  /* --- Módulos ---------------------------------------------------------------- */
  F.modulo = function (nombre, fn) { modulos.push({ nombre: nombre, fn: fn }); };
  F.arrancar = function () {
    var activos = F.config.modulos;
    modulos.forEach(function (m) {
      if (activos && activos.indexOf(m.nombre) === -1) return;
      try { m.fn(F); F.log('módulo', m.nombre); }
      catch (e) { if (w.console) console.warn('[forja] el módulo ' + m.nombre + ' falló:', e); }
    });
    d.documentElement.classList.add('fj-listo');
  };

  w.FORJA = F;
})(window, document);

(function (FORJA) {
/* pestanas · pestañas accesibles para tablones, baúles, fichas… también dentro de mensajes.
 * <div data-fj-tabs>
 *   <button data-fj-tab="a">Uno</button> <button data-fj-tab="b">Dos</button>
 *   <div data-fj-panel="a">…</div> <div data-fj-panel="b">…</div>
 * </div>
 * La primera pestaña se abre sola. Con data-fj-tabs="nombre" se recuerda la última abierta.
 * Funciona en contenido cargado después: escucha clics en todo el documento. */
FORJA.modulo('pestanas', function (F) {
  function grupoDe(el) { return el.closest('[data-fj-tabs]'); }
  function propios(grupo, sel) { return F.$$(sel, grupo).filter(function (x) { return grupoDe(x) === grupo; }); }

  function abrir(grupo, id, guardar) {
    var tabs = propios(grupo, '[data-fj-tab]');
    var panels = propios(grupo, '[data-fj-panel]');
    if (!tabs.some(function (t) { return t.getAttribute('data-fj-tab') === id; })) id = tabs[0] && tabs[0].getAttribute('data-fj-tab');
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-fj-tab') === id;
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
      t.classList.toggle('is-activa', on);
    });
    panels.forEach(function (p) {
      var on = p.getAttribute('data-fj-panel') === id;
      p.setAttribute('role', 'tabpanel');
      p.hidden = !on;
      p.classList.toggle('is-activa', on);
    });
    var nombre = grupo.getAttribute('data-fj-tabs');
    if (guardar && nombre) F.guardar('tab:' + nombre, id);
  }

  function preparar(raiz) {
    F.$$('[data-fj-tabs]', raiz).forEach(function (g) {
      if (g.__fjTabs) return;
      g.__fjTabs = true;
      var nombre = g.getAttribute('data-fj-tabs');
      var marcada = propios(g, '[data-fj-tab][aria-selected="true"]')[0];
      abrir(g, (nombre && F.leer('tab:' + nombre, null)) || (marcada && marcada.getAttribute('data-fj-tab')));
    });
  }
  preparar(document);
  F.pestanas = preparar;

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-fj-tab]');
    if (!t || !grupoDe(t)) return;
    e.preventDefault();
    abrir(grupoDe(t), t.getAttribute('data-fj-tab'), true);
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target.closest && e.target.closest('[data-fj-tab]');
    if (!t || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    var g = grupoDe(t), tabs = propios(g, '[data-fj-tab]'), i = tabs.indexOf(t);
    var sig = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    abrir(g, sig.getAttribute('data-fj-tab'), true);
    sig.focus();
  });
});

/* copiar · botón «Copiar» en los bloques de código de los mensajes ([code] de Foroactivo) y en
 * cualquier botón con data-fj-copiar="selector". Pensado para los temas de «códigos de tablillas»:
 * el usuario copia la tablilla entera con un clic.
 *   <button data-fj-copiar="#mi-tablilla">Copiar</button>
 * Textos: config.textoCopiar / config.textoCopiado. */
FORJA.modulo('copiar', function (F) {
  var txtCopiar = F.config.textoCopiar || 'Copiar';
  var txtHecho = F.config.textoCopiado || 'Copiado';

  function copiar(texto, boton) {
    var hecho = function () {
      if (!boton) return;
      var antes = boton.textContent;
      boton.textContent = txtHecho;
      boton.classList.add('is-hecho');
      setTimeout(function () { boton.textContent = antes; boton.classList.remove('is-hecho'); }, 1600);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(texto).then(hecho, function () { respaldo(texto); hecho(); });
    } else { respaldo(texto); hecho(); }
  }
  function respaldo(texto) {
    var t = document.createElement('textarea');
    t.value = texto; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch (e) { /* nada más que hacer */ }
    document.body.removeChild(t);
  }
  F.copiar = copiar;

  F.$$('dl.codebox').forEach(function (caja) {
    var codigo = caja.querySelector('code, .cont_code');
    var dt = caja.querySelector('dt');
    if (!codigo || !dt || caja.querySelector('.fj-copiar')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'fj-copiar'; b.textContent = txtCopiar;
    b.addEventListener('click', function () { copiar(codigo.innerText, b); });
    dt.appendChild(b);
  });

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fj-copiar]');
    if (!b) return;
    var obj = document.querySelector(b.getAttribute('data-fj-copiar'));
    if (obj) copiar(obj.value != null && obj.tagName === 'TEXTAREA' ? obj.value : obj.innerText, b);
  });
});

/* personalizar · editor visual de tablillas. En cada bloque de código que contiene una tablilla ([code] con
 * class="fj-tb…") añade el botón «Personalizar»: abre la tablilla en una ventana, se escribe encima de ella como en
 * un documento y, en el panel, se cambian el color, las imágenes, los enlaces, los estados y las filas. «Copiar el
 * código» devuelve el HTML limpio, cada bloque en una línea (Foroactivo convierte los saltos en <br>).
 * Textos: config.personalizar = { boton: 'Personalizar' } */
FORJA.modulo('personalizar', function (F) {
  var opc = F.config.personalizar || {};
  var d = document;
  var VARS_COLOR = /^--(tb-color|tb-voz|tb-oro|c-color|g-color)$/;
  var VARS_IMG = /^--(tb-img|tb-portada|foto|rel|c-img|b-img)$/;
  var NOMBRES = { '--tb-color': 'Color de acento', '--tb-voz': 'Color de los diálogos', '--tb-oro': 'Color de los filos', '--tb-img': 'Imagen principal o retrato', '--tb-portada': 'Imagen de cabecera', '--foto': 'Retrato', '--rel': 'Retrato', '--c-color': 'Color de la casa', '--c-img': 'Imagen de la casa', '--g-color': 'Color del grupo', '--b-img': 'Imagen' };
  var ESTADOS = { 'is-ocupado': 'Ocupado', 'is-reservado': 'Reservado', 'is-libre': 'Libre' };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); };

  function variables(el) {
    var out = [], st = el.getAttribute('style') || '';
    st.split(';').forEach(function (par) {
      var i = par.indexOf(':'); if (i < 0) return;
      var k = par.slice(0, i).trim(), v = par.slice(i + 1).trim();
      if (VARS_COLOR.test(k) || VARS_IMG.test(k)) out.push([k, v]);
    });
    return out;
  }
  // cualquier color CSS (también oklch o var()) a #rrggbb, pintándolo en un píxel
  function aHex(v, ctx) {
    var el = d.createElement('i');
    el.style.color = v; (ctx || d.body).appendChild(el);
    var col = getComputedStyle(el).color; el.remove();
    var c = d.createElement('canvas'); c.width = c.height = 1;
    var x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 1, 1);
    var p = x.getImageData(0, 0, 1, 1).data;
    return '#' + [p[0], p[1], p[2]].map(function (n) { return ('0' + n.toString(16)).slice(-2); }).join('');
  }
  function campoVar(el, k, v) {
    var id = 'fjp' + Math.random().toString(36).slice(2, 8), html;
    if (k === '--tb-color') return campoAcento(el);
    if (VARS_COLOR.test(k)) html = '<input type="color" id="' + id + '" value="' + aHex(v, el) + '">';
    else html = '<input type="url" id="' + id + '" placeholder="https://…" value="' + esc((v.match(/url\(\s*['"]?([^'")]*)/) || [])[1] || '') + '">';
    var p = d.createElement('div');
    p.className = 'fj-pers__campo';
    p.innerHTML = '<label for="' + id + '">' + (NOMBRES[k] || k) + '</label>' + html;
    var inp = p.querySelector('#' + id);
    inp.addEventListener('input', function () {
      el.style.setProperty(k, VARS_COLOR.test(k) ? inp.value : (inp.value ? 'url(' + inp.value.trim() + ')' : 'none'));
    });
    return p;
  }

  // Colores de los grupos del foro: los nombres de la leyenda del índice llevan su color en style
  var grupos = null;
  function coloresDeGrupos(listo) {
    if (grupos) return listo(grupos);
    F.traer('/').then(function (doc) {
      var vistos = {};
      grupos = [];
      F.$$('a[href^="/g"]', doc).forEach(function (a) {
        var n = a.textContent.trim(), c = F.colorDe(a);
        if (!n || !c || vistos[n] || !/^\/g\d+-/.test(a.getAttribute('href'))) return;
        vistos[n] = 1; grupos.push([n, aHex(c)]);
      });
      listo(grupos);
    }).catch(function () { listo(grupos = []); });
  }

  /* Color de acento: el del perfil de quien escribe (se cambia en su perfil), el de un grupo o uno elegido aquí.
   * Con «perfil» la tablilla no lleva --tb-color; con las otras dos lo lleva fijo. */
  function campoAcento(el) {
    var n = 'fja' + Math.random().toString(36).slice(2, 8);
    var actual = (el.getAttribute('style') || '').match(/--tb-color\s*:\s*([^;]+)/);
    var p = d.createElement('div');
    p.className = 'fj-pers__campo fj-pers__acento';
    p.innerHTML = '<span class="fj-pers__titulo">Color de acento</span>' +
      '<label class="fj-pers__op"><input type="radio" name="' + n + '" value="perfil"> Mi color <i class="fj-pers__muestra" data-m="perfil"></i></label>' +
      '<p class="fj-pers__nota" data-nota>Es el campo «Color» de <a href="/profile?mode=editprofile" target="_blank" rel="noopener">tu perfil</a>: cámbialo allí y cambiarán todas tus tablillas.</p>' +
      '<label class="fj-pers__op"><input type="radio" name="' + n + '" value="grupo"> El de un grupo</label>' +
      '<select data-grupos disabled><option>Cargando grupos…</option></select>' +
      '<label class="fj-pers__op"><input type="radio" name="' + n + '" value="otro"> Otro</label>' +
      '<input type="color" data-otro value="' + aHex(actual ? actual[1] : 'var(--tb-color)', el) + '">';
    var radios = F.$$('input[type="radio"]', p), sel = p.querySelector('[data-grupos]'), otro = p.querySelector('[data-otro]');
    var muestra = p.querySelector('[data-m="perfil"]'), nota = p.querySelector('[data-nota]');
    function marcar(v) { radios.forEach(function (r) { r.checked = r.value === v; }); }
    function aplicar() {
      var v = (radios.filter(function (r) { return r.checked; })[0] || {}).value;
      if (v === 'perfil') el.style.removeProperty('--tb-color');
      if (v === 'grupo' && sel.value) el.style.setProperty('--tb-color', sel.value);
      if (v === 'otro') el.style.setProperty('--tb-color', otro.value);
    }
    radios.forEach(function (r) { r.addEventListener('change', aplicar); });
    sel.addEventListener('change', function () { marcar('grupo'); aplicar(); });
    otro.addEventListener('input', function () { marcar('otro'); aplicar(); });
    marcar(actual ? 'otro' : 'perfil');
    colorPropio(function (c) {
      if (c) { muestra.style.background = c; return; }
      muestra.hidden = true;
      nota.innerHTML = 'Aún no tienes color: ponlo en el campo «Color» de <a href="/profile?mode=editprofile" target="_blank" rel="noopener">tu perfil</a> (por ejemplo #c0504d). Mientras, se usa el de tu grupo.';
    });
    coloresDeGrupos(function (lista) {
      sel.disabled = !lista.length;
      sel.innerHTML = lista.length ? lista.map(function (g) { return '<option value="' + g[1] + '" style="color:' + g[1] + '">' + esc(g[0]) + '</option>'; }).join('') : '<option>No hay grupos con color</option>';
      if (actual) {
        var hex = aHex(actual[1], el);
        var g = lista.filter(function (x) { return x[1] === hex; })[0];
        if (g) { sel.value = g[1]; marcar('grupo'); }
      }
    });
    return p;
  }

  // Elementos de texto editables: los que tienen texto propio, sin ser decoración ni el crédito
  function marcarEditables(raiz) {
    F.$$('*', raiz).forEach(function (el) {
      if (el.closest('.fj-tb__credito, [aria-hidden="true"], .fj-ico') || el.closest('[contenteditable]')) return;
      var propio = [].some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); });
      if (propio || (!el.children.length && /^(B|I|EM|STRONG|SPAN|A|P|H3|H4|LI|DT|DD|TIME|SMALL|BUTTON|BLOCKQUOTE)$/.test(el.tagName))) {
        el.setAttribute('contenteditable', 'true');
        el.setAttribute('spellcheck', 'true');
      }
    });
  }

  // ── BBCode ⇄ HTML ───────────────────────────────────────────────────────────────────────────────────────────────
  // En el código que se entrega, el formato de texto va en BBCode ([b] [i] [u] [size] [font] [color] [quote] [spoiler]):
  // se entiende en el editor de Foroactivo y se puede retocar sin saber HTML. El tachado no existe en el BBCode del foro: va como <s>.
  // Solo se convierten los elementos con data-fj-bb (los que nacen de BBCode o de la barra); el HTML propio de la tablilla no se toca.
  var TAGS_BB = /^(STRONG|B|I|EM|U|S|STRIKE|DEL|SPAN|FONT)$/;
  function bbAHtml(s) {
    var pila = [];
    return String(s).replace(/\[(\/?)(b|i|u|size|font|color|quote|spoiler)(?:=("?)([^\]"]*)\3)?\]/gi, function (m, cierra, tag, q, val) {
      tag = tag.toLowerCase();
      if (cierra) {
        var i = pila.lastIndexOf(tag); if (i < 0) return m;
        var salida = ''; while (pila.length > i) { var x = pila.pop(); salida += CIERRA[x]; } return salida;
      }
      pila.push(tag);
      var v = esc(val || '');
      if (tag === 'b') return '<strong data-fj-bb>';
      if (tag === 'i') return '<i data-fj-bb>';
      if (tag === 'u') return '<u data-fj-bb>';
      if (tag === 'size') return '<span data-fj-bb style="font-size:' + (parseInt(val, 10) || 14) + 'px">';
      if (tag === 'font') return '<span data-fj-bb style="font-family:\'' + v + '\'">';
      if (tag === 'color') return '<span data-fj-bb style="color:' + v + '">';
      if (tag === 'quote') return '<blockquote data-fj-bb data-autor="' + v + '"><div>';
      return '<dl class="codebox spoiler" data-fj-bb><dt class="spoiler_title">' + (v || 'Spoiler') + '</dt><dd><div class="spoiler_content">';
    }) + pila.reverse().map(function (x) { return CIERRA[x]; }).join('');
  }
  var CIERRA = { b: '</strong>', i: '</i>', u: '</u>', size: '</span>', font: '</span>', color: '</span>', quote: '</div></blockquote>', spoiler: '</div></dd></dl>' };
  function aHexSimple(v) {
    var m = String(v).match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
    return m ? '#' + [m[1], m[2], m[3]].map(function (n) { return ('0' + (+n).toString(16)).slice(-2); }).join('') : v;
  }
  function envolver(el, abre, cierra, origen) {
    var f = d.createDocumentFragment(); origen = origen || el;
    f.appendChild(d.createTextNode(abre));
    while (origen.firstChild) f.appendChild(origen.firstChild);
    f.appendChild(d.createTextNode(cierra));
    el.replaceWith(f);
  }
  function htmlABB(c) {
    F.$$('[data-fj-bb]', c).reverse().forEach(function (el) {
      var tag = el.tagName;
      if (tag === 'STRONG' || tag === 'B') return envolver(el, '[b]', '[/b]');
      if (tag === 'I' || tag === 'EM') return envolver(el, '[i]', '[/i]');
      if (tag === 'U') return envolver(el, '[u]', '[/u]');
      if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') { var s = d.createElement('s'); while (el.firstChild) s.appendChild(el.firstChild); return el.replaceWith(s); }
      if (tag === 'SPAN' || tag === 'FONT') {
        var st = el.style, a = '', z = '';
        var px = parseFloat(st.fontSize) || (el.getAttribute('size') && 0);
        if (px) { a += '[size=' + Math.max(7, Math.min(29, Math.round(px))) + ']'; z = '[/size]' + z; }
        var fam = st.fontFamily || el.getAttribute('face') || '';
        if (fam) { a += '[font=' + fam.split(',')[0].replace(/["']/g, '').trim() + ']'; z = '[/font]' + z; }
        var col = st.color || el.getAttribute('color') || '';
        if (col) { a += '[color=' + aHexSimple(col) + ']'; z = '[/color]' + z; }
        return envolver(el, a, z);
      }
      if (tag === 'BLOCKQUOTE') {
        var cuerpo = el.querySelector('div') || el, au = (el.getAttribute('data-autor') || '').trim();
        F.$$('cite', cuerpo).forEach(function (x) { x.remove(); });
        return envolver(el, au ? '[quote="' + au + '"]' : '[quote]', '[/quote]', cuerpo);
      }
      if (tag === 'DL') {
        var ti = ((el.querySelector('dt') || {}).textContent || '').replace(/:\s*$/, '').trim();
        return envolver(el, ti && ti !== 'Spoiler' ? '[spoiler="' + ti + '"]' : '[spoiler]', '[/spoiler]', el.querySelector('.spoiler_content') || el.querySelector('dd') || el);
      }
    });
    F.$$('[data-fj-bb], [data-fj-h], [data-autor]', c).forEach(function (e) { e.removeAttribute('data-fj-bb'); e.removeAttribute('data-fj-h'); e.removeAttribute('data-autor'); });
  }

  function limpiar(raiz) {
    var c = raiz.cloneNode(true);
    htmlABB(c);
    F.$$('[data-fj-h]', c).forEach(function (e) { e.removeAttribute('data-fj-h'); });
    F.$$('[contenteditable]', c).concat([c]).forEach(function (e) { e.removeAttribute('contenteditable'); e.removeAttribute('spellcheck'); });
    F.$$('[data-fj-tab], [data-fj-panel]', c).forEach(function (e) {
      ['role', 'aria-selected', 'tabindex', 'hidden', 'aria-controls', 'aria-labelledby'].forEach(function (a) { e.removeAttribute(a); });
      e.classList.remove('is-activa'); if (!e.className) e.removeAttribute('class');
    });
    F.$$('.fj-pers__sel', c).forEach(function (e) { e.classList.remove('fj-pers__sel'); });
    F.$$('[style=""], [class=""]', c).forEach(function (e) { if (e.getAttribute('style') === '') e.removeAttribute('style'); if (e.getAttribute('class') === '') e.removeAttribute('class'); });
    c.removeAttribute('data-fj-pers');
    // Cada párrafo, lista o cita de un texto va en su propia línea (se edita cómodo en el código); Foroactivo pone un <br>
    // entre ellos y la hoja de las tablillas lo oculta. Se marca con un carácter de control hasta quitar los demás saltos.
    F.$$('.fj-tb__texto', c).forEach(function (t) {
      [].slice.call(t.children).forEach(function (h, i) { if (i) t.insertBefore(c.ownerDocument.createTextNode('\u0001'), h); });
    });
    var abre = c.outerHTML.slice(0, c.outerHTML.indexOf('>') + 1);
    var hijos = [].map.call(c.children, function (h) { return h.outerHTML.replace(/\s*\n\s*/g, '').replace(/\u0001/g, '\n'); });
    return abre + '\n' + hijos.join('\n') + '\n</div>';
  }

  var miColor = null;
  function colorPropio(listo) {
    if (miColor !== null) return listo(miColor);
    var mio = F.$('[data-fj-post] .fj-post__name a[href="/u' + ((window._userdata || {}).user_id) + '"]');
    var post = mio && mio.closest('[data-fj-post]');
    if (post && post.style.getPropertyValue('--fj-autor-color')) return listo(miColor = post.style.getPropertyValue('--fj-autor-color'));
    var id = (window._userdata || {}).user_id, campo = (F.config.ficha || {}).color || 'color';
    if (!id || id < 1) return listo(miColor = '');
    F.traer('/u' + id).then(function (doc) {
      var v = '';
      F.$$('dl, .fj-field', doc).forEach(function (dl) {
        var et = dl.querySelector('dt, .label');
        if (et && F.slug(et.textContent.replace(/:\s*$/, '')) === campo) v = (dl.querySelector('dd, .fj-field__value') || {}).textContent || '';
      });
      v = v.replace(/\s+/g, '');
      listo(miColor = (v && window.CSS && CSS.supports('color', v)) ? v : '');
    }).catch(function () { listo(miColor = ''); });
  }

  function abrir(html, extra) {
    extra = extra || {};
    var capa = d.createElement('div');
    capa.className = 'fj-pers';
    capa.innerHTML = '<div class="fj-pers__ventana" role="dialog" aria-modal="true" aria-label="Personalizar tablilla">' +
      '<div class="fj-pers__lienzo"><div class="fj-pers__barra" role="toolbar" aria-label="Formato del texto"></div><p class="fj-pers__ayuda">Escribe directamente sobre la tablilla. Selecciona un texto y usa la barra para darle formato; pulsa un párrafo, un enlace o una fila para ver sus opciones.</p><div class="fj-pers__obra postbody"><div class="content"></div></div></div>' +
      '<aside class="fj-pers__panel"><h3>Personalizar</h3><div class="fj-pers__globales"></div><div class="fj-pers__local"></div>' +
      '<div class="fj-pers__acciones">' + (extra.insertar ? '<button type="button" class="fj-pers__insertar">' + esc(extra.etiqueta || 'Insertar en el mensaje') + '</button>' : '') + '<button type="button" class="fj-pers__copiar">Copiar el código</button><button type="button" class="fj-pers__cerrar">Cerrar</button></div></aside></div>';
    d.body.appendChild(capa);
    var cont = capa.querySelector('.content');
    // Como Foroactivo: un salto de línea entre bloques no cuenta (la hoja oculta el <br>) y dentro de un texto es un <br>,
    // para que la vista previa se vea igual que el mensaje publicado, y el código pueda llevar un párrafo por línea.
    cont.innerHTML = bbAHtml(html.replace(/>[ \t]*\r?\n\s*</g, '><').replace(/[ \t]*\r?\n[ \t]*/g, '<br>'));
    var tb = cont.querySelector('.fj-tb');
    if (!tb) { capa.remove(); return; }
    tb.setAttribute('data-fj-pers', '');
    F.$$('*', tb).forEach(function (e) { if (!e.hasAttribute('data-fj-bb')) e.setAttribute('data-fj-h', ''); });
    if (F.pestanas) F.pestanas(cont);
    marcarEditables(tb);

    // ── barra de formato ──
    var barra = capa.querySelector('.fj-pers__barra'), ultimo = null;
    var TAMS = [10, 11, 12, 13, 14, 16, 18, 20, 24, 29];
    var FUENTES = ['Georgia', 'Times New Roman', 'Palatino Linotype', 'Arial', 'Verdana', 'Trebuchet MS', 'Courier New'];
    barra.innerHTML = '<button type="button" data-f="bold" title="Negrita"><b>N</b></button><button type="button" data-f="italic" title="Cursiva"><i>C</i></button><button type="button" data-f="underline" title="Subrayado"><u>S</u></button><button type="button" data-f="strikeThrough" title="Tachado"><s>T</s></button>' +
      '<select data-f="size" title="Tamaño del texto"><option value="">Tamaño</option>' + TAMS.map(function (n) { return '<option value="' + n + '">' + n + ' px</option>'; }).join('') + '</select>' +
      '<select data-f="font" title="Tipografía"><option value="">Tipografía</option>' + FUENTES.map(function (n) { return '<option value="' + n + '" style="font-family:\'' + n + '\'">' + n + '</option>'; }).join('') + '</select>' +
      '<label class="fj-pers__color" title="Color del texto"><input type="color" data-f="color" value="#c0504d"><span>A</span></label>' +
      '<button type="button" data-f="nota" title="Convierte el párrafo en una nota destacada (o la vuelve párrafo)">Nota</button><button type="button" data-f="quote" title="Convierte el párrafo en una cita">Cita</button><button type="button" data-f="spoiler" title="Convierte el párrafo en un spoiler">Spoiler</button><button type="button" data-f="limpiar" title="Quita el formato de la selección">Sin formato</button>';
    d.addEventListener('selectionchange', function () {
      var s = d.getSelection(); if (s.rangeCount && tb.contains(s.anchorNode) && s.anchorNode.parentElement.closest('[contenteditable]')) ultimo = s.getRangeAt(0).cloneRange();
    });
    function marcar() {
      F.$$('strong, b, i, em, u, s, strike, del, span, font', tb).forEach(function (e) {
        if (e.hasAttribute('data-fj-h') || e.hasAttribute('data-fj-bb') || e.closest('[aria-hidden="true"], .fj-tb__credito')) return;
        e.setAttribute('data-fj-bb', '');
      });
    }
    function devolverSeleccion() {
      if (!ultimo) return false;
      var s = d.getSelection(); s.removeAllRanges(); s.addRange(ultimo); return true;
    }
    function formato(f, v) {
      if (f === 'quote' || f === 'spoiler' || f === 'nota') return bloque(f);
      if (!ultimo) return;
      var raiz = ultimo.commonAncestorContainer; raiz = raiz.nodeType === 1 ? raiz : raiz.parentElement;
      var editable = raiz && raiz.closest('[contenteditable]');
      if (!editable) return;
      editable.focus({ preventScroll: true });   // el selector o el color han quitado el foco del texto: sin él execCommand no hace nada
      devolverSeleccion();
      d.execCommand('styleWithCSS', false, f === 'font' || f === 'color');
      if (f === 'size') {
        if (!v) return;
        d.execCommand('fontSize', false, '7');
        var hechos = F.$$('font[size="7"]', tb).map(function (x) { var sp = d.createElement('span'); sp.style.fontSize = v + 'px'; while (x.firstChild) sp.appendChild(x.firstChild); x.replaceWith(sp); return sp; });
        if (hechos.length) { var rg = d.createRange(); rg.setStartBefore(hechos[0].firstChild || hechos[0]); rg.setEndAfter(hechos[hechos.length - 1].lastChild || hechos[hechos.length - 1]); var sx = d.getSelection(); sx.removeAllRanges(); sx.addRange(rg); }
      } else if (f === 'font') { if (v) d.execCommand('fontName', false, v); }
      else if (f === 'color') d.execCommand('foreColor', false, v);
      else if (f === 'limpiar') { d.execCommand('removeFormat'); F.$$('[data-fj-bb]', tb).forEach(function (x) { if (!x.textContent && !x.querySelector('img')) x.remove(); }); }
      else d.execCommand(f);
      marcar();
      var s = d.getSelection(); if (s.rangeCount) ultimo = s.getRangeAt(0).cloneRange();
    }
    // Cita y spoiler envuelven el párrafo donde está el cursor
    function bloque(f) {
      var nodo = ultimo && (ultimo.startContainer.nodeType === 1 ? ultimo.startContainer : ultimo.startContainer.parentElement);
      var pr = nodo && nodo.closest('.fj-tb__texto > p');
      if (!pr) { barra.setAttribute('data-aviso', 'Pon el cursor dentro de un párrafo del texto.'); setTimeout(function () { barra.removeAttribute('data-aviso'); }, 2500); return; }
      if (f === 'nota') { pr.classList.toggle('fj-tb__aviso'); if (!pr.className) pr.removeAttribute('class'); seleccionar(pr); return; }
      var n = d.createElement(f === 'quote' ? 'blockquote' : 'dl'); n.setAttribute('data-fj-bb', '');
      if (f === 'quote') n.innerHTML = '<div>' + pr.innerHTML + '</div>';
      else { n.className = 'codebox spoiler'; n.innerHTML = '<dt class="spoiler_title">Spoiler</dt><dd><div class="spoiler_content">' + pr.innerHTML + '</div></dd>'; }
      pr.replaceWith(n); marcarEditables(tb); marcar(); seleccionar(n);
    }
    barra.addEventListener('mousedown', function (e) { if (e.target.closest('button, label') ) e.preventDefault(); });
    barra.addEventListener('click', function (e) { var b = e.target.closest('button[data-f]'); if (b) formato(b.getAttribute('data-f')); });
    barra.addEventListener('change', function (e) {
      var s = e.target.closest('[data-f]'); if (!s) return;
      formato(s.getAttribute('data-f'), s.value); if (s.tagName === 'SELECT') s.selectedIndex = 0;
    });
    tb.addEventListener('keyup', marcar);
    tb.addEventListener('input', marcar);
    marcar();

    var glob = capa.querySelector('.fj-pers__globales');
    var vs = variables(tb);
    if (!vs.some(function (x) { return x[0] === '--tb-color'; })) vs.unshift(['--tb-color', 'var(--tb-color)']);
    vs.forEach(function (x) { glob.appendChild(campoVar(tb, x[0], x[1])); });

    // fuera de un mensaje no hay --fj-autor-color: se toma el campo «Color» del perfil de quien edita
    colorPropio(function (c) { if (c) { cont.style.setProperty('--fj-autor-color', c); refrescarColor(); } });

    function refrescarColor() {
      var otro = glob.querySelector('[data-otro]');
      if (otro && !/--tb-color/.test(tb.getAttribute('style') || '')) otro.value = aHex('var(--tb-color)', tb);
    }
    var local = capa.querySelector('.fj-pers__local');
    function seleccionar(objetivo) {
      F.$$('.fj-pers__sel', tb).forEach(function (e) { e.classList.remove('fj-pers__sel'); });
      local.innerHTML = '';
      // dentro del texto de un apartado (tablilla «sistema») se elige el párrafo, la lista o el subtítulo, no el apartado entero
      var fila = objetivo.closest('li') || objetivo.closest('.fj-tb__texto > *') || objetivo.closest('section, [data-fj-panel] > *');
      if (fila && tb.contains(fila) && fila !== tb) {
        fila.classList.add('fj-pers__sel');
        var caja = d.createElement('div');
        caja.className = 'fj-pers__fila';
        caja.innerHTML = '<h4>' + ({ SECTION: 'Bloque', P: 'Párrafo', H4: 'Subtítulo', UL: 'Lista', OL: 'Lista', BLOCKQUOTE: 'Cita', DL: 'Spoiler' }[fila.tagName] || 'Fila') + '</h4>' + (fila.parentNode.classList.contains('fj-tb__texto') ? '<p class="fj-pers__nota">Pulsa Intro al final del párrafo para añadir otro. Para duplicar el apartado entero, pulsa su título.</p>' : '');
        variables(fila).forEach(function (x) { caja.appendChild(campoVar(fila, x[0], x[1])); });
        var rep = fila.parentNode && fila.parentNode.classList && fila.parentNode.classList.contains('fj-tb__reparto') ? fila.parentNode : null;
        if (rep) {
          var mo = d.createElement('div');
          mo.className = 'fj-pers__campo';
          var modoActual = rep.classList.contains('fj-tb__reparto--vertical') ? 'vertical' : rep.classList.contains('fj-tb__reparto--cuadrada') ? 'cuadrada' : '';
          mo.innerHTML = '<label>Estilo del reparto</label><select><option value="">Solo texto</option><option value="cuadrada"' + (modoActual === 'cuadrada' ? ' selected' : '') + '>Foto cuadrada pequeña</option><option value="vertical"' + (modoActual === 'vertical' ? ' selected' : '') + '>Foto vertical pequeña</option></select>';
          mo.querySelector('select').addEventListener('change', function (e) {
            rep.classList.remove('fj-tb__reparto--cuadrada', 'fj-tb__reparto--vertical');
            if (e.target.value) rep.classList.add('fj-tb__reparto--' + e.target.value);
          });
          caja.appendChild(mo);
        }
        var est = Object.keys(ESTADOS).filter(function (k) { return fila.classList.contains(k); })[0];
        if (est) {
          var sel = d.createElement('div');
          sel.className = 'fj-pers__campo';
          sel.innerHTML = '<label>Estado</label><select>' + Object.keys(ESTADOS).map(function (k) { return '<option value="' + k + '"' + (k === est ? ' selected' : '') + '>' + ESTADOS[k] + '</option>'; }).join('') + '</select>';
          sel.querySelector('select').addEventListener('change', function (e) {
            Object.keys(ESTADOS).forEach(function (k) { fila.classList.remove(k); });
            fila.classList.add(e.target.value);
            var em = fila.querySelector('.fj-tb__estado'); if (em) em.textContent = ESTADOS[e.target.value];
          });
          caja.appendChild(sel);
        }
        if (fila.tagName === 'BLOCKQUOTE' && fila.hasAttribute('data-fj-bb')) {
          var au = d.createElement('div'); au.className = 'fj-pers__campo';
          au.innerHTML = '<label>Autor de la cita (opcional)</label><input type="text" value="' + esc(fila.getAttribute('data-autor') || '') + '" placeholder="Nombre">';
          au.querySelector('input').addEventListener('input', function (e) { fila.setAttribute('data-autor', e.target.value); });
          caja.appendChild(au);
        }
        var bot = d.createElement('div');
        bot.className = 'fj-pers__botones';
        bot.innerHTML = '<button type="button" data-a="dup">Duplicar</button><button type="button" data-a="sube">Subir</button><button type="button" data-a="baja">Bajar</button><button type="button" data-a="quita">Quitar</button>';
        bot.addEventListener('click', function (e) {
          var a = e.target.getAttribute('data-a'); if (!a) return;
          if (a === 'dup') { var n = fila.cloneNode(true); n.classList.remove('fj-pers__sel'); fila.after(n); }
          if (a === 'sube' && fila.previousElementSibling) fila.previousElementSibling.before(fila);
          if (a === 'baja' && fila.nextElementSibling) fila.nextElementSibling.after(fila);
          if (a === 'quita' && fila.parentNode.children.length > 1) { fila.remove(); local.innerHTML = ''; }
        });
        caja.appendChild(bot);
        local.appendChild(caja);
      }
      var a = objetivo.closest('a');
      if (a && tb.contains(a) && !a.closest('.fj-tb__credito')) {
        var c = d.createElement('div');
        c.className = 'fj-pers__campo';
        c.innerHTML = '<label>Enlace de «' + esc(a.textContent.trim().slice(0, 30)) + '»</label><input type="text" value="' + esc(a.getAttribute('href') || '') + '" placeholder="/t12-… o https://…">';
        c.querySelector('input').addEventListener('input', function (e) { a.setAttribute('href', e.target.value); });
        local.appendChild(c);
      }
      // Icono del sello: uno de Forja (corona, lobo…) o de Lannita Icons (li-crown, li-heraldic li-wolf)
      var caja = objetivo.closest('[aria-hidden="true"]');
      var ico = caja && caja.querySelector('[data-fj-ico], .li');
      if (ico) {
        var ci = d.createElement('div');
        var actual = ico.classList.contains('li') ? [].slice.call(ico.classList).filter(function (c) { return c !== 'li'; }).join(' ') : ico.getAttribute('data-fj-ico');
        ci.className = 'fj-pers__campo';
        ci.innerHTML = '<label>Icono del sello</label><input type="text" value="' + esc(actual) + '" placeholder="corona · li-crown · li-heraldic li-wolf">' +
          '<p class="fj-pers__nota">Los <code>li-…</code> son de <a href="https://icons.lannitacodes.es/" target="_blank" rel="noopener">Lannita Icons</a>: pulsa «Clase» en el icono y pega lo que va después de <code>li </code>.</p>';
        ci.querySelector('input').addEventListener('change', function (e) {
          var v = e.target.value.trim().replace(/^li\s+/, '');
          if (/^li-/.test(v)) { ico.className = 'li ' + v; ico.removeAttribute('data-fj-ico'); }
          else if (v) { ico.className = 'fj-ico'; ico.setAttribute('data-fj-ico', v); }
        });
        local.appendChild(ci);
      }
    }
    // Intro al final de un párrafo del texto: abre otro párrafo debajo
    tb.addEventListener('keydown', function (e) {
      var pr = e.target.closest && e.target.closest('.fj-tb__texto > p');
      if (e.key !== 'Enter' || e.shiftKey || !pr) return;
      e.preventDefault();
      var n = d.createElement('p'); n.setAttribute('contenteditable', 'true'); n.setAttribute('spellcheck', 'true'); n.innerHTML = '<br>';
      pr.after(n); n.focus(); seleccionar(n);
    });
    tb.addEventListener('click', function (e) {
      if (e.target.closest('a')) e.preventDefault();
      seleccionar(e.target);
    });
    capa.querySelector('.fj-pers__copiar').addEventListener('click', function (e) { F.copiar(limpiar(tb), e.target); });
    if (extra.insertar) capa.querySelector('.fj-pers__insertar').addEventListener('click', function () { var codigo = limpiar(tb); cerrar(); extra.insertar(codigo); });
    var cerrar = function () { capa.remove(); d.removeEventListener('keydown', tecla); };
    var tecla = function (e) { if (e.key === 'Escape') cerrar(); };
    capa.querySelector('.fj-pers__cerrar').addEventListener('click', cerrar);
    capa.addEventListener('mousedown', function (e) { if (e.target === capa) cerrar(); });
    d.addEventListener('keydown', tecla);
  }

  F.$$('dl.codebox').forEach(function (caja) {
    var codigo = caja.querySelector('code, .cont_code'), dt = caja.querySelector('dt');
    if (!codigo || !dt || caja.querySelector('.fj-personalizar') || !/class="fj-tb[\s"]/.test(codigo.innerText)) return;
    var b = d.createElement('button');
    b.type = 'button'; b.className = 'fj-copiar fj-personalizar'; b.textContent = opc.boton || 'Personalizar';
    b.addEventListener('click', function () { abrir(codigo.innerText); });
    dt.appendChild(b);
  });
  F.personalizar = abrir;
});

/* insertar · botón «Tablillas» en la barra del editor (respuesta rápida, publicar y MP). Abre una galería con las
 * tablillas del tema de códigos, cada una con su vista previa: «Insertar» la pega en el mensaje tal cual y
 * «Personalizar» la abre en el editor visual, que devuelve el código ya cambiado al mensaje.
 * De paso quita de la barra los botones que casi nadie usa (fecha, hora, desfile horizontal y vertical) y pone el
 * nuevo botón en su hueco.
 * Config: insertar = { tema: '/t15-', boton: 'Tablillas', quitar: ['date', 'time', 'fascroll', 'faupdown'] } */
FORJA.modulo('insertar', function (F) {
  var opc = F.config.insertar || {};
  if (!opc.tema) return;
  var d = document;
  var QUITAR = opc.quitar || ['date', 'time', 'fascroll', 'faupdown'];
  var ICONO = {"pergamino":"<path d='M5 6a2 2 0 0 1 2-2h11a2 2 0 0 1 0 4H7'/><path d='M7 8v10a2 2 0 0 1-2 2'/><path d='M5 20h11a2 2 0 0 0 2-2V8'/><path d='M10 12h5M10 15h5'/>"};
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); };

  // Las tablillas del tema de códigos: cada bloque [code] con una tablilla y el título que lleva delante
  var lista = null;
  function tablillas() {
    if (lista) return Promise.resolve(lista);
    return F.traer(opc.tema, { cacheMinutos: 30 }).then(function (doc) {
      lista = [];
      F.$$('dl.codebox', doc).forEach(function (caja) {
        var c = caja.querySelector('code, .cont_code');
        var html = c && (c.textContent || '').trim();
        if (!html || !/class="fj-tb[\s"]/.test(html)) return;
        var t = '', n = caja;
        while (!t && (n = n.previousElementSibling || (n.parentElement && n.parentElement.previousElementSibling))) {
          if (/^(H[1-6]|STRONG|B)$/.test(n.tagName) || n.querySelector && n.querySelector('h2, h3, h4')) t = n.textContent.trim();
          if (n.matches && n.matches('dl.codebox')) break;
        }
        lista.push({ titulo: t || 'Tablilla ' + (lista.length + 1), html: html });
      });
      return lista;
    });
  }

  // Pegar en el editor (SCEditor de Foroactivo); si no hay editor, en el textarea
  function pegar(contenedor, codigo) {
    var ta = contenedor && contenedor.previousElementSibling;
    if (!ta || ta.tagName !== 'TEXTAREA') ta = d.querySelector('#text_editor_textarea, textarea[name="message"]');
    var $ = window.jQuery, inst = null;
    try { inst = $ && $.fn.sceditor && $(ta).sceditor('instance'); } catch (e) { inst = null; }
    if (inst && inst.insertText) {
      var fuente = typeof inst.sourceMode === 'function' ? inst.sourceMode() : inst.inSourceMode && inst.inSourceMode();
      if (!fuente && inst.toggleSourceMode) inst.toggleSourceMode();
      inst.insertText(codigo + '\n');
      if (!fuente && inst.toggleSourceMode) inst.toggleSourceMode();
      inst.focus && inst.focus();
      return;
    }
    if (ta) {
      var i = ta.selectionStart || ta.value.length;
      ta.value = ta.value.slice(0, i) + codigo + '\n' + ta.value.slice(ta.selectionEnd || i);
      ta.focus();
    }
  }

  function galeria(contenedor) {
    var capa = d.createElement('div');
    capa.className = 'fj-pers fj-elegir';
    capa.innerHTML = '<div class="fj-elegir__ventana" role="dialog" aria-modal="true" aria-label="Tablillas">' +
      '<header class="fj-elegir__cab"><h3>Tablillas</h3><input type="search" placeholder="Buscar…" aria-label="Buscar tablilla">' +
      '<a href="' + esc(opc.tema) + '" target="_blank" rel="noopener">Ver el tema de códigos</a>' +
      '<button type="button" class="fj-elegir__cerrar" aria-label="Cerrar">×</button></header>' +
      '<div class="fj-elegir__rejilla"><p class="fj-elegir__aviso">Cargando las tablillas…</p></div></div>';
    d.body.appendChild(capa);
    var rejilla = capa.querySelector('.fj-elegir__rejilla');
    var cerrar = function () { capa.remove(); d.removeEventListener('keydown', tecla); };
    var tecla = function (e) { if (e.key === 'Escape' && !d.querySelector('.fj-pers:not(.fj-elegir)')) cerrar(); };
    capa.querySelector('.fj-elegir__cerrar').addEventListener('click', cerrar);
    capa.addEventListener('mousedown', function (e) { if (e.target === capa) cerrar(); });
    d.addEventListener('keydown', tecla);

    tablillas().then(function (tbs) {
      if (!tbs.length) { rejilla.innerHTML = '<p class="fj-elegir__aviso">No hay tablillas en el tema de códigos.</p>'; return; }
      rejilla.innerHTML = '';
      tbs.forEach(function (t) {
        var art = d.createElement('article');
        art.className = 'fj-elegir__tarjeta';
        art.setAttribute('data-buscar', t.titulo.toLowerCase());
        art.innerHTML = '<div class="fj-elegir__vista" aria-hidden="true"><div class="fj-elegir__escala postbody"><div class="content">' + t.html + '</div></div></div>' +
          '<h4>' + esc(t.titulo) + '</h4><div class="fj-elegir__botones"><button type="button" data-a="insertar">Insertar</button><button type="button" data-a="personalizar">Personalizar</button></div>';
        if (F.pestanas) F.pestanas(art);
        art.querySelector('[data-a="insertar"]').addEventListener('click', function () { pegar(contenedor, t.html); cerrar(); });
        art.querySelector('[data-a="personalizar"]').addEventListener('click', function () {
          if (!F.personalizar) return pegar(contenedor, t.html);
          F.personalizar(t.html, { insertar: function (codigo) { pegar(contenedor, codigo); cerrar(); } });
        });
        rejilla.appendChild(art);
      });
      var buscar = capa.querySelector('input[type="search"]');
      buscar.addEventListener('input', function () {
        var q = buscar.value.trim().toLowerCase();
        F.$$('.fj-elegir__tarjeta', rejilla).forEach(function (a) { a.hidden = q && a.getAttribute('data-buscar').indexOf(q) < 0; });
      });
      buscar.focus();
    }).catch(function () { rejilla.innerHTML = '<p class="fj-elegir__aviso">No se ha podido cargar el tema de códigos.</p>'; });
  }

  function vestir() {
    F.$$('.sceditor-toolbar').forEach(function (barra) {
      if (barra.querySelector('.fj-insertar')) return;
      var hueco = null;
      QUITAR.forEach(function (n) {
        F.$$('a.sceditor-button-' + n, barra).forEach(function (b) { hueco = hueco || b.parentElement; b.remove(); });
      });
      var a = d.createElement('a');
      a.className = 'sceditor-button fj-insertar fj-con-icono';
      a.href = '#'; a.title = opc.boton || 'Tablillas'; a.setAttribute('unselectable', 'on');
      a.innerHTML = '<div unselectable="on"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONO.pergamino + '</svg></div>';
      a.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); galeria(barra.closest('.sceditor-container')); });
      (hueco || barra.querySelector('.sceditor-group:last-child') || barra).appendChild(a);
      F.$$('.sceditor-group', barra).forEach(function (g) { if (!g.children.length) g.remove(); });
    });
  }

  // Foroactivo crea el editor después de cargar la página (la respuesta rápida, a veces más tarde)
  var intentos = 0;
  (function esperar() {
    vestir();
    if (++intentos < 24) setTimeout(esperar, intentos < 8 ? 250 : 1000);
  })();
});

/* editar · botón «Editar tablilla» en la barra del editor de mensajes (publicar, responder, editar un mensaje, MP).
 * Busca en el texto del mensaje las tablillas (class="fj-tb…"), sueltas o dentro de [code], y abre el elegido en el
 * editor visual («Personalizar»); al terminar, «Guardar en el mensaje» sustituye ese mismo bloque por el código nuevo.
 * Sirve también tras «Previsualizar»: el texto vuelve al editor y las tablillas se pueden reabrir.
 * Config: editar = { boton: 'Editar tablilla', guardar: 'Guardar en el mensaje', vacio: 'Este mensaje no tiene tablillas.' } */
FORJA.modulo('editar', function (F) {
  var opc = F.config.editar || {};
  var d = document;
  var ICONO = {"editar":"<path d='M15 5l4 4L8 20H4v-4L15 5z'/>"};
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); };

  // El editor de Foroactivo (SCEditor) de una barra; si no hay, el textarea
  function dueno(barra) {
    var cont = barra && barra.closest('.sceditor-container');
    var ta = cont && cont.previousElementSibling;
    if (!ta || ta.tagName !== 'TEXTAREA') ta = d.querySelector('#text_editor_textarea, textarea[name="message"]');
    var $ = window.jQuery, inst = null;
    try { inst = $ && $.fn.sceditor && ta && $(ta).sceditor('instance'); } catch (e) { inst = null; }
    return {
      leer: function () { return inst && inst.val ? inst.val() : (ta ? ta.value : ''); },
      escribir: function (t) {
        if (inst && inst.val) inst.val(t); else if (ta) ta.value = t;
        if (ta && ta.dispatchEvent) ta.dispatchEvent(new Event('input', { bubbles: true }));
      }
    };
  }

  // Las tablillas del texto: dentro de [code] o como HTML suelto (así se pega en el mensaje). Cada una: posición,
  // código, si iba en [code] y un nombre para reconocerla
  function nombre(html) {
    var t = (html.match(/<h[1-4][^>]*class="fj-tb__(?:nombre|titulo)[^>]*>([\s\S]*?)<\/h[1-4]>/) || [])[1];
    var tipo = (html.match(/class="fj-tb[^"]*?fj-tb--([a-z0-9-]+)/) || [])[1] || '';
    return (t ? t.replace(/<[^>]+>/g, '').trim() : '') || tipo.replace(/-/g, ' ') || 'Tablilla';
  }
  function bloques(texto) {
    var out = [], m, re = /\[code\]([\s\S]*?)\[\/code\]/gi, huecos = [];
    while ((m = re.exec(texto))) {
      huecos.push([m.index, m.index + m[0].length]);
      if (!/class="fj-tb[\s"]/.test(m[1])) continue;
      var html = m[1].trim();
      out.push({ ini: m.index, fin: m.index + m[0].length, html: html, code: true, nombre: nombre(html) });
    }
    // HTML suelto: un <div class="fj-tb …"> hasta su </div> (contando los div anidados), fuera de los [code]
    var fuera = function (i) { return !huecos.some(function (h) { return i >= h[0] && i < h[1]; }); };
    var ini = /<div\b[^>]*class="fj-tb[\s"][^>]*>/gi;
    while ((m = ini.exec(texto))) {
      if (!fuera(m.index)) continue;
      var tok = /<div\b[^>]*>|<\/div\s*>/gi, prof = 1, x, fin = -1;
      tok.lastIndex = ini.lastIndex;
      while ((x = tok.exec(texto))) {
        prof += x[0].charAt(1) === '/' ? -1 : 1;
        if (!prof) { fin = tok.lastIndex; break; }
      }
      if (fin < 0) continue;
      var h = texto.slice(m.index, fin);
      out.push({ ini: m.index, fin: fin, html: h, code: false, nombre: nombre(h) });
      ini.lastIndex = fin;
    }
    return out.sort(function (a, b) { return a.ini - b.ini; });
  }

  function aviso(texto) {
    var a = d.createElement('div');
    a.className = 'fj-aviso-editar'; a.setAttribute('role', 'status'); a.textContent = texto;
    a.style.cssText = 'position:fixed;inset-inline:0;bottom:1.2rem;margin:auto;inline-size:max-content;max-inline-size:90vw;padding:.6em 1em;background:var(--fj-surface-2,#222);color:var(--fj-text,#eee);border:1px solid var(--fj-border,#555);border-radius:8px;z-index:100000;font-size:.9rem';
    d.body.appendChild(a); setTimeout(function () { a.remove(); }, 2600);
  }

  function abrirBloque(ed, n) {
    var b = bloques(ed.leer())[n];
    if (!b) return aviso('No encuentro esa tablilla: puede que el texto haya cambiado.');
    if (!F.personalizar) return aviso('Falta el editor visual de tablillas.');
    F.personalizar(b.html, {
      etiqueta: opc.guardar || 'Guardar en el mensaje',
      insertar: function (codigo) {
        var t = ed.leer(), actual = bloques(t)[n];
        if (!actual) return aviso('No encuentro esa tablilla: puede que el texto haya cambiado.');
        ed.escribir(t.slice(0, actual.ini) + (actual.code ? '[code]' + codigo + '[/code]' : codigo) + t.slice(actual.fin));
        var capa = d.querySelector('.fj-elegir-editar'); if (capa) capa.remove();
      }
    });
  }

  function elegir(ed, lista) {
    var capa = d.createElement('div');
    capa.className = 'fj-pers fj-elegir fj-elegir-editar';
    capa.innerHTML = '<div class="fj-elegir__ventana" role="dialog" aria-modal="true" aria-label="Tablillas del mensaje" style="max-inline-size:34rem">' +
      '<header class="fj-elegir__cab"><h3>Tablillas de este mensaje</h3><button type="button" class="fj-elegir__cerrar" aria-label="Cerrar">×</button></header>' +
      '<div class="fj-elegir__rejilla" style="grid-template-columns:1fr">' + lista.map(function (b, i) {
        return '<article class="fj-elegir__tarjeta"><h4>' + (i + 1) + '. ' + esc(b.nombre) + '</h4><div class="fj-elegir__botones"><button type="button" data-n="' + i + '">Editar a la vista</button></div></article>';
      }).join('') + '</div></div>';
    d.body.appendChild(capa);
    var cerrar = function () { capa.remove(); d.removeEventListener('keydown', tecla); };
    var tecla = function (e) { if (e.key === 'Escape' && !d.querySelector('.fj-pers:not(.fj-elegir)')) cerrar(); };
    capa.querySelector('.fj-elegir__cerrar').addEventListener('click', cerrar);
    capa.addEventListener('mousedown', function (e) { if (e.target === capa) cerrar(); });
    d.addEventListener('keydown', tecla);
    F.$$('button[data-n]', capa).forEach(function (bt) { bt.addEventListener('click', function () { abrirBloque(ed, +bt.getAttribute('data-n')); }); });
  }

  function pulsar(barra) {
    var ed = dueno(barra), lista = bloques(ed.leer());
    if (!lista.length) return aviso(opc.vacio || 'Este mensaje no tiene tablillas.');
    if (lista.length === 1) return abrirBloque(ed, 0);
    elegir(ed, lista);
  }

  function vestir() {
    F.$$('.sceditor-toolbar').forEach(function (barra) {
      if (barra.querySelector('.fj-editar')) return;
      var a = d.createElement('a');
      a.className = 'sceditor-button fj-insertar fj-editar fj-con-icono';
      a.href = '#'; a.title = opc.boton || 'Editar tablilla'; a.setAttribute('unselectable', 'on');
      a.innerHTML = '<div unselectable="on"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONO.editar + '</svg></div>';
      a.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); pulsar(barra); });
      var ref = barra.querySelector('.fj-insertar:not(.fj-editar)');
      if (ref) ref.after(a); else (barra.querySelector('.sceditor-group:last-child') || barra).appendChild(a);
    });
  }

  // Foroactivo crea el editor después de cargar la página (la respuesta rápida, a veces más tarde)
  var intentos = 0;
  (function esperar() {
    vestir();
    if (++intentos < 24) setTimeout(esperar, intentos < 8 ? 250 : 1000);
  })();
});

})({ modulo: function (n, f) { propios.push({ nombre: n, fn: f }); } });
var F = window.FORJA;
if (window.FORJA_TABLILLAS) F.configurar(window.FORJA_TABLILLAS);
F.listo(function () {
  var previos = (F._modulos || []).map(function (m) { return m.nombre; });
  propios.forEach(function (m) {
    if (previos.indexOf(m.nombre) > -1) return;
    try { m.fn(F); } catch (e) { if (window.console) console.warn('[forja] el módulo ' + m.nombre + ' falló:', e); }
  });
});
})();
