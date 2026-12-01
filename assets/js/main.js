/* ------------------------------------------------------------------
   TimeLord — comportements du site. Vanille, sans build.
   ------------------------------------------------------------------ */

(function () {
  'use strict';

  var CONFIG = window.TL_CONFIG || {};
  var DICT = window.TL_I18N || {};
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* ---------- Nombre d'inscrits ---------- */

  // Lu dans Firestore plus bas ; tant qu'il n'est pas arrivé, rien ne s'affiche.
  var signupCount = 0;

  function renderCount() {
    var el = document.getElementById('signup-count');
    if (!el || !signupCount) return;
    var n = signupCount.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US');
    // Le nombre en gras, le reste de la phrase autour, sans passer par innerHTML.
    var bits = t(signupCount === 1 ? 'hero.countOne' : 'hero.count').split('{n}');
    var strong = document.createElement('strong');
    strong.textContent = n;
    el.replaceChildren(bits[0], strong, bits[1] || '');
    el.hidden = false;
    placeBubble();
  }

  // La bulle se centre sur le bouton, dont la largeur change avec la langue
  // (« S'inscrire », « Join ») et l'écran : le CSS ne peut pas le savoir, la
  // bulle n'étant pas dans le bouton. Si elle dépasse à droite de l'écran,
  // elle se décale vers la gauche et sa queue, elle, reste pointée sur le
  // milieu du bouton.
  function placeBubble() {
    var el = document.getElementById('signup-count');
    var btn = document.getElementById('signup-submit');
    var box = document.getElementById('signup-box');
    if (!el || el.hidden || !btn || !box) return;
    var b = btn.getBoundingClientRect();
    var o = box.getBoundingClientRect();
    var w = el.offsetWidth;
    var center = b.left + b.width / 2 - o.left;
    var left = center - w / 2;
    var room = document.documentElement.clientWidth - 8 - o.left; // 8 px du bord
    if (left + w > room) left = room - w;
    el.style.left = Math.round(left) + 'px';
    el.style.setProperty('--tail', Math.round(center - left) + 'px');
  }

  window.addEventListener('resize', placeBubble);
  // La police arrive après le premier rendu, et change la largeur du bouton.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeBubble);

  /* ---------- Langue ---------- */

  var LANGS = ['fr', 'en'];
  var lang = 'fr';

  function pickLang() {
    var fromUrl = new URLSearchParams(location.search).get('lang');
    if (LANGS.indexOf(fromUrl) !== -1) return fromUrl;
    var stored = null;
    try { stored = localStorage.getItem('tl-lang'); } catch (e) { /* mode privé */ }
    if (LANGS.indexOf(stored) !== -1) return stored;
    return (navigator.language || 'fr').toLowerCase().indexOf('fr') === 0 ? 'fr' : 'en';
  }

  function t(key) {
    var pack = DICT[lang] || {};
    return Object.prototype.hasOwnProperty.call(pack, key) ? pack[key] : (DICT.fr || {})[key];
  }

  function applyLang(next) {
    lang = LANGS.indexOf(next) !== -1 ? next : 'fr';
    document.documentElement.lang = lang;
    try { localStorage.setItem('tl-lang', lang); } catch (e) { /* ignore */ }

    $$('[data-i18n]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n'));
      if (typeof v === 'string') el.textContent = v;
    });

    $$('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(/\s+/).forEach(function (pair) {
        var bits = pair.split(':');
        var v = t(bits[1]);
        if (bits[0] && typeof v === 'string') el.setAttribute(bits[0], v);
      });
    });

    $$('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    });

    renderCount();
  }

  $$('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { applyLang(b.dataset.lang); });
  });

  /* ---------- Parallaxe à la souris ---------- */

  // Chaque plan porte sa profondeur dans --d ; on ne pose ici que la position
  // du curseur, et le CSS fait le décalage. Souris seulement : au doigt, le
  // décor reste tranquille.
  var scene = $('#scene');
  var root = document.documentElement;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (scene && fine && !still) {
    var px = 0;
    var py = 0;
    var queued = false;

    function paint() {
      queued = false;
      root.style.setProperty('--px', px.toFixed(3));
      root.style.setProperty('--py', py.toFixed(3));
    }

    window.addEventListener('pointermove', function (e) {
      px = (e.clientX / window.innerWidth - 0.5) * 2;
      py = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!queued) {
        queued = true;
        window.requestAnimationFrame(paint);
      }
    }, { passive: true });

    // Souris sortie de la page : le décor revient au repos.
    document.addEventListener('pointerleave', function () {
      px = 0;
      py = 0;
      paint();
    });
  }

  /* ---------- Réseaux ---------- */

  var SOCIALS = [
    { key: 'tiktok', label: 'TikTok', path: 'M16.6 5.8a4.8 4.8 0 0 1-1-2.8h-3v12.1a2.7 2.7 0 1 1-2-2.6V9.4a5.8 5.8 0 1 0 5 5.7V9.6a7.8 7.8 0 0 0 4.5 1.4V8a4.8 4.8 0 0 1-3.5-2.2Z' },
    { key: 'instagram', label: 'Instagram', path: 'M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.3 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.3 1 .4 2.2.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.3 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .3-2.2.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.3-2.2-.4a3.8 3.8 0 0 1-1.4-.9 3.8 3.8 0 0 1-.9-1.4c-.2-.4-.3-1-.4-2.2-.1-1.3-.1-1.7-.1-4.9s0-3.6.1-4.9c.1-1.2.3-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.3 2.2-.4 1.3-.1 1.7-.1 4.8-.1Zm0 3.8a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm0 9.9a3.9 3.9 0 1 1 0-7.8 3.9 3.9 0 0 1 0 7.8Zm7.6-10.1a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 0 1 2.8 0Z' },
    // Le cercle et la barre de Patreon, à l'échelle des autres marques.
    { key: 'patreon', label: 'Patreon', path: 'M2.4 2.8h3.9v18.4H2.4V2.8Zm12.3 0a6.9 6.9 0 1 1 0 13.8 6.9 6.9 0 0 1 0-13.8Z' },
    { key: 'youtube', label: 'YouTube', path: 'M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z' },
    { key: 'x', label: 'X', path: 'M18.2 2.3h3.4l-7.4 8.4L23 21.7h-6.8l-5.3-6.9-6.1 6.9H1.4l7.9-9-8.5-10.4h7l4.8 6.3 5.6-6.3Zm-1.2 17.4h1.9L7.1 4.2H5L17 19.7Z' },
    { key: 'bluesky', label: 'Bluesky', path: 'M5.8 3.9C8.5 5.9 11.3 10 12 12.3c.7-2.3 3.5-6.4 6.2-8.4 1.9-1.5 5-2.6 5 1 0 .7-.4 5.8-.6 6.6-.8 2.9-3.7 3.6-6.3 3.2 4.5.8 5.7 3.4 3.2 6-4.7 4.8-6.8-1.2-7.3-2.8-.1-.3-.2-.4-.2-.3 0-.1-.1 0-.2.3-.5 1.6-2.6 7.6-7.3 2.8-2.5-2.6-1.3-5.2 3.2-6-2.6.4-5.5-.3-6.3-3.2-.2-.8-.6-5.9-.6-6.6 0-3.6 3.1-2.5 5-1Z' },
    { key: 'discord', label: 'Discord', path: 'M20.3 4.9A19 19 0 0 0 15.6 3.5l-.2.4a17 17 0 0 0-6.8 0l-.2-.4A19 19 0 0 0 3.7 5 20 20 0 0 0 .3 18.3a19 19 0 0 0 5.7 2.9l1.2-1.9a12 12 0 0 1-1.9-.9l.5-.4a13.6 13.6 0 0 0 12.4 0l.5.4a12 12 0 0 1-1.9.9l1.2 1.9a19 19 0 0 0 5.7-2.9A20 20 0 0 0 20.3 4.9ZM8.3 15.3c-1.1 0-2-1-2-2.3s.9-2.3 2-2.3 2 1 2 2.3-.9 2.3-2 2.3Zm7.4 0c-1.1 0-2-1-2-2.3s.9-2.3 2-2.3 2 1 2 2.3-.9 2.3-2 2.3Z' },
  ];

  var links = CONFIG.links || {};
  var socialsEl = $('#socials');
  var shown = 0;

  SOCIALS.forEach(function (s) {
    if (!links[s.key]) return;
    shown++;
    var li = document.createElement('li');
    li.innerHTML =
      '<a href="' + links[s.key] + '" target="_blank" rel="noopener noreferrer" data-net="' + s.key + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + s.path + '"/></svg>' +
      '<span>' + s.label + '</span></a>';
    socialsEl.appendChild(li);
  });

  // Aucun lien configuré : on masque le bloc plutôt que d'afficher une promesse vide.
  if (shown) $('#follow').hidden = false;

  var steam = $('#cta-steam');
  if (links.steam) {
    steam.href = links.steam;
    steam.target = '_blank';
    steam.rel = 'noopener noreferrer';
    var note = $('#steam-note');
    if (note) note.remove();
  } else {
    steam.setAttribute('aria-disabled', 'true');
    steam.addEventListener('click', function (e) { e.preventDefault(); });
  }

  /* ---------- Inscription ---------- */

  var box = $('#signup-box');
  var form = $('#signup');
  var input = $('#signup-email');
  var submit = $('#signup-submit');
  var label = submit.querySelector('span');
  var msg = $('#signup-msg');
  var done = $('#signup-done');
  var fb = CONFIG.firebase || {};

  function setMsg(text, state) {
    msg.removeAttribute('data-i18n');
    msg.textContent = text;
    msg.className = 'signup__msg' + (state ? ' is-' + state : '');
  }

  // Une gerbe d'étincelles carrées, comme les éclats du sort dans le jeu.
  // Des <div> animées par l'API Web Animations : pas de canvas, rien à
  // nettoyer à la main, chaque éclat se retire à la fin de sa course.
  var SPARK_COLORS = ['#f0b454', '#ffd88a', '#fff4d6', '#a98ae0', '#ff6f9c'];

  function burst(x, y) {
    var layer = document.createElement('div');
    layer.className = 'sparks';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);

    var ring = document.createElement('span');
    ring.className = 'shock';
    ring.style.left = x + 'px';
    ring.style.top = y + 'px';
    layer.appendChild(ring);

    var count = 42;
    var left = count + 1;
    function settle() { if (--left === 0) layer.remove(); }

    ring.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 1 },
        { transform: 'translate(-50%, -50%) scale(7)', opacity: 0 },
      ],
      { duration: 900, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' }
    ).onfinish = settle;

    for (var i = 0; i < count; i++) {
      var s = document.createElement('span');
      var size = 3 + Math.round(Math.random() * 3) * 2; // 3, 5, 7 ou 9 px
      s.style.width = s.style.height = size + 'px';
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      s.style.background = SPARK_COLORS[i % SPARK_COLORS.length];
      layer.appendChild(s);

      // Surtout vers le haut, en éventail, puis la gravité reprend la main.
      var angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
      var speed = 90 + Math.random() * 190;
      var dx = Math.cos(angle) * speed;
      var dy = Math.sin(angle) * speed;
      var fall = 120 + Math.random() * 120;

      s.animate(
        [
          { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
          { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) rotate(90deg)', opacity: 1, offset: 0.45 },
          { transform: 'translate(calc(-50% + ' + dx * 1.25 + 'px), calc(-50% + ' + (dy + fall) + 'px)) rotate(180deg)', opacity: 0 },
        ],
        {
          duration: 900 + Math.random() * 700,
          delay: Math.random() * 90,
          easing: 'cubic-bezier(0.15, 0.6, 0.35, 1)',
          fill: 'both',
        }
      ).onfinish = settle;
    }
  }

  function celebrate() {
    var r = submit.getBoundingClientRect();
    if (!still) burst(r.left + r.width / 2, r.top + r.height / 2);

    // Le sort répond : le halo de la plate-forme et le Maître s'embrasent.
    root.classList.remove('is-cast');
    void root.offsetWidth; // relance l'animation si on recommence
    root.classList.add('is-cast');

    // Le formulaire s'efface, la confirmation prend sa place au même endroit.
    box.classList.add('is-done');
    form.setAttribute('inert', '');
    form.setAttribute('aria-hidden', 'true');
    done.removeAttribute('aria-hidden');
    // Annoncé aux lecteurs d'écran, invisible à l'œil : la carte le dit déjà.
    setMsg(t('hero.okTitle') + ' ' + t('hero.okText'), 'sr');
  }

  if (!fb.projectId || !fb.apiKey) {
    // Pas de projet branché : on le dit, plutôt que d'avaler l'adresse dans le vide.
    input.disabled = true;
    submit.setAttribute('aria-disabled', 'true');
    label.setAttribute('data-i18n', 'hero.soon');
    msg.setAttribute('data-i18n', 'hero.soonNote');
    form.addEventListener('submit', function (e) { e.preventDefault(); });
  } else {
    // Firestore, API REST : aucun SDK à charger. Les règles de sécurité
    // n'autorisent que la création dans la collection, jamais la lecture
    // (voir le README) : le nombre d'inscrits vit donc dans un document à
    // part, `stats/signups`, seul lisible par tous.
    var docs = 'projects/' + fb.projectId + '/databases/(default)/documents';
    var api = 'https://firestore.googleapis.com/v1/' + docs;
    var key = '?key=' + encodeURIComponent(fb.apiKey);
    var collection = fb.collection || 'signups';
    var statsDoc = docs + '/stats/signups';

    fetch(api + '/stats/signups' + key)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var n = d && d.fields && d.fields.count && parseInt(d.fields.count.integerValue, 10);
        if (n > 0) { signupCount = n; renderCount(); }
      })
      .catch(function () { /* pas de compteur : la pastille reste cachée */ });

    // Un identifiant de document à la Firestore, tiré au hasard ici : il faut
    // le connaître avant l'envoi, pour que le compteur puisse le citer.
    function newId() {
      var abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      var bytes = new Uint8Array(20);
      crypto.getRandomValues(bytes);
      var id = '';
      for (var i = 0; i < 20; i++) id += abc[bytes[i] % abc.length];
      return id;
    }

    var busy = false;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;

      var email = input.value.trim();
      if (!email || !input.checkValidity()) {
        setMsg(t('hero.err'), 'err');
        box.classList.remove('is-shake');
        void box.offsetWidth;
        box.classList.add('is-shake');
        input.focus();
        return;
      }

      busy = true;
      submit.setAttribute('aria-disabled', 'true');
      submit.classList.add('is-loading');
      input.disabled = true;
      setMsg('');

      var fields = {
        email: { stringValue: email },
        lang: { stringValue: lang },
        source: { stringValue: location.hostname || 'local' },
        createdAt: { timestampValue: new Date().toISOString() },
      };
      var id = newId();

      // L'adresse et le +1 du compteur partent dans un seul commit : Firestore
      // écrit les deux ou aucun, et les règles refusent un +1 qui ne cite pas
      // une inscription créée dans la même écriture.
      function commit() {
        return fetch(api + ':commit' + key, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            writes: [
              { update: { name: docs + '/' + collection + '/' + id, fields: fields }, currentDocument: { exists: false } },
              {
                update: { name: statsDoc, fields: { last: { stringValue: id } } },
                updateMask: { fieldPaths: ['last'] },
                updateTransforms: [{ fieldPath: 'count', increment: { integerValue: '1' } }],
                currentDocument: { exists: true },
              },
            ],
          }),
        });
      }

      // Repli : le compteur refusé (règles pas encore à jour, document
      // `stats/signups` absent), l'adresse passe quand même, seule. Le commit
      // étant tout ou rien, rien n'a été écrit au premier essai.
      function createOnly() {
        return fetch(api + '/' + collection + key, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: fields }),
        });
      }

      commit()
        .then(function (r) {
          if (r.ok) {
            if (signupCount) {
              signupCount++;
              renderCount();
              var bubble = document.getElementById('signup-count');
              bubble.classList.remove('is-bump');
              void bubble.offsetWidth; // relance le saut si on recommence
              bubble.classList.add('is-bump');
            }
            return r;
          }
          return createOnly();
        })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          submit.classList.remove('is-loading');
          form.reset();
          celebrate();
        })
        .catch(function () {
          busy = false;
          submit.classList.remove('is-loading');
          setMsg(t('hero.err'), 'err');
          input.disabled = false;
          submit.removeAttribute('aria-disabled');
        });
    });
  }

  applyLang(pickLang());
})();
