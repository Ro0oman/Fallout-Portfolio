/* romandev.app — diapositivas por zonas */
(function () {
  'use strict';

  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktopSnap = window.matchMedia('(min-width: 900px) and (min-height: 620px)');
  function updateSnap() { doc.classList.toggle('snap-soft', !desktopSnap.matches); }
  updateSnap();
  if (desktopSnap.addEventListener) desktopSnap.addEventListener('change', updateSnap);

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  var lang = doc.lang === 'en' ? 'en' : 'es';
  var T = {
    es: { flash: { fit: 'Zona 01 · Entreno', souls: 'Zona 02 · Lo que juego', pro: 'Zona 03 · Trabajo' }, shot: 'Captura', of: 'de', go: 'Ir a' },
    en: { flash: { fit: 'Zone 01 · Training', souls: 'Zone 02 · What I play', pro: 'Zone 03 · Work' }, shot: 'Screenshot', of: 'of', go: 'Go to' }
  }[lang];

  /* ======================================================
     Diapositivas: activa, zona, indicadores
     ====================================================== */
  var slides = $$('.slide');
  var dotsBox = $('.dots');
  var navLinks = $$('[data-zone-link]');
  var themeMeta = $('meta[name="theme-color"]');
  var flash = $('.zone-flash');
  var flashText = flash && $('.zone-flash__text', flash);
  var themeColors = { yo: '#f3f1ec', fit: '#0d0f0a', souls: '#0a0806', pro: '#f4f5f7' };
  var activeSlide = null;
  var currentZone = null;
  var listeners = [];

  slides.forEach(function (s, i) {
    if (!s.id) s.id = 's' + (i + 1);
    if (dotsBox) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + s.id;
      a.setAttribute('aria-label', T.go + ': ' + (s.dataset.title || i + 1));
      li.appendChild(a);
      dotsBox.appendChild(li);
    }
  });
  var dotLinks = dotsBox ? $$('a', dotsBox) : [];

  function setZone(zone, animate) {
    if (zone === currentZone) return;
    var first = currentZone === null;
    currentZone = zone;
    document.body.dataset.zone = zone;
    navLinks.forEach(function (a) {
      if (a.dataset.zoneLink === zone) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    if (themeMeta) themeMeta.setAttribute('content', themeColors[zone] || '#f3f1ec');
    if (!first && animate && flash && !reduce && T.flash[zone]) {
      flash.dataset.zone = zone;
      flashText.textContent = T.flash[zone];
      flash.classList.remove('is-on');
      void flash.offsetWidth;
      flash.classList.add('is-on');
    }
  }

  function setActive(slide) {
    if (slide === activeSlide) return;
    if (activeSlide) activeSlide.classList.remove('is-active');
    activeSlide = slide;
    slide.classList.add('is-active');
    var idx = slides.indexOf(slide);
    dotLinks.forEach(function (a, k) {
      if (k === idx) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    setZone(slide.dataset.zone, true);
    listeners.forEach(function (fn) { fn(slide); });
  }

  function pickSlide() {
    var mid = window.innerHeight / 2;
    for (var i = 0; i < slides.length; i++) {
      var r = slides[i].getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) { setActive(slides[i]); return; }
    }
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { pickSlide(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', pickSlide);
  pickSlide();

  /* ======================================================
     Paso de diapositiva tipo presentación (escritorio)
     Un golpe de rueda o tecla = una diapositiva. Si la
     diapositiva es más alta que la pantalla, primero se
     recorre por dentro.
     ====================================================== */
  var animating = false, wheelAcc = 0, wheelT;
  function slideIndexAtTop() {
    var best = 0, dist = Infinity;
    slides.forEach(function (s, k) {
      var d = Math.abs(s.getBoundingClientRect().top);
      if (d < dist) { dist = d; best = k; }
    });
    return best;
  }
  function goSlide(k) {
    k = Math.max(0, Math.min(slides.length - 1, k));
    animating = true;
    window.scrollTo({ top: slides[k].offsetTop, behavior: reduce ? 'auto' : 'smooth' });
    setTimeout(function () { animating = false; }, reduce ? 50 : 850);
  }
  function canStep(dir) {
    // Deja el scroll nativo si la diapositiva actual tiene contenido por ver en esa dirección
    var s = slides[slideIndexAtTop()];
    var r = s.getBoundingClientRect(), vh = window.innerHeight;
    if (dir > 0) return r.bottom <= vh + 4;
    return r.top >= -4;
  }
  function presenting() { return desktopSnap.matches && !(lb && lb.open); }

  window.addEventListener('wheel', function (e) {
    if (!presenting() || e.ctrlKey) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (e.target.closest && e.target.closest('.slider__track') && Math.abs(e.deltaX) > 0) return;
    var dir = e.deltaY > 0 ? 1 : -1;
    if (!canStep(dir)) return;
    e.preventDefault();
    if (animating) return;
    wheelAcc += e.deltaY;
    clearTimeout(wheelT);
    wheelT = setTimeout(function () { wheelAcc = 0; }, 160);
    if (Math.abs(wheelAcc) < 30) return;
    wheelAcc = 0;
    goSlide(slideIndexAtTop() + dir);
  }, { passive: false });

  window.addEventListener('keydown', function (e) {
    if (!presenting() || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (t && t.closest && t.closest('[data-slider]') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
    var dir = 0;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) dir = 1;
    if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) dir = -1;
    if (e.key === 'Home') { e.preventDefault(); goSlide(0); return; }
    if (e.key === 'End') { e.preventDefault(); goSlide(slides.length - 1); return; }
    if (!dir || !canStep(dir)) return;
    e.preventDefault();
    if (!animating) goSlide(slideIndexAtTop() + dir);
  });

  /* ======================================================
     Trayectoria: cuánto llevo en el puesto actual
     ====================================================== */
  var DAY = 864e5;
  function daysSince(iso) { return Math.max(1, Math.floor((Date.now() - new Date(iso + 'T00:00:00')) / DAY) + 1); }
  function tenure(d) {
    var en = lang === 'en';
    if (d < 28) return d + (en ? (d === 1 ? ' day' : ' days') : (d === 1 ? ' día' : ' días'));
    var m = Math.round(d / 30.44);
    if (m < 12) return m + (en ? (m === 1 ? ' month' : ' months') : (m === 1 ? ' mes' : ' meses'));
    var y = Math.floor(m / 12), r = m % 12;
    var ys = y + (en ? (y === 1 ? ' year' : ' years') : (y === 1 ? ' año' : ' años'));
    return r ? ys + (en ? ' and ' : ' y ') + tenure(Math.round(r * 30.44)) : ys;
  }
  $$('[data-since]').forEach(function (el) { el.textContent = tenure(daysSince(el.getAttribute('data-since'))); });
  $$('[data-days-from]').forEach(function (el) {
    var d = daysSince(el.getAttribute('data-days-from'));
    if (d > 120) { el.style.display = 'none'; return; }
    var html = '';
    for (var k = 1; k <= d; k++) html += '<i class="' + (k === d ? 'today' : 'on') + '" style="--i:' + k + '"></i>';
    el.innerHTML = html;
    el.title = d + (lang === 'en' ? ' days in' : ' días dentro');
  });

  /* Recordar el idioma elegido a mano */
  $$('a.lang').forEach(function (a) {
    a.addEventListener('click', function () { try { localStorage.setItem('lang', a.getAttribute('hreflang')); } catch (e) {} });
  });

  /* ======================================================
     Inicio: palabra que rota
     ====================================================== */
  var rot = $('.rotator__word');
  if (rot && !reduce) {
    var words = JSON.parse(rot.dataset.words);
    var wi = 0;
    setInterval(function () {
      if (document.hidden) return;
      rot.classList.add('is-out');
      setTimeout(function () {
        wi = (wi + 1) % words.length;
        rot.dataset.k = words[wi][0];
        rot.textContent = words[wi][1];
        rot.classList.remove('is-out');
        rot.classList.add('is-in');
        setTimeout(function () { rot.classList.remove('is-in'); }, 400);
      }, 250);
    }, 2400);
  }

  /* ======================================================
     Contadores
     ====================================================== */
  listeners.push(function (slide) {
    $$('[data-count]', slide).forEach(function (el) {
      var end = Number(el.dataset.count), pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
      if (reduce) { el.textContent = pre + end + suf; return; }
      var t0 = null, dur = 1400;
      function step(t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / dur);
        var e = 1 - Math.pow(1 - p, 3);
        el.textContent = pre + Math.round(end * e) + suf;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  });

  /* ======================================================
     Fondos animados en canvas: ascuas y cuadrícula viva
     ====================================================== */
  var canvases = $$('canvas.fx').map(function (c) {
    return { el: c, ctx: c.getContext('2d'), kind: c.dataset.fx, w: 0, h: 0, parts: [], slide: c.closest('.slide') };
  });

  function sizeCanvas(c) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = c.el.getBoundingClientRect();
    c.w = r.width; c.h = r.height;
    c.el.width = Math.round(r.width * dpr);
    c.el.height = Math.round(r.height * dpr);
    c.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.parts = [];
    if (c.kind === 'embers') {
      var n = Math.round(c.w * c.h / 14000);
      for (var i = 0; i < n; i++) c.parts.push(newEmber(c, true));
    } else if (c.kind === 'grid') {
      for (var j = 0; j < 14; j++) c.parts.push(newPacket(c));
    }
  }

  function newEmber(c, anywhere) {
    return {
      x: Math.random() * c.w,
      y: anywhere ? Math.random() * c.h : c.h + 10,
      r: Math.random() * 1.8 + .6,
      vy: Math.random() * .6 + .25,
      sway: Math.random() * Math.PI * 2,
      life: Math.random() * .5 + .5
    };
  }

  var GRID = 40;
  function newPacket(c) {
    var horiz = Math.random() < .5;
    var cols = Math.floor(c.w / GRID), rows = Math.floor(c.h / GRID);
    return {
      horiz: horiz,
      line: (horiz ? Math.floor(Math.random() * rows) : Math.floor(Math.random() * cols)) * GRID,
      pos: Math.random() * (horiz ? c.w : c.h),
      v: (Math.random() * 1.4 + .6) * (Math.random() < .5 ? -1 : 1),
      len: Math.random() * 80 + 60
    };
  }

  function drawEmbers(c, t) {
    var ctx = c.ctx;
    ctx.clearRect(0, 0, c.w, c.h);
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < c.parts.length; i++) {
      var p = c.parts[i];
      p.y -= p.vy;
      p.sway += .02;
      p.x += Math.sin(p.sway) * .35;
      var fade = Math.min(1, p.y / (c.h * .9));
      if (p.y < -10) { c.parts[i] = newEmber(c, false); continue; }
      var a = Math.max(0, fade) * p.life * (.6 + .4 * Math.sin(t / 200 + i));
      var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
      g.addColorStop(0, 'rgba(255,170,90,' + a + ')');
      g.addColorStop(.4, 'rgba(255,110,40,' + a * .5 + ')');
      g.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawGrid(c) {
    var ctx = c.ctx;
    ctx.clearRect(0, 0, c.w, c.h);
    for (var i = 0; i < c.parts.length; i++) {
      var p = c.parts[i];
      p.pos += p.v;
      var max = p.horiz ? c.w : c.h;
      if (p.pos < -p.len || p.pos > max + p.len) { c.parts[i] = newPacket(c); continue; }
      var x1, y1, x2, y2;
      var tail = p.pos - Math.sign(p.v) * p.len;
      if (p.horiz) { x1 = tail; y1 = p.line; x2 = p.pos; y2 = p.line; }
      else { x1 = p.line; y1 = tail; x2 = p.line; y2 = p.pos; }
      var g = ctx.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, 'rgba(47,91,234,0)');
      g.addColorStop(1, 'rgba(47,91,234,.55)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.fillStyle = 'rgba(47,91,234,.8)';
      ctx.fillRect(x2 - 2, y2 - 2, 4, 4);
    }
  }

  if (canvases.length && !reduce) {
    canvases.forEach(sizeCanvas);
    var resizeT;
    window.addEventListener('resize', function () {
      clearTimeout(resizeT);
      resizeT = setTimeout(function () { canvases.forEach(sizeCanvas); }, 150);
    });
    (function loop(t) {
      if (!document.hidden) {
        var vh = window.innerHeight;
        canvases.forEach(function (c) {
          var r = c.slide.getBoundingClientRect();
          if (r.bottom < 0 || r.top > vh) return;
          if (c.kind === 'embers') drawEmbers(c, t); else drawGrid(c);
        });
      }
      requestAnimationFrame(loop);
    })(0);
  }

  /* ======================================================
     Visor de capturas (lightbox) con zoom
     ====================================================== */
  var lb = $('.lb');
  var lbImg = lb && $('.lb__img', lb);
  var lbCount = lb && $('.lb__count', lb);
  var lbThumbs = lb && $('.lb__thumbs', lb);
  var lbStage = lb && $('.lb__stage', lb);
  var lbList = [], lbIndex = 0, zoomed = false;
  var ZOOM = 2.4;
  var origin = { x: 50, y: 50 };

  function setZoom(on, ev) {
    zoomed = on;
    lbImg.classList.toggle('is-zoomed', on);
    if (on && ev) moveOrigin(ev);
    lbImg.style.transform = on ? 'scale(' + ZOOM + ')' : '';
    if (!on) { origin = { x: 50, y: 50 }; lbImg.style.transformOrigin = ''; }
  }
  function moveOrigin(ev) {
    var r = lbImg.getBoundingClientRect();
    // r está escalado si ya hay zoom: se normaliza con el tamaño sin escalar
    var w = lbImg.offsetWidth, h = lbImg.offsetHeight;
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var x = (ev.clientX - (cx - w / 2)) / w * 100;
    var y = (ev.clientY - (cy - h / 2)) / h * 100;
    origin.x = Math.max(0, Math.min(100, x));
    origin.y = Math.max(0, Math.min(100, y));
    lbImg.style.transformOrigin = origin.x + '% ' + origin.y + '%';
  }

  function lbShow(i) {
    lbIndex = (i + lbList.length) % lbList.length;
    setZoom(false);
    var src = lbList[lbIndex];
    lbImg.src = src.src;
    lbImg.alt = src.alt;
    lbCount.textContent = T.shot + ' ' + (lbIndex + 1) + ' ' + T.of + ' ' + lbList.length;
    $$('button', lbThumbs).forEach(function (b, k) { b.classList.toggle('is-active', k === lbIndex); });
  }

  function lbOpen(list, i) {
    if (!lb) return;
    lbList = list;
    lbThumbs.innerHTML = '';
    list.forEach(function (item, k) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', T.shot + ' ' + (k + 1));
      var im = document.createElement('img');
      im.src = item.src; im.alt = '';
      b.appendChild(im);
      b.addEventListener('click', function () { lbShow(k); });
      lbThumbs.appendChild(b);
    });
    lbShow(i);
    doc.style.overflow = 'hidden';
    if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
  }

  if (lb) {
    lb.addEventListener('close', function () { doc.style.overflow = ''; setZoom(false); });
    $('.lb__close', lb).addEventListener('click', function () { lb.close(); });
    $('.lb__nav--prev', lb).addEventListener('click', function () { lbShow(lbIndex - 1); });
    $('.lb__nav--next', lb).addEventListener('click', function () { lbShow(lbIndex + 1); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); lbShow(lbIndex + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); lbShow(lbIndex - 1); }
    });

    // Gestos: toque = zoom, deslizar = cambiar, arrastrar con zoom = mover
    var down = null;
    lbStage.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.lb__nav')) return;
      down = { x: e.clientX, y: e.clientY, ox: origin.x, oy: origin.y, moved: false, onImg: e.target === lbImg };
    });
    lbStage.addEventListener('pointermove', function (e) {
      if (zoomed && e.pointerType === 'mouse' && !down) { moveOrigin(e); return; }
      if (!down) return;
      var dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) down.moved = true;
      if (zoomed) {
        var w = lbImg.offsetWidth, h = lbImg.offsetHeight;
        origin.x = Math.max(0, Math.min(100, down.ox - dx / w * 100 / (ZOOM - 1)));
        origin.y = Math.max(0, Math.min(100, down.oy - dy / h * 100 / (ZOOM - 1)));
        lbImg.style.transformOrigin = origin.x + '% ' + origin.y + '%';
      }
    });
    lbStage.addEventListener('pointerup', function (e) {
      if (!down) return;
      var d = down; down = null;
      var dx = e.clientX - d.x;
      if (!d.moved) {
        if (d.onImg) setZoom(!zoomed, e);
        else if (!zoomed) lb.close();
        return;
      }
      if (!zoomed && Math.abs(dx) > 50) lbShow(lbIndex + (dx < 0 ? 1 : -1));
    });
    lbStage.addEventListener('pointercancel', function () { down = null; });
  }

  /* ======================================================
     Sliders: autoplay, arrastre, clic y visor
     ====================================================== */
  var AUTOPLAY = 4200;
  $$('[data-slider]').forEach(function (slider) {
    var track = $('.slider__track', slider);
    var items = $$('.slider__slide', track);
    var dotsWrap = $('.slider__dots', slider);
    var bar = $('.slider__progress span', slider);
    var host = slider.closest('.slide');
    var list = items.map(function (b) { var im = $('img', b); return { src: im.currentSrc || im.src, alt: im.alt }; });
    var index = 0;
    var dots = items.map(function (_, k) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', T.shot + ' ' + (k + 1));
      b.addEventListener('click', function () { go(k); userTouched(); });
      dotsWrap.appendChild(b);
      return b;
    });

    function mark(i) {
      index = i;
      items.forEach(function (s, k) { s.classList.toggle('is-active', k === i); });
      dots.forEach(function (d, k) {
        d.classList.toggle('is-active', k === i);
        if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
    }
    function go(i) {
      i = (i + items.length) % items.length;
      track.scrollTo({ left: items[i].offsetLeft - track.offsetLeft - 2, behavior: reduce ? 'auto' : 'smooth' });
      mark(i);
    }

    // Autoplay con barra de progreso
    var elapsed = 0, last = 0, hover = false, holdUntil = 0;
    function userTouched() { elapsed = 0; holdUntil = performance.now() + 6000; }
    function running(now) {
      return !reduce && host && host.classList.contains('is-active') && !hover &&
        !(lb && lb.open) && !document.hidden && now > holdUntil;
    }
    (function tick(now) {
      var dt = last ? now - last : 0;
      last = now;
      if (running(now)) {
        elapsed += dt;
        if (elapsed >= AUTOPLAY) { elapsed = 0; go(index + 1); }
      }
      if (bar) bar.style.transform = 'scaleX(' + (elapsed / AUTOPLAY).toFixed(3) + ')';
      requestAnimationFrame(tick);
    })(0);
    slider.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
    slider.addEventListener('pointerleave', function () { hover = false; });
    slider.addEventListener('focusin', function () { hover = true; });
    slider.addEventListener('focusout', function () { hover = false; });

    $$('.slider__btn', slider).forEach(function (b) {
      b.addEventListener('click', function () { go(index + Number(b.dataset.dir)); userTouched(); });
    });
    slider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); userTouched(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); userTouched(); }
    });

    // Arrastrar con el ratón (en táctil se desliza de forma nativa)
    var drag = null, suppressClick = false;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: track.scrollLeft, moved: false };
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; track.classList.add('is-dragging'); }
      if (drag.moved) track.scrollLeft = drag.left - dx;
    });
    window.addEventListener('pointerup', function () {
      if (!drag) return;
      var moved = drag.moved;
      drag = null;
      if (moved) {
        suppressClick = true;
        track.classList.remove('is-dragging');
        userTouched();
        settle();
        setTimeout(function () { suppressClick = false; }, 50);
      }
    });

    // Clic: en la activa abre el visor; en otra, la trae al frente
    items.forEach(function (b, k) {
      b.addEventListener('click', function () {
        if (suppressClick) return;
        userTouched();
        if (k === index) lbOpen(list, k);
        else go(k);
      });
    });

    // Al deslizar (dedo, trackpad o arrastre) la más cercana pasa a ser la activa
    function nearest() {
      var x = track.scrollLeft, best = 0, dist = Infinity;
      if (x >= track.scrollWidth - track.clientWidth - 4 && x > 0) {
        // Al final del carril: si la activa ya está visible, se respeta
        var vis = items[index].offsetLeft - track.offsetLeft - x;
        return vis >= -4 && vis < track.clientWidth - 40 ? index : items.length - 1;
      }
      items.forEach(function (s, k) {
        var d = Math.abs(s.offsetLeft - track.offsetLeft - x);
        if (d < dist) { dist = d; best = k; }
      });
      return best;
    }
    function settle() { go(nearest()); }
    var st;
    track.addEventListener('scroll', function () {
      clearTimeout(st);
      st = setTimeout(function () {
        var n = nearest();
        if (n !== index) { mark(n); elapsed = 0; }
      }, 90);
    }, { passive: true });
    track.addEventListener('touchstart', userTouched, { passive: true });

    mark(0);
  });
})();
