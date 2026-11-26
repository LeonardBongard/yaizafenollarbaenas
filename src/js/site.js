// Small enhancements. The site works without this file: the menu shows all
// links, pictures open as plain image links, and the list of dates is
// filtered whenever the site is rebuilt.
(function () {
  'use strict';

  // ---- Menu on small screens
  var toggle = document.querySelector('[data-nav-toggle]');
  var nav = document.querySelector('[data-nav]');
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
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
  dialog.querySelector('.lightbox-stage').addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
  dialog.addEventListener('close', function () {
    img.removeAttribute('src');
    if (opener) opener.focus();
  });
})();
