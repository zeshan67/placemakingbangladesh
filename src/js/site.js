// Placemaking Bangladesh — behaviour. Every page reads fine with this file missing.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const headH = () => $('.site-head').offsetHeight;

  // ── Menu ──
  const btn = $('.menu-btn'), nav = $('#nav');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open);
  };
  btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); btn.focus(); } });
  matchMedia('(min-width: 901px)').addEventListener('change', () => setMenu(false));

  // ── Header: always on screen. A rule under it once the page has moved, and a thin
  //    line that fills as the page is read. ──
  const head = $('.site-head'), bar = $('.read-bar');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    head.classList.toggle('scrolled', scrollY > 8);
    const room = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (room > 0 ? clamp(scrollY / room) : 0).toFixed(4) + ')';
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // ── Videos: the player loads only when a story is pressed, and one plays at a time ──
  let playing = null;   // { frame, button }
  document.addEventListener('click', e => {
    const b = e.target.closest('.play'); if (!b || b.dataset.dragged) return;
    if (playing) { playing.frame.replaceWith(playing.button); playing = null; }
    const f = document.createElement('iframe');
    f.className = 'video-frame';
    f.src = 'https://www.youtube-nocookie.com/embed/' + b.dataset.video + '?autoplay=1&rel=0&playsinline=1';
    f.title = b.getAttribute('aria-label').replace(/^Play: /, '');
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    b.replaceWith(f); f.focus();
    playing = { frame: f, button: b };
  });

  // ── Stories rail: arrows, a position line, and drag with a mouse ──
  const rail = $('[data-rail]');
  if (rail) {
    const prev = $('[data-rail-prev]'), next = $('[data-rail-next]'), line = $('[data-rail-bar]');
    const step = () => ($('.story', rail)?.offsetWidth || 400) + 24;
    const go = d => rail.scrollBy({ left: d * step(), behavior: calm ? 'auto' : 'smooth' });
    prev.onclick = () => go(-1); next.onclick = () => go(1);
    const sync = () => {
      const room = rail.scrollWidth - rail.clientWidth;
      prev.disabled = rail.scrollLeft < 8;
      next.disabled = rail.scrollLeft > room - 8;
      if (line) {
        const seen = clamp(rail.clientWidth / rail.scrollWidth);
        line.style.width = (seen * 100).toFixed(2) + '%';
        line.style.left = (room > 0 ? (rail.scrollLeft / room) * (1 - seen) * 100 : 0).toFixed(2) + '%';
      }
    };
    rail.addEventListener('scroll', sync, { passive: true }); addEventListener('resize', sync); sync();

    if (mouse) {
      let startX = 0, startLeft = 0, down = false, moved = false;
      rail.addEventListener('pointerdown', e => {
        if (e.button !== 0 || e.target.closest('iframe')) return;
        down = true; moved = false; startX = e.clientX; startLeft = rail.scrollLeft;
      });
      addEventListener('pointermove', e => {
        if (!down) return;
        const dx = e.clientX - startX;
        if (!moved && Math.abs(dx) > 6) { moved = true; rail.classList.add('dragging'); }
        if (moved) rail.scrollLeft = startLeft - dx;
      });
      addEventListener('pointerup', () => {
        if (!down) return; down = false;
        if (!moved) return;
        rail.classList.remove('dragging');
        // A drag must not start the video it began on.
        $$('.play', rail).forEach(p => { p.dataset.dragged = '1'; setTimeout(() => delete p.dataset.dragged, 60); });
        const s = step(); rail.scrollTo({ left: Math.round(rail.scrollLeft / s) * s, behavior: calm ? 'auto' : 'smooth' });
      });
      rail.addEventListener('dragstart', e => e.preventDefault());
    }
  }

  // ── "A place can be": the band holds still while the page scrolls through the places.
  //    The visitor's own scrolling changes the word and pushes the wheel. Plain script,
  //    so it works even if the animation library fails to load. ──
  const place = $('[data-place]');
  if (place && !calm) {
    const word = $('#place-word'), gloss = $('#place-gloss'), wheel = $('#wheel');
    const places = JSON.parse($('#places').textContent), ticks = $$('[data-place-i]', place);
    const n = places.length;
    let cur = 0;
    const show = i => {
      if (i === cur) return;
      const dir = i > cur ? 1 : -1; cur = i;
      word.textContent = places[i][0]; gloss.textContent = places[i][1];
      ticks.forEach((t, k) => k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'));
      word.getAnimations().forEach(a => a.cancel());
      word.animate([{ transform: 'translateY(' + dir * 105 + '%)' }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
      gloss.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
    };
    const travel = () => place.offsetHeight - $('.place-stick', place).offsetHeight;
    const progress = () => clamp((headH() - place.getBoundingClientRect().top) / Math.max(1, travel()));
    addEventListener('scroll', () => show(Math.min(n - 1, Math.floor(progress() * n))), { passive: true });
    ticks.forEach((t, i) => t.addEventListener('click', () => {
      const top = place.getBoundingClientRect().top + scrollY - headH() + ((i + .5) / n) * travel();
      scrollTo({ top, behavior: 'smooth' });
    }));

    // The wheel: scrolling pushes it, and when the page stops it coasts down to a slow
    // idle turn instead of stopping dead, like a wheel with slack in its bearings.
    const IDLE = 2.2;      // degrees per second when nothing is moving
    const PUSH = 0.16;     // degrees per pixel scrolled
    const DRAG = 0.045;    // how quickly it gives up speed (smaller = longer coast)
    let angle = 0, speed = 0, lastY = scrollY, lastT = 0, onScreen = false;
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; lastY = scrollY; lastT = 0; if (onScreen) requestAnimationFrame(spin); }).observe(place);
    const spin = t => {
      if (!onScreen) return;
      const delta = lastT ? Math.min(64, t - lastT) : 16.67; lastT = t;
      const frames = delta / 16.67;
      const pushed = (scrollY - lastY) * PUSH; lastY = scrollY;
      speed += (pushed - speed) * Math.min(1, DRAG * frames);
      angle += speed * frames + IDLE * delta / 1000;
      wheel.style.transform = 'rotate(' + angle.toFixed(2) + 'deg)';
      requestAnimationFrame(spin);
    };
  }

  // ── Home hero: the photograph leans a little away from the pointer ──
  const hero = $('[data-hero]');
  if (hero && mouse && !calm) {
    const photo = $('.hero-photo', hero);
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const lean = () => {
      x += (tx - x) * .08; y += (ty - y) * .08;
      photo.style.translate = x.toFixed(2) + 'px ' + y.toFixed(2) + 'px';
      raf = Math.abs(tx - x) + Math.abs(ty - y) > .05 ? requestAnimationFrame(lean) : 0;
    };
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * -22; ty = ((e.clientY - r.top) / r.height - .5) * -14;
      if (!raf) raf = requestAnimationFrame(lean);
    });
    hero.addEventListener('pointerleave', () => { tx = ty = 0; if (!raf) raf = requestAnimationFrame(lean); });
  }

  if (!window.gsap || calm) return;
  gsap.registerPlugin(ScrollTrigger);

  // ── Home: the photograph drifts as the hero leaves, the headline leaves a little
  //    faster than the picture, and the poster settles into place ──
  if (hero) {
    gsap.to('.hero-photo img', { yPercent: 10, scale: 1.06, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero h1', { y: -46, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.from('.intro-poster', { y: 70, ease: 'none',
      scrollTrigger: { trigger: '.intro', start: 'top bottom', end: 'top 45%', scrub: .5 } });
  }

  // ── Photographs move a little slower than the page ──
  $$('[data-parallax]').forEach(img => {
    gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none',
      scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // ── Patterned bands (page heads, closing bands): the pattern slides behind the words ──
  $$('.page-head, .cta').forEach(band => {
    gsap.fromTo(band, { backgroundPosition: '50% 35%' }, { backgroundPosition: '50% 65%', ease: 'none',
      scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // ── Lines that fill in word by word as they are read ──
  $$('[data-fill]').forEach(line => {
    const wrap = node => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(t => {
          if (!t.trim()) { frag.append(t); return; }
          const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.append(s);
        });
        node.replaceWith(frag);
      } else [...node.childNodes].forEach(wrap);
    };
    wrap(line);
    gsap.fromTo($$('.w', line), { opacity: .22 }, { opacity: 1, stagger: .12, ease: 'none',
      scrollTrigger: { trigger: line, start: 'top 82%', end: 'bottom 48%', scrub: .4 } });
  });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
