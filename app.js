/* «Хороший доктор» — интерактив лендинга.
   Меню, аккордеон визита, индекс питомцев с превью, FAQ и появление секций.
   Без библиотек; без JS весь контент и ссылки остаются на месте. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  /* ─── мобильное меню ─── */
  function initMenu() {
    var button = $('#menu-btn');
    var nav = $('#main-nav');
    if (!button || !nav) return;
    function setOpen(open) {
      nav.classList.toggle('is-open', open);
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      button.textContent = open ? 'Закрыть' : 'Меню';
      document.body.classList.toggle('nav-open', open);
    }
    button.addEventListener('click', function () {
      setOpen(!nav.classList.contains('is-open'));
    });
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        button.focus();
      }
    });
    document.addEventListener('click', function (event) {
      if (!nav.classList.contains('is-open')) return;
      if (nav.contains(event.target) || button.contains(event.target)) return;
      setOpen(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1080) setOpen(false);
    });
  }

  /* ─── аккордеон «Как проходит визит» ─── */
  function initSteps() {
    var steps = $$('.step');
    if (!steps.length) return;
    steps.forEach(function (step) {
      var tab = $('.step__tab', step);
      if (!tab) return;
      tab.addEventListener('click', function () {
        var wasOpen = step.classList.contains('is-open');
        steps.forEach(function (item) {
          item.classList.toggle('is-open', item === step && !wasOpen);
          var b = $('.step__tab', item);
          if (b) b.setAttribute('aria-expanded', item.classList.contains('is-open') ? 'true' : 'false');
        });
      });
    });
  }

  /* ─── «Кого принимаем»: индекс с превью ─── */
  function initPets() {
    var dataNode = $('#pet-data');
    if (!dataNode) return;
    var pets = [];
    try { pets = JSON.parse(dataNode.textContent || '[]'); } catch (error) { pets = []; }
    if (!pets.length) return;

    var rows = $$('.pet-row[data-pet]');
    var image = $('#pet-image');
    var typeBox = $('#pet-type');
    var media = $('#pet-media');
    var title = $('#pet-title');
    var text = $('#pet-text');
    var link = $('#pet-link');

    function mediaHtml(pet) {
      if (pet.kind === 'type') {
        return '<div class="pet-inline__media"><div class="pet-inline__type">' + escapeHtml(pet.type || pet.title) + '</div></div>';
      }
      return '<div class="pet-inline__media"><img src="' + escapeHtml(pet.image) + '" alt="' + escapeHtml(pet.alt || pet.title) + '" width="627" height="572" loading="lazy" decoding="async"></div>';
    }

    function fillInline(pet) {
      var holder = $('.pet-inline[data-inline="' + pet.id + '"]');
      if (!holder) return;
      holder.innerHTML = mediaHtml(pet) +
        '<div class="pet-inline__body"><h3>' + escapeHtml(pet.title) + '</h3>' +
        '<p>' + escapeHtml(pet.text) + '</p>' +
        '<a class="text-link" href="' + escapeHtml(pet.link) + '" data-book-cat="' + escapeHtml(pet.cat || '') + '">' + escapeHtml(pet.linkLabel) + '</a></div>';
    }
    pets.forEach(fillInline);

    function select(id, focusRow) {
      var pet = pets.filter(function (item) { return item.id === id; })[0] || pets[0];
      rows.forEach(function (row) {
        var active = row.getAttribute('data-pet') === pet.id;
        row.classList.toggle('is-active', active);
        row.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (image && typeBox && title && text && link && media) {
        var isType = pet.kind === 'type';
        media.classList.toggle('is-type', isType);
        if (isType) {
          image.hidden = true;
          typeBox.hidden = false;
          typeBox.textContent = pet.type || pet.title;
        } else {
          image.hidden = false;
          typeBox.hidden = true;
          image.src = pet.image;
          image.alt = pet.alt || pet.title;
        }
        title.textContent = pet.title;
        text.textContent = pet.text;
        link.textContent = pet.linkLabel;
        link.href = pet.link;
        link.setAttribute('data-book-cat', pet.cat || '');
      }
      $$('.pet-inline').forEach(function (inline) {
        inline.classList.toggle('is-active', inline.getAttribute('data-inline') === pet.id);
      });
    }

    rows.forEach(function (row) {
      row.addEventListener('click', function () { select(row.getAttribute('data-pet')); });
    });
    select(pets[0].id);
  }

  /* ─── FAQ: один открытый вопрос, включая браузеры без name у details ─── */
  function initFaq() {
    var items = $$('.faq-item');
    items.forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (!item.open) return;
        items.forEach(function (other) {
          if (other !== item && other.open) other.open = false;
        });
      });
    });
  }

  /* ─── появление секций при скролле ─── */
  function initReveal() {
    var nodes = $$('[data-reveal]');
    if (!nodes.length) return;
    if (!('IntersectionObserver' in window) || reduceMotion.matches) {
      nodes.forEach(function (node) { node.classList.add('is-in'); });
      return;
    }
    document.documentElement.classList.add('reveal-ready');
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
    nodes.forEach(function (node) { observer.observe(node); });
    /* Страховка: если наблюдатель не сработал, контент всё равно появится. */
    window.setTimeout(function () {
      nodes.forEach(function (node) {
        if (!node.classList.contains('is-in')) {
          var rect = node.getBoundingClientRect();
          if (rect.top < window.innerHeight && rect.bottom > 0) node.classList.add('is-in');
        }
      });
    }, 900);
  }

  /* ─── встроенная запись: секция #booking с iframe на том же домене ───
     iframe сообщает высоту и шаг. Страница подстраивает высоту, плавно
     возвращает к мастеру при смене шага и умеет открыть «Мои записи». */
  function initBookingEmbed() {
    var frame = document.getElementById('booking-frame');
    var panel = document.getElementById('booking-panel');
    var section = document.getElementById('booking');
    if (!frame || !panel || !section) return;

    var origin = window.location.origin;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var queue = [];
    var loaded = false;
    var seen = false;
    var view = null;
    var step = null;
    var revealTimer = 0;
    var pendingReveal = false;

    function send(message) {
      if (!loaded) { queue.push(message); return; }
      frame.contentWindow.postMessage(message, origin);
    }
    function flush() {
      while (loaded && queue.length) frame.contentWindow.postMessage(queue.shift(), origin);
    }
    function revealPanel(focusFrame) {
      window.clearTimeout(revealTimer);
      revealTimer = 0;
      pendingReveal = false;
      var top = panel.getBoundingClientRect().top + window.pageYOffset - 88;
      window.scrollTo({ top: Math.max(0, top), behavior: reduce.matches ? 'auto' : 'smooth' });
      if (focusFrame) {
        window.setTimeout(function () {
          try { frame.focus({ preventScroll: true }); } catch (error) { try { frame.focus(); } catch (other) { /* без фокуса */ } }
        }, 450);
      }
    }
    function scheduleReveal(delay) {
      pendingReveal = true;
      window.clearTimeout(revealTimer);
      revealTimer = window.setTimeout(revealPanel, delay);
    }
    function frameReady() {
      send({ type: 'hd:sync' });
    }

    frame.addEventListener('load', function () {
      loaded = true;
      flush();
      frameReady();
    });
    if (frame.contentDocument && frame.contentDocument.readyState === 'complete') {
      loaded = true;
      frameReady();
    }

    window.addEventListener('message', function (event) {
      if (event.source !== frame.contentWindow || event.origin !== origin) return;
      var data = event.data || {};
      if (data.source !== 'horoshiy-doctor-embed') return;

      if (data.type === 'embed:height') {
        var height = Math.ceil(Number(data.height));
        if (!isFinite(height) || height <= 0) return;
        frame.style.height = Math.max(200, Math.min(7000, height)) + 'px';
        if (pendingReveal) scheduleReveal(90);
        return;
      }

      if (data.type === 'embed:state') {
        var wasSeen = seen;
        var previousView = view;
        var previousStep = step;
        seen = true;
        loaded = true;
        view = data.view;
        step = typeof data.step === 'number' ? data.step : null;
        flush();
        if (wasSeen && (previousView !== view || previousStep !== step)) scheduleReveal(300);
        return;
      }

      if (data.type === 'embed:top') {
        section.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
      }
    });

    document.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var link = event.target.closest ? event.target.closest('a') : null;
      if (!link) return;

      if (link.hasAttribute('data-book-tab')) {
        event.preventDefault();
        send({ type: 'hd:mine' });
        revealPanel(true);
        return;
      }

      if (link.hasAttribute('data-book-cat') || link.hash === '#booking') {
        event.preventDefault();
        if (link.hasAttribute('data-book-cat')) {
          send({ type: 'hd:open', cat: link.getAttribute('data-book-cat') || 'all' });
        } else if (view !== 'book' || step === null || step >= 5) {
          send({ type: 'hd:open', cat: 'all' });
        }
        revealPanel(true);
      }
    });
  }

  function boot() {
    initMenu();
    initSteps();
    initPets();
    initFaq();
    initReveal();
    initBookingEmbed();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
