(function () {
  'use strict';

  var DATA = window.SIGUIENTE_NIVEL || {};
  var STORE = DATA.store || {};
  var PRODUCTS = Array.isArray(DATA.products) ? DATA.products : [];
  var BY_ID = new Map(PRODUCTS.map(function (p) { return [p.id, p]; }));
  var CATS = {};
  (DATA.categories || []).forEach(function (c) { CATS[c.id] = c; });

  var CUR = STORE.currency || 'Bs.';
  var THEME_KEY = 'sn-theme';
  var CART_KEY = 'sn-cart';
  var PROMO_KEY = 'sn-promo-off';
  var SPLASH_KEY = 'sn-splash-seen';
  var WA_PHONE = String(STORE.phone || '59168171312').replace(/\D/g, '');

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var safeStore = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} },
    remove: function (k) { try { window.localStorage.removeItem(k); } catch (e) {} }
  };

  var safeSession = {
    get: function (k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) {} }
  };

  function safe(fn, name) {
    try { fn(); } catch (err) { if (window.console) console.warn('[SN] ' + name, err); }
  }

  function prefersReduced() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function finePointer() {
    return window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function xml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c];
    });
  }

  function norm(value) {
    return String(value == null ? '' : value)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function fmtNum(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function money(n) {
    return CUR + ' ' + fmtNum(Math.round(Number(n) || 0));
  }

  function accentFor(p) {
    var c = CATS[p.cat];
    return (c && c.accent) || '#A855F7';
  }

  function catLabel(id) {
    if (id === 'ofertas') return 'Oferta';
    var c = CATS[id];
    return (c && c.name) || id;
  }

  function hasOffer(p) {
    return !!(p.oldPrice && p.oldPrice > p.price);
  }

  function stockInfo(p) {
    var s = Number(p.stock) || 0;
    if (s <= 0) return { cls: 'out', txt: 'Agotado' };
    if (s <= 10) return { cls: 'low', txt: 'Últimas ' + s };
    return { cls: '', txt: 'En stock' };
  }

  function maxQty(p) {
    return Math.max(1, Math.min(Number(p.stock) || 1, 99));
  }

  function waLink(text) {
    return 'https://wa.me/' + WA_PHONE + '?text=' + encodeURIComponent(text);
  }

  function directMessage(p, q) {
    return 'Hola SIGUIENTE NIVEL, quiero pedir:\n\n• ' + q + '× ' + p.name +
      ' — ' + money(p.price * q) + '\n\nTotal: ' + money(p.price * q) +
      '\n\n¿Tienen stock disponible?';
  }

  var state = { cat: 'all', q: '', sort: 'featured', shown: 0 };
  var cart = [];
  var qty = 1;
  var qvProduct = null;
  var locks = new Set();
  var activePanel = null;
  var lastFocus = null;
  var overlayLastFocus = null;
  var navSections = [];
  var scrimEl = null;
  var overlayEl = null;
  var navEl = null;
  var prFillEl = null;
  var prRingEl = null;

  function lock(key) {
    locks.add(key);
    if (!document.body) return;
    var sbw = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (sbw > 0) document.body.style.paddingRight = sbw + 'px';
  }

  function unlock(key) {
    locks.delete(key);
    if (locks.size || !document.body) return;
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
  }

  function toast(message, type) {
    var wrap = $('#toastWrap');
    if (!wrap) return;
    while (wrap.children.length >= 3) wrap.removeChild(wrap.firstElementChild);
    var el = document.createElement('div');
    el.className = 'toast';
    var dot = document.createElement('span');
    dot.className = 't-dot' + (type === 'err' ? ' err' : '');
    var txt = document.createElement('span');
    txt.textContent = message;
    el.appendChild(dot);
    el.appendChild(txt);
    wrap.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('is-on'); });
    setTimeout(function () {
      el.classList.remove('is-on');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 350);
    }, 2600);
  }

  function artDefs(uid, accent) {
    return '<defs>' +
      '<linearGradient id="' + uid + 'b" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#2A1B40"/><stop offset=".55" stop-color="#150D21"/><stop offset="1" stop-color="#0A0710"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + uid + 'a" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#6D28D9"/><stop offset=".6" stop-color="' + accent + '"/><stop offset="1" stop-color="#C084FC"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + uid + 's" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#C9CBD3"/><stop offset="1" stop-color="#6E7078"/>' +
      '</linearGradient>' +
      '<radialGradient id="' + uid + 'g" cx=".5" cy=".5" r=".5">' +
      '<stop offset="0" stop-color="' + accent + '" stop-opacity=".55"/><stop offset="1" stop-color="' + accent + '" stop-opacity="0"/>' +
      '</radialGradient>' +
      '</defs>';
  }

  function tubArt(p, uid, accent, label) {
    var fs = label.length > 10 ? 12 : label.length > 7 ? 15 : 19;
    return '<ellipse cx="200" cy="156" rx="150" ry="120" fill="url(#' + uid + 'g)"/>' +
      '<ellipse cx="200" cy="268" rx="84" ry="10" fill="#000" opacity=".4"/>' +
      '<rect x="146" y="52" width="108" height="16" rx="6" fill="url(#' + uid + 's)"/>' +
      '<rect x="142" y="64" width="116" height="24" rx="9" fill="url(#' + uid + 'a)"/>' +
      '<rect x="136" y="84" width="128" height="176" rx="20" fill="url(#' + uid + 'b)" stroke="url(#' + uid + 's)" stroke-opacity=".4" stroke-width="1.5"/>' +
      '<rect x="156" y="118" width="88" height="96" rx="9" fill="#08060C" opacity=".9"/>' +
      '<rect x="156" y="118" width="88" height="96" rx="9" fill="none" stroke="url(#' + uid + 'a)" stroke-opacity=".55" stroke-width="1.4"/>' +
      '<text x="200" y="142" text-anchor="middle" font-family="Sora, sans-serif" font-size="8" letter-spacing="1.5" fill="#C9CBD3">SIGUIENTE</text>' +
      '<text x="200" y="154" text-anchor="middle" font-family="Sora, sans-serif" font-size="8" letter-spacing="2.5" fill="' + accent + '">NIVEL</text>' +
      '<line x1="172" y1="162" x2="228" y2="162" stroke="#C9CBD3" stroke-opacity=".28"/>' +
      '<text x="200" y="186" text-anchor="middle" font-family="Sora, sans-serif" font-size="' + fs + '" fill="#F5F5F7">' + label + '</text>' +
      '<text x="200" y="202" text-anchor="middle" font-family="\'IBM Plex Mono\', monospace" font-size="6.5" letter-spacing="0.6" fill="#8B8E99">' + xml(String(p.cat || '').toUpperCase()) + '</text>' +
      '<rect x="158" y="238" width="84" height="5" rx="2.5" fill="' + accent + '" opacity=".35"/>' +
      '<path d="M158 94 q10 84 2 156" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="7" stroke-linecap="round"/>';
  }

  function bottleArt(p, uid, accent, label) {
    var fs = label.length > 9 ? 9 : label.length > 6 ? 11 : 13;
    return '<ellipse cx="200" cy="150" rx="140" ry="118" fill="url(#' + uid + 'g)"/>' +
      '<ellipse cx="200" cy="272" rx="62" ry="9" fill="#000" opacity=".38"/>' +
      '<rect x="162" y="40" width="76" height="20" rx="7" fill="url(#' + uid + 'a)"/>' +
      '<rect x="166" y="58" width="68" height="12" rx="3" fill="url(#' + uid + 's)"/>' +
      '<rect x="150" y="68" width="100" height="188" rx="18" fill="url(#' + uid + 's)" stroke="#ffffff" stroke-opacity=".45" stroke-width="1.2"/>' +
      '<rect x="164" y="96" width="72" height="112" rx="9" fill="#08060C" opacity=".9"/>' +
      '<rect x="164" y="96" width="72" height="112" rx="9" fill="none" stroke="url(#' + uid + 'a)" stroke-opacity=".6" stroke-width="1.2"/>' +
      '<text x="200" y="118" text-anchor="middle" font-family="Sora, sans-serif" font-size="7" letter-spacing="1" fill="#C9CBD3">SIGUIENTE</text>' +
      '<text x="200" y="130" text-anchor="middle" font-family="Sora, sans-serif" font-size="7" letter-spacing="2" fill="' + accent + '">NIVEL</text>' +
      '<line x1="178" y1="138" x2="222" y2="138" stroke="#C9CBD3" stroke-opacity=".3"/>' +
      '<text x="200" y="163" text-anchor="middle" font-family="Sora, sans-serif" font-size="' + (fs + 3) + '" fill="#F5F5F7">' + label + '</text>' +
      '<text x="200" y="181" text-anchor="middle" font-family="\'IBM Plex Mono\', monospace" font-size="6" fill="#8B8E99">' + xml(String(p.cat || '').toUpperCase()) + '</text>' +
      '<rect x="176" y="192" width="48" height="4" rx="2" fill="' + accent + '" opacity=".35"/>' +
      '<g transform="rotate(-24 292 210)"><rect x="264" y="202" width="56" height="18" rx="9" fill="#F5F5F7"/><rect x="264" y="202" width="28" height="18" rx="9" fill="' + accent + '"/><line x1="292" y1="202" x2="292" y2="220" stroke="#08060C" stroke-opacity=".25"/></g>' +
      '<g transform="rotate(18 104 92)"><rect x="76" y="84" width="56" height="16" rx="8" fill="' + accent + '" opacity=".85"/><rect x="76" y="84" width="30" height="16" rx="8" fill="#E8E9EE" opacity=".9"/></g>';
  }

  function dumbbellArt(p, uid, accent, label) {
    var fs = label.length > 10 ? 12 : label.length > 7 ? 15 : 18;
    return '<ellipse cx="200" cy="150" rx="150" ry="110" fill="url(#' + uid + 'g)"/>' +
      '<ellipse cx="200" cy="246" rx="102" ry="10" fill="#000" opacity=".38"/>' +
      '<rect x="106" y="140" width="188" height="18" rx="9" fill="url(#' + uid + 's)"/>' +
      '<rect x="88" y="112" width="22" height="74" rx="8" fill="url(#' + uid + 'a)"/>' +
      '<rect x="70" y="124" width="16" height="50" rx="6" fill="url(#' + uid + 's)" opacity=".9"/>' +
      '<rect x="290" y="112" width="22" height="74" rx="8" fill="url(#' + uid + 'a)"/>' +
      '<rect x="314" y="124" width="16" height="50" rx="6" fill="url(#' + uid + 's)" opacity=".9"/>' +
      '<g stroke="#08060C" stroke-opacity=".25" stroke-width="2"><line x1="168" y1="143" x2="168" y2="155"/><line x1="180" y1="143" x2="180" y2="155"/><line x1="220" y1="143" x2="220" y2="155"/><line x1="232" y1="143" x2="232" y2="155"/></g>' +
      '<rect x="176" y="128" width="48" height="42" rx="9" fill="#08060C" opacity=".86" stroke="url(#' + uid + 'a)" stroke-opacity=".6"/>' +
      '<text x="200" y="155" text-anchor="middle" font-family="Sora, sans-serif" font-size="12" fill="' + accent + '">SN</text>' +
      '<text x="200" y="212" text-anchor="middle" font-family="Sora, sans-serif" font-size="' + fs + '" fill="#F5F5F7">' + label + '</text>' +
      '<text x="200" y="228" text-anchor="middle" font-family="\'IBM Plex Mono\', monospace" font-size="6" letter-spacing="1" fill="#8B8E99">ACCESORIO</text>';
  }

  function shakerArt(p, uid, accent, label) {
    var fs = label.length > 9 ? 10 : label.length > 6 ? 12 : 14;
    return '<ellipse cx="200" cy="150" rx="140" ry="118" fill="url(#' + uid + 'g)"/>' +
      '<ellipse cx="200" cy="272" rx="70" ry="9" fill="#000" opacity=".38"/>' +
      '<rect x="164" y="58" width="72" height="18" rx="9" fill="url(#' + uid + 's)"/>' +
      '<rect x="156" y="74" width="88" height="24" rx="9" fill="url(#' + uid + 'a)"/>' +
      '<path d="M156 98h88l12 148q1 14-13 14H157q-14 0-13-14z" fill="url(#' + uid + 'b)" stroke="url(#' + uid + 's)" stroke-opacity=".4" stroke-width="1.4"/>' +
      '<rect x="170" y="124" width="60" height="90" rx="8" fill="#08060C" opacity=".9"/>' +
      '<rect x="170" y="124" width="60" height="90" rx="8" fill="none" stroke="url(#' + uid + 'a)" stroke-opacity=".6" stroke-width="1.2"/>' +
      '<text x="200" y="144" text-anchor="middle" font-family="Sora, sans-serif" font-size="6.5" letter-spacing="1" fill="#C9CBD3">SIGUIENTE</text>' +
      '<text x="200" y="155" text-anchor="middle" font-family="Sora, sans-serif" font-size="6.5" letter-spacing="1.6" fill="' + accent + '">NIVEL</text>' +
      '<line x1="182" y1="163" x2="218" y2="163" stroke="#C9CBD3" stroke-opacity=".3"/>' +
      '<text x="200" y="182" text-anchor="middle" font-family="Sora, sans-serif" font-size="' + fs + '" fill="#F5F5F7">' + label + '</text>' +
      '<text x="200" y="196" text-anchor="middle" font-family="\'IBM Plex Mono\', monospace" font-size="5.5" fill="#8B8E99">ACCESORIO</text>' +
      '<g stroke="#F5F5F7" stroke-opacity=".22"><line x1="240" y1="150" x2="250" y2="150"/><line x1="240" y1="168" x2="250" y2="168"/><line x1="240" y1="186" x2="250" y2="186"/></g>' +
      '<circle cx="200" cy="240" r="12" fill="none" stroke="#C9CBD3" stroke-opacity=".4" stroke-dasharray="3 3"/>' +
      '<circle cx="242" cy="86" r="4" fill="#08060C" opacity=".4"/>';
  }

  function productArt(p, variant) {
    var v = variant || '';
    var uid = 'p' + p.id + v;
    var accent = accentFor(p);
    var label = xml(p.short || p.name || '');
    var inner;
    if (p.cat === 'vitaminas') {
      inner = bottleArt(p, uid, accent, label);
    } else if (p.cat === 'accesorios') {
      inner = /shaker|tomatodo|t[eé]rmico|termo|botella/i.test(p.name || '')
        ? shakerArt(p, uid, accent, label)
        : dumbbellArt(p, uid, accent, label);
    } else {
      inner = tubArt(p, uid, accent, label);
    }
    var slice = v === 'c' ? ' preserveAspectRatio="xMidYMid slice"' : '';
    return '<svg viewBox="0 0 400 300"' + slice + ' aria-hidden="true" focusable="false">' +
      artDefs(uid, accent) + inner + '</svg>';
  }

  function eyeIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';
  }

  function xIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  }

  function cartIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.6 12.3a1.6 1.6 0 0 0 1.6 1.2h8.6a1.6 1.6 0 0 0 1.6-1.2L21.5 7H6"/></svg>';
  }

  function cardHTML(p) {
    var s = stockInfo(p);
    var off = hasOffer(p);
    var disc = off ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
    var badges = '';
    if (p.badge) badges += '<span class="pbadge">' + esc(p.badge) + '</span>';
    if (off) badges += '<span class="pbadge off">-' + disc + '%</span>';
    var rating = Number(p.rating || 0).toFixed(1);
    var reviews = Number(p.reviews) || 0;
    var disabled = Number(p.stock) <= 0 ? ' disabled' : '';
    var specs = Array.isArray(p.specs) ? p.specs : [];
    var specHTML = specs.length
      ? '<ul class="pcard-specs">' + specs.map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('') + '</ul>'
      : '';
    var priceHTML = '<div class="pcard-price"><strong>' + money(p.price) + '</strong>' +
      (off ? '<small>' + money(p.oldPrice) + '</small>' : '') + '</div>';
    var stockHTML = '<span class="pcard-stock ' + s.cls + '"><i></i>' + esc(s.txt) + '</span>';
    var backId = 'pcardBack-' + p.id;
    return '<article class="pcard reveal" data-id="' + p.id + '">' +
      '<div class="pcard-inner">' +
        '<div class="pcard-front">' +
          '<div class="pcard-media" data-media="' + p.id + '">' +
            (badges ? '<div class="pcard-badges">' + badges + '</div>' : '') +
            productArt(p, '') +
            '<button class="pcard-quick" type="button" data-quick="' + p.id + '" aria-label="Vista rápida de ' + esc(p.name) + '">' + eyeIcon() + '</button>' +
          '</div>' +
          '<div class="pcard-body">' +
            '<span class="pcard-cat">' + esc(catLabel(p.cat)) + '</span>' +
            '<h3 class="pcard-name">' + esc(p.name) + '</h3>' +
            priceHTML +
            stockHTML +
            '<div class="pcard-actions">' +
              '<button class="btn pcard-details" type="button" data-flip="' + p.id + '" aria-expanded="false" aria-controls="' + backId + '">Ver detalles</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="pcard-back" id="' + backId + '" aria-hidden="true" inert>' +
          '<div class="pcard-back-top">' +
            '<span class="pcard-cat">' + esc(catLabel(p.cat)) + '</span>' +
            '<button class="pcard-back-close" type="button" data-flip="' + p.id + '" aria-label="Volver a la vista frontal">←</button>' +
          '</div>' +
          '<h3 class="pcard-name">' + esc(p.name) + '</h3>' +
          '<div class="pcard-rate"><b>★ ' + rating + '</b><span>(' + reviews + ')</span></div>' +
          '<p class="pcard-desc">' + esc(p.desc) + '</p>' +
          specHTML +
          priceHTML +
          stockHTML +
          '<div class="pcard-actions">' +
            '<button class="btn pcard-add" type="button" data-add="' + p.id + '"' + disabled + '>Agregar</button>' +
            '<button class="btn btn-primary" type="button" data-buy="' + p.id + '"' + disabled + '>Comprar</button>' +
          '</div>' +
          '<button class="pcard-quick-link" type="button" data-quick="' + p.id + '">Vista rápida</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function visibleProducts() {
    var list = PRODUCTS.filter(function (p) {
      if (state.cat === 'ofertas') return hasOffer(p);
      if (state.cat !== 'all') return p.cat === state.cat;
      return true;
    });
    var q = norm(state.q);
    if (q) {
      list = list.filter(function (p) {
        return norm(p.name + ' ' + p.short + ' ' + p.desc + ' ' + p.sku + ' ' + catLabel(p.cat)).indexOf(q) !== -1;
      });
    }
    var sorted = list.slice();
    if (state.sort === 'price-asc') {
      sorted.sort(function (a, b) { return a.price - b.price; });
    } else if (state.sort === 'price-desc') {
      sorted.sort(function (a, b) { return b.price - a.price; });
    } else if (state.sort === 'name') {
      sorted.sort(function (a, b) { return a.name.localeCompare(b.name, 'es'); });
    } else {
      sorted.sort(function (a, b) {
        return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.reviews || 0) - (a.reviews || 0) || a.id - b.id;
      });
    }
    return sorted;
  }

  function batchSize() {
    return window.matchMedia && window.matchMedia('(max-width: 575.98px)').matches ? 6 : 8;
  }

  function animateCards(nodes) {
    requestAnimationFrame(function () {
      nodes.forEach(function (el, i) {
        el.style.transitionDelay = (i % 8) * 25 + 'ms';
        el.classList.add('is-in');
      });
    });
  }

  function updateCatalogMore(total) {
    var more = $('#catalogMore');
    var loadMore = $('#loadMore');
    var loadAll = $('#loadAll');
    var showLess = $('#showLess');
    var status = $('#loadStatus');
    var progress = $('#loadProgress');
    var fill = $('#loadFill');
    if (!more || !loadMore) return;

    var batch = batchSize();
    var shown = Math.min(state.shown, total);
    var remaining = Math.max(0, total - shown);

    more.hidden = total <= batch;
    loadMore.hidden = remaining <= 0;
    loadAll.hidden = remaining <= 0;
    showLess.hidden = remaining > 0;

    if (remaining > 0) {
      loadMore.textContent = 'Ver ' + Math.min(batch, remaining) + ' más';
    }
    if (status) {
      status.textContent = 'Mostrando ' + shown + ' de ' + total + (total === 1 ? ' producto' : ' productos');
    }
    if (progress) {
      progress.setAttribute('aria-valuemax', String(total));
      progress.setAttribute('aria-valuenow', String(shown));
    }
    if (fill) fill.style.transform = 'scaleX(' + (total ? shown / total : 0) + ')';

    if (document.activeElement === loadMore && loadMore.hidden && !showLess.hidden) {
      showLess.focus();
    } else if (document.activeElement === showLess && showLess.hidden) {
      loadMore.focus();
    }
  }

  function renderCatalog(mode) {
    var grid = $('#productGrid');
    if (!grid) return;
    var list = visibleProducts();
    var total = list.length;
    var prev = state.shown;
    var append = false;

    if (mode === 'more') {
      state.shown = Math.min(total, prev + batchSize());
      append = prev > 0 && state.shown > prev;
    } else if (mode === 'all') {
      state.shown = total;
      append = prev > 0 && state.shown > prev;
    } else if (mode === 'grow') {
      state.shown = Math.min(total, Math.max(prev, batchSize()));
      append = prev > 0 && state.shown > prev;
    } else {
      state.shown = Math.min(total, batchSize());
    }

    if (append) {
      var extra = list.slice(prev, state.shown);
      grid.insertAdjacentHTML('beforeend', extra.map(cardHTML).join(''));
      animateCards($$('.pcard', grid).slice(prev));
    } else {
      grid.innerHTML = list.slice(0, state.shown).map(cardHTML).join('');
      animateCards($$('.pcard', grid));
    }

    var rc = $('#resultsCount');
    if (rc) rc.textContent = total + (total === 1 ? ' producto' : ' productos');
    var empty = $('#emptyState');
    if (empty) empty.hidden = total > 0;
    updateCatalogMore(total);
  }

  function syncFilters() {
    $$('.filter[data-filter]').forEach(function (b) {
      var on = b.getAttribute('data-filter') === state.cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
  }

  function updateCatCounts() {
    $$('[data-cat-count]').forEach(function (el) {
      var id = el.getAttribute('data-cat-count');
      var n = id === 'ofertas'
        ? PRODUCTS.filter(hasOffer).length
        : PRODUCTS.filter(function (p) { return p.cat === id; }).length;
      el.textContent = String(n);
    });
  }

  function resetCatalog() {
    state.cat = 'all';
    state.q = '';
    state.sort = 'featured';
    var search = $('#searchInput');
    if (search) search.value = '';
    var sort = $('#sortSelect');
    if (sort) sort.value = 'featured';
    syncFilters();
    renderCatalog();
  }

  function flipCard(card, force) {
    if (!card) return;
    var front = card.querySelector('.pcard-front');
    var back = card.querySelector('.pcard-back');
    var trigger = card.querySelector('.pcard-details');
    if (!front || !back || !trigger) return;
    var next = typeof force === 'boolean' ? force : !card.classList.contains('is-flipped');
    card.classList.toggle('is-flipped', next);
    trigger.setAttribute('aria-expanded', String(next));
    if (next) {
      front.setAttribute('aria-hidden', 'true');
      front.inert = true;
      back.removeAttribute('aria-hidden');
      back.inert = false;
      var close = back.querySelector('.pcard-back-close');
      if (close) window.setTimeout(function () { close.focus({ preventScroll: true }); }, 80);
    } else {
      back.setAttribute('aria-hidden', 'true');
      back.inert = true;
      front.removeAttribute('aria-hidden');
      front.inert = false;
      window.setTimeout(function () { trigger.focus({ preventScroll: true }); }, 80);
    }
  }

  function onGridClick(e) {
    var flip = e.target.closest('[data-flip]');
    if (flip) {
      e.preventDefault();
      flipCard(flip.closest('.pcard'));
      return;
    }
    var quick = e.target.closest('[data-quick]');
    if (quick) {
      e.preventDefault();
      openQuick(quick.getAttribute('data-quick'));
      return;
    }
    var add = e.target.closest('[data-add]');
    if (add) {
      addToCart(add.getAttribute('data-add'), 1);
      return;
    }
    var buy = e.target.closest('[data-buy]');
    if (buy) {
      if (addToCart(buy.getAttribute('data-buy'), 1)) openCart();
      return;
    }
    var media = e.target.closest('.pcard-media');
    if (media) {
      var card = media.closest('.pcard');
      if (card) openQuick(card.getAttribute('data-id'));
    }
  }

  function loadCart() {
    var raw = safeStore.get(CART_KEY);
    if (!raw) return [];
    try {
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.map(function (it) {
        var p = BY_ID.get(Number(it.id));
        if (!p) return null;
        var q = Math.max(1, Math.floor(Number(it.qty) || 1));
        return { id: p.id, qty: Math.min(q, Math.max(1, Number(p.stock) || 1)) };
      }).filter(Boolean);
    } catch (e) {
      return [];
    }
  }

  function saveCart() {
    safeStore.set(CART_KEY, JSON.stringify(cart));
  }

  function cartCount() {
    return cart.reduce(function (n, it) { return n + it.qty; }, 0);
  }

  function cartTotal() {
    return cart.reduce(function (sum, it) {
      var p = BY_ID.get(it.id);
      return sum + (p ? p.price * it.qty : 0);
    }, 0);
  }

  function addToCart(id, amount) {
    var p = BY_ID.get(Number(id));
    if (!p) return false;
    if (Number(p.stock) <= 0) {
      toast('Ese producto está agotado por ahora.', 'err');
      return false;
    }
    amount = Math.max(1, Math.floor(Number(amount) || 1));
    var line = cart.find(function (it) { return it.id === p.id; });
    var current = line ? line.qty : 0;
    var max = Math.max(1, Number(p.stock) || 1);
    if (current >= max) {
      toast('Ya tienes el máximo disponible de ' + p.name + '.', 'err');
      return false;
    }
    var next = Math.min(max, current + amount);
    var added = next - current;
    if (line) line.qty = next;
    else cart.push({ id: p.id, qty: next });
    saveCart();
    updateCartUI();
    toast('Agregado: ' + p.name + ' ×' + added);
    return true;
  }

  function setCartQty(id, q) {
    var p = BY_ID.get(Number(id));
    var line = cart.find(function (it) { return it.id === Number(id); });
    if (!p || !line) return;
    var next = Math.floor(Number(q) || 0);
    if (next <= 0) {
      cart = cart.filter(function (it) { return it.id !== p.id; });
    } else {
      line.qty = Math.min(next, Math.max(1, Number(p.stock) || 1));
    }
    saveCart();
    updateCartUI();
  }

  function removeFromCart(id) {
    cart = cart.filter(function (it) { return it.id !== Number(id); });
    saveCart();
    updateCartUI();
  }

  function renderCartItems() {
    var box = $('#cartItems');
    if (!box) return;
    if (!cart.length) {
      box.innerHTML = '<div class="cart-empty">' + cartIcon() +
        '<p>Tu carrito está vacío.</p>' +
        '<a class="btn btn-ghost btn-sm" href="#catalogo" data-close-cart>Explorar catálogo</a></div>';
      return;
    }
    box.innerHTML = cart.map(function (it) {
      var p = BY_ID.get(it.id);
      if (!p) return '';
      return '<div class="cart-item" data-id="' + p.id + '">' +
        '<div class="cart-thumb">' + productArt(p, 'c') + '</div>' +
        '<div class="cart-info">' +
          '<b>' + esc(p.name) + '</b>' +
          '<span>' + money(p.price) + ' c/u</span>' +
          '<div class="qty">' +
            '<button type="button" data-cart-dec="' + p.id + '" aria-label="Quitar una unidad de ' + esc(p.name) + '">−</button>' +
            '<span>' + it.qty + '</span>' +
            '<button type="button" data-cart-inc="' + p.id + '" aria-label="Agregar una unidad de ' + esc(p.name) + '">+</button>' +
          '</div>' +
        '</div>' +
        '<div class="cart-side">' +
          '<strong>' + money(p.price * it.qty) + '</strong>' +
          '<button class="cart-remove" type="button" data-cart-remove="' + p.id + '" aria-label="Eliminar ' + esc(p.name) + '">' + xIcon() + '</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function updateCartUI() {
    var n = cartCount();
    var badge = $('#cartCount');
    if (badge) {
      badge.textContent = String(n);
      badge.classList.toggle('is-on', n > 0);
    }
    var drawerCount = $('#cartCountDrawer');
    if (drawerCount) drawerCount.textContent = String(n);
    var total = money(cartTotal());
    var ct = $('#cartTotal');
    if (ct) ct.textContent = total;
    var mb = $('#mbTotal');
    if (mb) mb.textContent = total;
    var bar = $('#mobileBar');
    if (bar) bar.classList.toggle('is-on', n > 0);
    document.body.classList.toggle('has-bar', n > 0);
    renderCartItems();
  }

  function checkoutOrder() {
    if (!cart.length) {
      toast('Tu carrito está vacío. Agrega productos primero.', 'err');
      return;
    }
    var lines = cart.map(function (it) {
      var p = BY_ID.get(it.id);
      return '• ' + it.qty + '× ' + p.name + ' — ' + money(p.price * it.qty);
    });
    var msg = (STORE.whatsappMessage || 'Hola SIGUIENTE NIVEL, quiero hacer un pedido.') +
      '\n\n' + lines.join('\n') +
      '\n\nTotal: ' + money(cartTotal()) +
      '\n\nQuiero coordinar entrega en La Paz / El Alto y pago en efectivo o QR.';
    window.open(waLink(msg), '_blank', 'noopener');
    toast('Abriendo WhatsApp con tu pedido…');
  }

  function fillQuick() {
    if (!qvProduct) return;
    var p = qvProduct;
    var s = stockInfo(p);
    var art = $('#qvArt');
    if (art) art.innerHTML = productArt(p, 'q');
    var cat = $('#qvCat');
    if (cat) cat.textContent = catLabel(p.cat);
    var name = $('#qvName');
    if (name) name.textContent = p.name;
    var rating = $('#qvRating');
    if (rating) {
      rating.innerHTML = '<b>★★★★★</b><span>' + Number(p.rating || 0).toFixed(1) +
        ' · ' + (Number(p.reviews) || 0) + ' reseñas</span>';
    }
    var desc = $('#qvDesc');
    if (desc) desc.textContent = p.desc || '';
    var price = $('#qvPrice');
    if (price) {
      price.innerHTML = '<strong>' + money(p.price) + '</strong>' +
        (hasOffer(p) ? '<small>' + money(p.oldPrice) + '</small>' : '');
    }
    var specs = $('#qvSpecs');
    if (specs) {
      specs.innerHTML = (p.specs || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    }
    var qv = $('#qvQtyValue');
    if (qv) qv.textContent = String(qty);
    var stock = $('#qvStock');
    if (stock) {
      stock.className = 'qv-stock ' + s.cls;
      stock.textContent = s.txt;
    }
    var minus = $('#qvMinus');
    if (minus) minus.disabled = qty <= 1;
    var plus = $('#qvPlus');
    if (plus) plus.disabled = qty >= maxQty(p);
    var add = $('#qvAdd');
    if (add) add.disabled = Number(p.stock) <= 0;
    var buy = $('#qvBuy');
    if (buy) buy.href = waLink(directMessage(p, qty));
  }

  function openQuick(id) {
    var p = BY_ID.get(Number(id));
    if (!p) return;
    qvProduct = p;
    qty = 1;
    fillQuick();
    var body = $('.qv-body');
    if (body) body.scrollTop = 0;
    openPanel($('#quickView'));
  }

  function openCart() {
    updateCartUI();
    openPanel($('#cartDrawer'));
  }

  function openPanel(el) {
    if (!el) return;
    if (activePanel === el) return;
    var keepFocus = activePanel ? lastFocus : (document.activeElement || null);
    if (activePanel) closePanel(false);
    if (overlayEl && overlayEl.classList.contains('is-open')) closeOverlay(false);
    lastFocus = keepFocus;
    activePanel = el;
    el.inert = false;
    el.setAttribute('aria-hidden', 'false');
    el.classList.add('is-open');
    if (scrimEl) {
      scrimEl.hidden = false;
      requestAnimationFrame(function () { scrimEl.classList.add('is-on'); });
    }
    lock('panel');
    var focusEl = el.querySelector('.drawer-x, [data-close-qv], [data-close-cart]');
    setTimeout(function () {
      if (activePanel === el && focusEl) focusEl.focus({ preventScroll: true });
    }, 80);
  }

  function closePanel(restoreFocus) {
    var el = activePanel;
    if (!el) return;
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    el.inert = true;
    activePanel = null;
    unlock('panel');
    if (scrimEl) {
      scrimEl.classList.remove('is-on');
      setTimeout(function () { if (!activePanel) scrimEl.hidden = true; }, 340);
    }
    if (restoreFocus !== false && lastFocus && lastFocus.focus) {
      lastFocus.focus({ preventScroll: true });
    }
    lastFocus = null;
  }

  function openOverlay() {
    if (!overlayEl) return;
    if (activePanel) closePanel(false);
    overlayLastFocus = document.activeElement || null;
    overlayEl.inert = false;
    overlayEl.setAttribute('aria-hidden', 'false');
    overlayEl.classList.add('is-open');
    var burger = $('#navBurger');
    if (burger) {
      burger.classList.add('is-open');
      burger.setAttribute('aria-expanded', 'true');
    }
    lock('overlay');
    var close = $('#ovClose');
    setTimeout(function () {
      if (overlayEl.classList.contains('is-open') && close) close.focus({ preventScroll: true });
    }, 60);
  }

  function closeOverlay(restoreFocus) {
    if (!overlayEl || !overlayEl.classList.contains('is-open')) return;
    overlayEl.classList.remove('is-open');
    overlayEl.setAttribute('aria-hidden', 'true');
    overlayEl.inert = true;
    var burger = $('#navBurger');
    if (burger) {
      burger.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
    }
    unlock('overlay');
    if (restoreFocus !== false && overlayLastFocus && overlayLastFocus.focus) {
      overlayLastFocus.focus({ preventScroll: true });
    }
    overlayLastFocus = null;
  }

  function trapFocus(e) {
    var panel = activePanel || (overlayEl && overlayEl.classList.contains('is-open') ? overlayEl : null);
    if (!panel) return;
    var items = $$('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', panel)
      .filter(function (el) { return el.getClientRects().length > 0; });
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function initTheme() {
    var toggle = $('#themeToggle');
    if (!toggle) return;
    function sync() {
      var dark = document.documentElement.getAttribute('data-theme') !== 'light';
      toggle.setAttribute('aria-checked', String(dark));
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', dark ? '#08070B' : '#EEEDF2');
    }
    sync();
    toggle.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      safeStore.set(THEME_KEY, next);
      sync();
    });
  }

  function initSplash() {
    var splash = $('#splash');
    if (!splash) return;
    if (safeSession.get(SPLASH_KEY) === '1') {
      splash.hidden = true;
      return;
    }
    safeSession.set(SPLASH_KEY, '1');
    lock('splash');
    var bar = $('#splashBar');
    var pct = $('#splashPct');
    var reduced = prefersReduced();
    var mobile = window.matchMedia && window.matchMedia('(max-width: 767.98px)').matches;
    var duration = reduced ? 120 : (mobile ? 650 : 900);
    var start = performance.now();
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      if (bar) bar.style.width = '100%';
      if (pct) pct.textContent = '100';
      splash.classList.add('is-done');
      unlock('splash');
      setTimeout(function () { splash.hidden = true; }, 1100);
    }
    function tick(now) {
      var p = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      var v = Math.round(eased * 100);
      if (bar) bar.style.width = v + '%';
      if (pct) pct.textContent = String(v);
      if (p < 1) requestAnimationFrame(tick);
      else finish();
    }
    requestAnimationFrame(tick);
    setTimeout(finish, duration + 600);
  }

  function initPromo() {
    var promo = $('#promo');
    var close = $('#promoClose');
    if (!promo) return;
    if (safeStore.get(PROMO_KEY) === 'off') promo.classList.add('is-off');
    if (close) {
      close.addEventListener('click', function () {
        promo.classList.add('is-off');
        safeStore.set(PROMO_KEY, 'off');
      });
    }
  }

  function initNav() {
    navEl = $('#nav');
    var links = $$('.nav-link');
    navSections = links.map(function (a) {
      return { link: a, section: document.querySelector(a.getAttribute('href')) };
    }).filter(function (item) { return !!item.section; });
    var burger = $('#navBurger');
    if (burger) {
      burger.addEventListener('click', function () {
        if (overlayEl && overlayEl.classList.contains('is-open')) closeOverlay();
        else openOverlay();
      });
    }
    var ovClose = $('#ovClose');
    if (ovClose) ovClose.addEventListener('click', function () { closeOverlay(); });
    $$('[data-ov]').forEach(function (a) {
      a.addEventListener('click', function () { closeOverlay(false); });
    });
    overlayEl = $('#navOverlay');
    if (overlayEl) {
      overlayEl.inert = true;
      overlayEl.setAttribute('aria-hidden', 'true');
    }
  }

  function initPanels() {
    scrimEl = $('#scrim');
    var cartBtn = $('#cartBtn');
    var mbBtn = $('#mbBtn');
    var checkoutBtn = $('#checkoutBtn');
    if (cartBtn) cartBtn.addEventListener('click', openCart);
    if (mbBtn) mbBtn.addEventListener('click', openCart);
    if (checkoutBtn) checkoutBtn.addEventListener('click', checkoutOrder);
    if (scrimEl) scrimEl.addEventListener('click', function () { closePanel(); });

    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-close-cart]') || e.target.closest('[data-close-qv]')) closePanel();
    });

    var qv = $('#quickView');
    var cartDrawer = $('#cartDrawer');
    [qv, cartDrawer].forEach(function (el) {
      if (!el) return;
      el.inert = true;
      el.setAttribute('aria-hidden', 'true');
    });

    var minus = $('#qvMinus');
    if (minus) minus.addEventListener('click', function () {
      qty = Math.max(1, qty - 1);
      fillQuick();
    });
    var plus = $('#qvPlus');
    if (plus) plus.addEventListener('click', function () {
      if (!qvProduct) return;
      qty = Math.min(maxQty(qvProduct), qty + 1);
      fillQuick();
    });
    var qvAdd = $('#qvAdd');
    if (qvAdd) qvAdd.addEventListener('click', function () {
      if (qvProduct) addToCart(qvProduct.id, qty);
    });
    var qvBuy = $('#qvBuy');
    if (qvBuy) qvBuy.addEventListener('click', function () {
      setTimeout(function () { closePanel(false); }, 140);
    });

    var cartItems = $('#cartItems');
    if (cartItems) {
      cartItems.addEventListener('click', function (e) {
        var inc = e.target.closest('[data-cart-inc]');
        if (inc) {
          var il = cart.find(function (it) { return it.id === Number(inc.getAttribute('data-cart-inc')); });
          if (il) setCartQty(il.id, il.qty + 1);
          return;
        }
        var dec = e.target.closest('[data-cart-dec]');
        if (dec) {
          var dl = cart.find(function (it) { return it.id === Number(dec.getAttribute('data-cart-dec')); });
          if (dl) setCartQty(dl.id, dl.qty - 1);
          return;
        }
        var rem = e.target.closest('[data-cart-remove]');
        if (rem) removeFromCart(rem.getAttribute('data-cart-remove'));
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (activePanel) closePanel();
        else if (overlayEl && overlayEl.classList.contains('is-open')) closeOverlay();
        else {
          var flipped = document.querySelector('.pcard.is-flipped');
          if (flipped && flipped.contains(document.activeElement)) flipCard(flipped, false);
        }
      } else if (e.key === 'Tab') {
        trapFocus(e);
      }
    });
  }

  function initReveal() {
    var els = $$('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.01, rootMargin: '0px 0px 12% 0px' });
      els.forEach(function (el) { io.observe(el); });
      setTimeout(function () {
        els.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-in');
        });
      }, 1600);
    }
    var track = $('#processTrack');
    if (track) {
      if (!('IntersectionObserver' in window)) {
        track.classList.add('is-in');
      } else {
        var pio = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              track.classList.add('is-in');
              pio.disconnect();
            }
          });
        }, { threshold: 0.25 });
        pio.observe(track);
      }
    }
  }

  function initCounters() {
    var nums = $$('.stat-num[data-count]');
    if (!nums.length) return;
    var reduced = prefersReduced();
    function run(el) {
      var target = Number(el.getAttribute('data-count')) || 0;
      var suffix = el.getAttribute('data-suffix') || '';
      if (reduced) {
        el.textContent = fmtNum(target) + suffix;
        return;
      }
      var start = performance.now();
      var dur = 1600;
      function tick(now) {
        var p = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmtNum(Math.round(target * eased)) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
    if (!('IntersectionObserver' in window)) {
      nums.forEach(run);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          run(en.target);
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.5 });
    nums.forEach(function (n) { io.observe(n); });
  }

  function initRotator() {
    var el = $('#rotatorWord');
    if (!el) return;
    var words = ['MÁS ENERGÍA', 'MÁS FUERZA', 'MÁS RESISTENCIA', 'MEJOR FOCO', 'MEJOR RECUPERACIÓN'];
    var i = 0;
    var reduced = prefersReduced();
    setInterval(function () {
      i = (i + 1) % words.length;
      if (reduced) {
        el.textContent = words[i];
        return;
      }
      el.classList.add('is-swap');
      setTimeout(function () {
        el.textContent = words[i];
        el.classList.remove('is-swap');
      }, 250);
    }, 2800);
  }

  function initHeroFX() {
    if (!finePointer() || prefersReduced()) return;
    var hero = $('.hero');
    var spot = $('#heroSpotlight');
    if (hero && spot) {
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        spot.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        spot.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    }
    var visual = $('.hero-visual');
    var product = $('#heroProduct');
    if (visual && product) {
      visual.addEventListener('pointermove', function (e) {
        var r = visual.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        product.style.transform = 'rotateX(' + (-py * 10).toFixed(2) + 'deg) rotateY(' + (px * 12).toFixed(2) + 'deg)';
      });
      visual.addEventListener('pointerleave', function () {
        product.style.transform = '';
      });
    }
  }

  function initButtons() {
    if (finePointer() && !prefersReduced()) {
      $$('[data-magnetic]').forEach(function (btn) {
        btn.addEventListener('pointermove', function (e) {
          var r = btn.getBoundingClientRect();
          var x = (e.clientX - r.left - r.width / 2) / r.width;
          var y = (e.clientY - r.top - r.height / 2) / r.height;
          btn.style.transform = 'translate(' + (x * 8).toFixed(2) + 'px,' + (y * 6 - 2).toFixed(2) + 'px)';
        });
        btn.addEventListener('pointerleave', function () {
          btn.style.transform = '';
        });
      });
    }
    document.addEventListener('pointerdown', function (e) {
      var btn = e.target.closest('[data-ripple]');
      if (!btn) return;
      var r = btn.getBoundingClientRect();
      var size = Math.max(r.width, r.height);
      var span = document.createElement('span');
      span.className = 'ripple';
      span.style.width = size + 'px';
      span.style.height = size + 'px';
      span.style.left = (e.clientX - r.left - size / 2) + 'px';
      span.style.top = (e.clientY - r.top - size / 2) + 'px';
      btn.appendChild(span);
      setTimeout(function () { if (span.parentNode) span.parentNode.removeChild(span); }, 650);
    });
  }

  function initAccordion() {
    var acc = $('#accordion');
    if (!acc) return;
    acc.addEventListener('click', function (e) {
      var head = e.target.closest('.acc-head');
      if (!head) return;
      var item = head.closest('.acc-item');
      var isOpen = item.classList.contains('open');
      $$('.acc-item', acc).forEach(function (it) {
        if (it === item) return;
        it.classList.remove('open');
        var h = it.querySelector('.acc-head');
        if (h) h.setAttribute('aria-expanded', 'false');
      });
      item.classList.toggle('open', !isOpen);
      head.setAttribute('aria-expanded', String(!isOpen));
    });
  }

  function initLookbook() {
    var root = $('#lookEditorial');
    if (!root) return;
    var entries = $$('.look-entry', root);
    var panels = $$('.look-panel', root);
    if (!entries.length || entries.length !== panels.length) return;

    var stage = $('#lookStage', root);
    var panelsWrap = $('.look-panels', root);
    var current = $('#lookCurrent', root);
    var mq = window.matchMedia ? window.matchMedia('(max-width: 767.98px)') : null;
    var currentIndex = 0;
    var scrollRaf = 0;

    function isMobile() {
      return !!(mq && mq.matches);
    }

    function setLook(index, focus) {
      index = ((index % entries.length) + entries.length) % entries.length;
      currentIndex = index;
      entries.forEach(function (entry, i) {
        var on = i === index;
        entry.classList.toggle('is-active', on);
        entry.setAttribute('aria-pressed', String(on));
      });
      panels.forEach(function (panel, i) {
        var on = i === index;
        panel.classList.toggle('is-active', on);
        if (isMobile()) panel.removeAttribute('aria-hidden');
        else panel.setAttribute('aria-hidden', String(!on));
      });
      if (current) current.textContent = (index < 9 ? '0' : '') + (index + 1);
      if (focus && entries[index]) entries[index].focus();
    }

    entries.forEach(function (entry, i) {
      entry.addEventListener('mouseenter', function () { setLook(i); });
      entry.addEventListener('focus', function () { setLook(i); });
      entry.addEventListener('click', function () { setLook(i); });
      entry.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          setLook(i + 1, true);
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          setLook(i - 1, true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          setLook(0, true);
        } else if (e.key === 'End') {
          e.preventDefault();
          setLook(entries.length - 1, true);
        }
      });
    });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (items) {
        if (isMobile()) return;
        var best = null;
        items.forEach(function (item) {
          if (!item.isIntersecting) return;
          if (!best || item.intersectionRatio > best.intersectionRatio) best = item;
        });
        if (best) {
          var index = entries.indexOf(best.target);
          if (index !== -1 && index !== currentIndex) setLook(index);
        }
      }, { rootMargin: '-42% 0px -42% 0px', threshold: [0, 0.25, 0.5, 1] });
      entries.forEach(function (entry) { io.observe(entry); });
    }

    if (panelsWrap) {
      panelsWrap.addEventListener('scroll', function () {
        if (!isMobile() || scrollRaf) return;
        scrollRaf = requestAnimationFrame(function () {
          scrollRaf = 0;
          var center = panelsWrap.scrollLeft + panelsWrap.clientWidth / 2;
          var best = 0;
          var distance = Infinity;
          panels.forEach(function (panel, i) {
            var mid = panel.offsetLeft + panel.offsetWidth / 2;
            var d = Math.abs(mid - center);
            if (d < distance) {
              distance = d;
              best = i;
            }
          });
          if (best !== currentIndex) setLook(best);
        });
      }, { passive: true });
    }

    if (stage && finePointer() && !prefersReduced()) {
      var parallaxRaf = 0;
      var pointerX = 0;
      var pointerY = 0;
      stage.addEventListener('pointermove', function (e) {
        pointerX = e.clientX;
        pointerY = e.clientY;
        if (parallaxRaf) return;
        parallaxRaf = requestAnimationFrame(function () {
          parallaxRaf = 0;
          var rect = stage.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var x = ((pointerX - rect.left) / rect.width - 0.5) * 2;
          var y = ((pointerY - rect.top) / rect.height - 0.5) * 2;
          stage.style.setProperty('--look-x', x.toFixed(3));
          stage.style.setProperty('--look-y', y.toFixed(3));
        });
      }, { passive: true });
      stage.addEventListener('pointerleave', function () {
        stage.style.setProperty('--look-x', '0');
        stage.style.setProperty('--look-y', '0');
      });
    }

    function onModeChange() {
      setLook(currentIndex);
    }
    if (mq) {
      if (mq.addEventListener) mq.addEventListener('change', onModeChange);
      else if (mq.addListener) mq.addListener(onModeChange);
    }

    setLook(0);
  }

  function initProgress() {
    prRingEl = $('#progressRing');
    prFillEl = $('#prFill');
    if (prRingEl) {
      prRingEl.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: prefersReduced() ? 'auto' : 'smooth' });
      });
    }
  }

  function initContact() {
    if (!WA_PHONE) return;
    $$('a[href*="wa.me/"]').forEach(function (a) {
      var href = a.getAttribute('href') || '';
      var marker = '?text=';
      var idx = href.indexOf(marker);
      var msg = STORE.whatsappMessage || 'Hola SIGUIENTE NIVEL, quiero hacer un pedido.';
      if (idx !== -1) {
        try { msg = decodeURIComponent(href.slice(idx + marker.length)); } catch (e) {}
      }
      a.href = waLink(msg);
    });
    $$('[data-phone]').forEach(function (el) {
      el.textContent = STORE.phoneDisplay || ('+' + WA_PHONE);
    });
  }

  function initMotionPause() {
    if (prefersReduced() || !('IntersectionObserver' in window)) return;
    var els = $$('.marquee-track, .testi-track, .hv-product > svg, .cap-1, .cap-2, .cap-3, .hv-ring, .blob, .dot-live');
    if (!els.length) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        en.target.classList.toggle('anim-paused', !en.isIntersecting);
      });
    }, { rootMargin: '120px' });
    els.forEach(function (el) { io.observe(el); });
  }

  function initYear() {
    var y = $('#year');
    if (y) y.textContent = String(new Date().getFullYear());
  }

  function initCatalog() {
    var grid = $('#productGrid');
    if (grid) grid.addEventListener('click', onGridClick);

    var filters = $('#catalogFilters');
    if (filters) {
      filters.addEventListener('click', function (e) {
        var b = e.target.closest('.filter[data-filter]');
        if (!b) return;
        state.cat = b.getAttribute('data-filter');
        syncFilters();
        renderCatalog();
      });
    }

    var search = $('#searchInput');
    if (search) {
      var timer;
      search.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          state.q = search.value.trim();
          renderCatalog();
        }, 140);
      });
    }

    var sort = $('#sortSelect');
    if (sort) {
      sort.addEventListener('change', function () {
        state.sort = sort.value;
        renderCatalog();
      });
    }

    var reset = $('#resetFilters');
    if (reset) reset.addEventListener('click', resetCatalog);

    var loadMore = $('#loadMore');
    if (loadMore) loadMore.addEventListener('click', function () { renderCatalog('more'); });

    var loadAll = $('#loadAll');
    if (loadAll) loadAll.addEventListener('click', function () { renderCatalog('all'); });

    var showLess = $('#showLess');
    if (showLess) showLess.addEventListener('click', function () { renderCatalog('less'); });

    var lastBatch = batchSize();
    window.addEventListener('resize', function () {
      var next = batchSize();
      if (next === lastBatch) return;
      lastBatch = next;
      if (state.shown < next) renderCatalog('grow');
      else updateCatalogMore(visibleProducts().length);
    });

    $$('.cat-card[data-cat]').forEach(function (card) {
      card.addEventListener('click', function () {
        state.cat = card.getAttribute('data-cat');
        state.q = '';
        if (search) search.value = '';
        syncFilters();
        renderCatalog();
        var target = $('#catalogo');
        if (target) target.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
      });
    });

    syncFilters();
    updateCatCounts();
    renderCatalog();
  }

  var scrollTicking = false;
  var sectionTops = [];
  var docHeight = 0;
  var viewportH = 0;
  var scrollMetricsDirty = true;

  function measureScroll() {
    var y = window.scrollY || window.pageYOffset || 0;
    viewportH = window.innerHeight;
    docHeight = document.documentElement.scrollHeight;
    sectionTops = navSections.map(function (item) {
      return item.section ? item.section.getBoundingClientRect().top + y : Infinity;
    });
    scrollMetricsDirty = false;
  }

  function onScroll() {
    if (scrollMetricsDirty) measureScroll();
    var y = window.scrollY || window.pageYOffset || 0;
    if (navEl) navEl.classList.toggle('is-scrolled', y > 16);

    if (navSections.length) {
      var current = navSections[0].link;
      for (var i = 0; i < navSections.length; i++) {
        if (y + 160 >= sectionTops[i]) current = navSections[i].link;
      }
      if (viewportH + y >= docHeight - 8) {
        current = navSections[navSections.length - 1].link;
      }
      navSections.forEach(function (item) {
        item.link.classList.toggle('is-active', item.link === current);
      });
    }

    var max = docHeight - viewportH;
    var progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    if (prFillEl) prFillEl.style.strokeDashoffset = String(119.4 * (1 - progress));
    if (prRingEl) prRingEl.classList.toggle('is-on', y > 420);
  }

  function requestScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(function () {
      scrollTicking = false;
      onScroll();
    });
  }

  function initScroll() {
    measureScroll();
    window.addEventListener('scroll', requestScroll, { passive: true });
    window.addEventListener('resize', function () {
      scrollMetricsDirty = true;
      requestScroll();
    });
    window.addEventListener('load', function () {
      scrollMetricsDirty = true;
      requestScroll();
    });
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function () {
        scrollMetricsDirty = true;
        requestScroll();
      });
      ro.observe(document.body);
    }
    onScroll();
  }

  function init() {
    cart = loadCart();
    safe(initTheme, 'theme');
    safe(initSplash, 'splash');
    safe(initPromo, 'promo');
    safe(initNav, 'nav');
    safe(initPanels, 'panels');
    safe(initReveal, 'reveal');
    safe(initCounters, 'counters');
    safe(initRotator, 'rotator');
    safe(initHeroFX, 'hero-fx');
    safe(initMotionPause, 'motion-pause');
    safe(initButtons, 'buttons');
    safe(initAccordion, 'accordion');
    safe(initLookbook, 'lookbook');
    safe(initProgress, 'progress');
    safe(initYear, 'year');
    safe(initContact, 'contact');
    safe(initCatalog, 'catalog');
    safe(updateCartUI, 'cart');
    safe(initScroll, 'scroll');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
