// Small enhancements. The site works without this file: the menu shows all
// links, pictures open as plain image links, and the list of dates is
// filtered whenever the site is rebuilt.
(function () {
  'use strict';

  // ---- Visitor statistics: no cookies, no fingerprint, nothing stored in the
  // browser. Off unless the page names a counter, and off for visitors who
  // ask not to be tracked.
  var counter = document.body.getAttribute('data-analytics');
  var optedOut = navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  function track(path, title, isEvent) {
    if (!counter || optedOut) return;
    var referrer = '';
    try {
      if (!isEvent && document.referrer && new URL(document.referrer).host !== location.host) referrer = new URL(document.referrer).host;
    } catch (e) { /* keep empty */ }
    var query = '?p=' + encodeURIComponent(path) +
      '&t=' + encodeURIComponent(title || document.title) +
      (isEvent ? '&e=true' : '') +
      '&r=' + encodeURIComponent(referrer) +
      '&s=' + encodeURIComponent([screen.width, screen.height, window.devicePixelRatio || 1].join(',')) +
      '&rnd=' + Math.random().toString(36).slice(2, 8);
    // The counter answers a plain image request (GoatCounter's documented /count).
    new Image().src = counter + query;
  }
  track(location.pathname);
  // Anything marked data-track counts as an event when it is used.
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-track]');
    if (el) track(el.getAttribute('data-track'), el.textContent.trim().slice(0, 60), true);
  });

  // ---- Calendar feed: the address of termine.ics on the host we are on, so
  // subscribing works on any address the site is published under.
  var feedLink = document.querySelector('link[rel="alternate"][type="text/calendar"]');
  if (feedLink) {
    var feedUrl = new URL(feedLink.getAttribute('href'), location.href).href;
    document.querySelectorAll('[data-feed]').forEach(function (el) {
      var kind = el.getAttribute('data-feed');
      if (kind === 'webcal') el.href = feedUrl.replace(/^https?:/, 'webcal:');
      if (kind === 'copy') el.setAttribute('data-copy', feedUrl);
      if (kind === 'text') el.textContent = feedUrl;
    });
  }

  // ---- "Adresse kopieren", for everyone whose mail link opens nothing
  document.querySelectorAll('[data-copy]').forEach(function (button) {
    if (!navigator.clipboard) return;
    var status = button.parentNode.querySelector('[data-copy-status]');
    button.hidden = false;
    button.addEventListener('click', function () {
      navigator.clipboard.writeText(button.getAttribute('data-copy')).then(function () {
        if (status) status.textContent = 'Kopiert';
        track('adresse-kopiert', '', true);
        setTimeout(function () { if (status) status.textContent = ''; }, 4000);
      }, function () {
        if (status) status.textContent = 'Kopieren hat nicht geklappt. Bitte von Hand markieren.';
      });
    });
  });

  // ---- Contact form
  var form = document.querySelector('[data-form]');
  if (form) {
    var formStatus = form.querySelector('[data-form-status]');
    var endpoint = form.getAttribute('data-endpoint');
    var mail = form.getAttribute('data-mail');
    var say = function (text, state) {
      formStatus.textContent = text;
      formStatus.setAttribute('data-state', state || '');
    };
    form.hidden = false;
    var wanted = new URLSearchParams(location.search).get('thema');
    if (wanted && form.elements.thema.querySelector('option[value="' + wanted.replace(/[^a-z]/g, '') + '"]')) form.elements.thema.value = wanted;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var el = form.elements;
      var topic = el.thema.options[el.thema.selectedIndex].text;
      // A filled trap field means a bot: pretend it worked, send nothing.
      if (el.website.value) { say('Danke, deine Nachricht ist angekommen.', 'ok'); form.reset(); return; }
      var subject = 'Anfrage über die Website: ' + topic;
      if (!endpoint) {
        // No form service: hand the finished message to the visitor's own mail.
        var text = el.nachricht.value + '\n\n' + el.name.value + '\n' + el.email.value;
        var ways = form.parentNode.querySelector('[data-send-ways]');
        var q = 'su=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
        ways.querySelector('[data-way="mail"]').href = 'mailto:' + mail + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
        ways.querySelector('[data-way="gmail"]').href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(mail) + '&' + q;
        ways.querySelector('[data-way="copy"]').setAttribute('data-copy', 'An: ' + mail + '\nBetreff: ' + subject + '\n\n' + text);
        ways.hidden = false;
        ways.querySelector('a').focus();
        say('', '');
        track('formular-fertig', topic, true);
        return;
      }
      var button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      say('Wird gesendet …', 'info');
      fetch(endpoint, {
        method: 'POST',
        // Sent like an ordinary web form (no preflight); the underscore fields
        // are understood by FormSubmit, other services ignore them.
        headers: { Accept: 'application/json' },
        body: new URLSearchParams({ name: el.name.value, email: el.email.value, thema: topic, nachricht: el.nachricht.value, _subject: subject, _replyto: el.email.value, _template: 'table', _captcha: 'false' })
      }).then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        form.reset();
        say('Danke, deine Nachricht ist angekommen. Ich melde mich bald.', 'ok');
        track('formular-gesendet', topic, true);
      }).catch(function () {
        say('Das Senden hat nicht geklappt. Schreib mir bitte direkt an ' + mail + '.', 'error');
        track('formular-fehler', topic, true);
      }).then(function () { button.disabled = false; });
    });
  }

  // ---- Audio player: the round button of the design, the browser's own
  // player stays as the fallback without JavaScript.
  var players = Array.prototype.slice.call(document.querySelectorAll('[data-player]'));
  var clock = function (s) {
    if (!isFinite(s)) return '';
    return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  };
  players.forEach(function (li) {
    var audio = li.querySelector('audio');
    var button = li.querySelector('[data-play]');
    var seek = li.querySelector('[data-seek]');
    var time = li.querySelector('[data-time]');
    var name = button.getAttribute('data-name');
    var counted = false;
    audio.removeAttribute('controls');
    button.hidden = false;
    seek.hidden = false;
    var show = function () {
      var playing = !audio.paused && !audio.ended;
      li.toggleAttribute('data-playing', playing);
      button.setAttribute('aria-label', name + (playing ? ' anhalten' : ' abspielen'));
      if (audio.duration) {
        seek.value = String((audio.currentTime / audio.duration) * 100);
        time.textContent = ' · ' + clock(audio.currentTime) + ' / ' + clock(audio.duration);
      }
    };
    button.addEventListener('click', function () {
      if (audio.paused) {
        players.forEach(function (other) { var a = other.querySelector('audio'); if (a !== audio) a.pause(); });
        audio.play();
        if (!counted) { counted = true; track('hoerbeispiel', name, true); }
      } else audio.pause();
    });
    seek.addEventListener('input', function () {
      if (audio.duration) audio.currentTime = (Number(seek.value) / 100) * audio.duration;
    });
    ['play', 'pause', 'ended', 'timeupdate', 'loadedmetadata'].forEach(function (ev) { audio.addEventListener(ev, show); });
  });

  // ---- Menu on small screens
  var toggle = document.querySelector('[data-nav-toggle]');
  var nav = document.querySelector('[data-nav]');
  if (toggle && nav) {
    var navLabel = toggle.querySelector('[data-nav-label]');
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      if (navLabel) navLabel.textContent = open ? 'Schließen' : 'Menü';
      if (open) nav.setAttribute('data-open', '');
      else nav.removeAttribute('data-open');
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  // ---- "Presse" is a part of the Über-mich page: mark it in the menu while
  // the visitor is there.
  var markSection = function () {
    document.querySelectorAll('[data-nav] a[href*="#"]').forEach(function (a) {
      var here = a.pathname === location.pathname && a.hash && a.hash === location.hash;
      if (here) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  };
  markSection();
  window.addEventListener('hashchange', markSection);

  // ---- Share a date: the phone's own share sheet, otherwise copy the link
  document.querySelectorAll('[data-share]').forEach(function (button) {
    var status = button.parentNode.querySelector('[data-share-status]');
    var url = new URL(button.getAttribute('data-url'), location.href).href;
    var data = { title: button.getAttribute('data-title'), text: button.getAttribute('data-title') + ' · ' + button.getAttribute('data-text'), url: url };
    if (!navigator.share && !navigator.clipboard) return;
    button.hidden = false;
    button.addEventListener('click', function () {
      track('termin-geteilt', data.title, true);
      if (navigator.share) { navigator.share(data).catch(function () {}); return; }
      navigator.clipboard.writeText(data.text + '\n' + url).then(function () {
        status.textContent = 'Link kopiert';
        setTimeout(function () { status.textContent = ''; }, 4000);
      });
    });
  });

  // ---- Hide dates that have passed since the last build
  var list = document.querySelector('[data-termine]');
  if (list) {
    var now = new Date();
    var today = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    var left = 0;
    list.querySelectorAll('li[data-until]').forEach(function (li) {
      if (li.getAttribute('data-until') < today) li.hidden = true;
      else left += 1;
    });
    var empty = document.querySelector('[data-termine-empty]');
    if (empty && left === 0) empty.hidden = false;
  }

  // ---- Enlarged pictures
  var links = Array.prototype.slice.call(document.querySelectorAll('a[data-zoom]'));
  if (!links.length || typeof HTMLDialogElement === 'undefined') return;

  var dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-label', 'Bild in groß');
  dialog.innerHTML =
    '<div class="lightbox-inner">' +
    '<div class="lightbox-bar"><span class="lightbox-count" aria-live="polite"></span>' +
    '<div class="lightbox-buttons">' +
    '<button type="button" data-prev aria-label="Vorheriges Bild">←</button>' +
    '<button type="button" data-next aria-label="Nächstes Bild">→</button>' +
    '<button type="button" data-close>Schließen</button>' +
    '</div></div>' +
    '<div class="lightbox-stage"><img alt=""></div>' +
    '<p class="lightbox-caption"></p>' +
    '</div>';
  document.body.appendChild(dialog);

  var img = dialog.querySelector('img');
  var caption = dialog.querySelector('.lightbox-caption');
  var count = dialog.querySelector('.lightbox-count');
  var index = 0;
  var opener = null;

  function show(i) {
    index = (i + links.length) % links.length;
    var link = links[index];
    var thumb = link.querySelector('img');
    var alt = thumb ? thumb.getAttribute('alt') : '';
    img.setAttribute('src', link.getAttribute('href'));
    img.setAttribute('alt', alt);
    caption.textContent = alt;
    count.textContent = 'Bild ' + (index + 1) + ' von ' + links.length;
  }

  links.forEach(function (link, i) {
    link.addEventListener('click', function (e) {
      // Let modified clicks (new tab, download) through.
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      opener = link;
      show(i);
      dialog.showModal();
      dialog.querySelector('[data-close]').focus();
    });
  });

  dialog.querySelector('[data-prev]').addEventListener('click', function () { show(index - 1); });
  dialog.querySelector('[data-next]').addEventListener('click', function () { show(index + 1); });
  dialog.querySelector('[data-close]').addEventListener('click', function () { dialog.close(); });
  // Close on the dark area around the picture, not on the picture: people tap
  // a flyer to zoom into it.
  dialog.querySelector('.lightbox-stage').addEventListener('click', function (e) {
    if (e.target !== img) dialog.close();
  });
  dialog.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
  // Swipe left or right on a touch screen.
  var startX = null;
  dialog.addEventListener('touchstart', function (e) { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  dialog.addEventListener('touchend', function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    startX = null;
    // Not while the visitor has zoomed in with two fingers.
    if (window.visualViewport && window.visualViewport.scale > 1.05) return;
    if (Math.abs(dx) > 60) show(index + (dx < 0 ? 1 : -1));
  });
  dialog.addEventListener('close', function () {
    img.removeAttribute('src');
    if (opener) opener.focus();
  });
})();
