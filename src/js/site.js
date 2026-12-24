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

  // ── Projects in the menu: the arrow opens the list for keyboard and touch ──
  $$('.nav-group').forEach(g => {
    const more = $('.nav-more', g);
    const set = open => { g.classList.toggle('open', open); more.setAttribute('aria-expanded', open); };
    more.addEventListener('click', e => { e.stopPropagation(); set(!g.classList.contains('open')); });
    document.addEventListener('click', e => { if (!g.contains(e.target)) set(false); });
    g.addEventListener('keydown', e => { if (e.key === 'Escape') { set(false); more.focus(); } });
  });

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
    const step = () => (rail.firstElementChild?.offsetWidth || 400) + 24;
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

  // ── "A place can be": the places change by themselves while the band is on screen.
  //    The dots pick one. Nothing here holds or lengthens the page. ──
  const place = $('[data-place]');
  if (place && !calm) {
    const word = $('#place-word'), gloss = $('#place-gloss'), wheel = $('#wheel');
    const places = JSON.parse($('#places').textContent), ticks = $$('[data-place-i]', place);
    const n = places.length;
    let cur = 0, timer = 0, visible = false;
    const show = i => {
      if (i === cur) return;
      cur = i;
      word.textContent = places[i][0]; gloss.textContent = places[i][1];
      ticks.forEach((t, k) => k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'));
      word.getAnimations().forEach(a => a.cancel());
      word.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)' });
      gloss.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
    };
    const wait = ms => { clearTimeout(timer); if (visible) timer = setTimeout(() => { show((cur + 1) % n); wait(2600); }, ms); };
    ticks.forEach((t, i) => t.addEventListener('click', () => { show(i); wait(7000); }));   // a chosen place stays a while

    // The wheel: scrolling pushes it, and when the page stops it coasts down to a slow
    // idle turn instead of stopping dead, like a wheel with slack in its bearings.
    const IDLE = 2.2;      // degrees per second when nothing is moving
    const PUSH = 0.16;     // degrees per pixel scrolled
    const DRAG = 0.045;    // how quickly it gives up speed (smaller = longer coast)
    let angle = 0, speed = 0, lastY = scrollY, lastT = 0, onScreen = false;
    new IntersectionObserver(([e]) => { onScreen = visible = e.isIntersecting; lastY = scrollY; lastT = 0; if (onScreen) { requestAnimationFrame(spin); wait(1800); } else clearTimeout(timer); }).observe(place);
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
    // A click or tap gives the wheel a shove.
    wheel.addEventListener('pointerdown', () => { speed += 16; });
  }

  // ── Things arrive as they come into view: headings wipe up, pictures open, text and
  //    cards rise one after another ──
  if (!calm) {
    const scope = 'main > section:not(.hero):not(.page-head):not(.place)';
    const kinds = [
      ['rv-wipe', 'h2'],
      ['rv-clip', '.who-photo, .manifesto-photo, .golpo-poster, .post .thumb, .person .face, .involve-aside img, .feature-story .play'],
      ['rv', '.lede, .wrap > p, .project-card, .work, .route li, .lenses > div, .experts li, .room .shot, .voices-lead li, .voices-rest li, .p-highlight-text > *, .p-why-text > p, .who-copy > *, .intro-copy > p, .intro-copy > a, .manifesto-body > p, .golpo-copy > p, .btns, .rail .story, .story-grid .story, .post-copy, .posts .post h3, .posts .post p, .person h3, .person p, .person .links, .partner, .roll li, .involve-form > p, .form-frame, .involve-aside > h3, .involve-aside > p'],
    ];
    const seen = new Set(); let pending = [];
    kinds.forEach(([cls, sel]) => $$(scope).forEach(sec => $$(sel, sec).forEach(el => {
      if (seen.has(el) || el.closest('[data-fill], .does-copy, .tea') || el.matches('[data-fill], .sr')) return;
      seen.add(el);
      const order = [...el.parentElement.children].filter(c => seen.has(c)).length - 1;
      el.style.setProperty('--d', Math.min(order, 5) * 70 + 'ms');
      el.classList.add(cls); pending.push(el);
    })));
    // Anything at or above the lower edge of the screen has arrived, however the
    // visitor got there (scrolling, a jump, the back button).
    let queued = false;
    const sweep = () => {
      queued = false;
      const line = innerHeight * .92;
      pending = pending.filter(el => {
        if (el.getBoundingClientRect().top > line) return true;
        el.classList.add('in');
        // Hand the element back to its own hover transitions once it has arrived.
        setTimeout(() => el.classList.remove('rv', 'rv-wipe', 'rv-clip', 'in'), 1700);
        return false;
      });
    };
    const ask = () => { if (!queued && pending.length) { queued = true; requestAnimationFrame(sweep); } };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('load', ask); ask();
    if (rail) rail.addEventListener('scroll', ask, { passive: true });
  }

  // ── With a mouse: a small label follows the pointer over things that open, and the
  //    main buttons lean toward it ──
  if (mouse && !calm) {
    const tag = document.createElement('div'); tag.className = 'tag'; tag.setAttribute('aria-hidden', 'true'); document.body.append(tag);
    const label = el => el.closest('.play') ? 'Play' : el.closest('.post .thumb, .post h2 a, .post h3 a') ? 'Read' : el.closest('#wheel') ? 'Spin' : el.closest('.project-card') ? 'Open' : el.closest('a.partner') ? 'Visit' : '';
    let mx = 0, my = 0, x = 0, y = 0, raf = 0, on = false;
    const follow = () => {
      x += (mx - x) * .22; y += (my - y) * .22;
      tag.style.transform = 'translate(' + (x + 16).toFixed(1) + 'px,' + (y + 18).toFixed(1) + 'px)';
      raf = on ? requestAnimationFrame(follow) : 0;
    };
    addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      const text = e.target.closest ? label(e.target) : '';
      if (text) { if (!on) { x = mx; y = my; } tag.textContent = text; }
      on = !!text; tag.classList.toggle('on', on);
      if (on && !raf) raf = requestAnimationFrame(follow);
    }, { passive: true });
    addEventListener('scroll', () => { on = false; tag.classList.remove('on'); }, { passive: true });

    $$('.hero .btn, .cta .btn, .page-head .btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.translate = ((e.clientX - r.left - r.width / 2) * .18).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * .28).toFixed(1) + 'px';
      });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });
  }

  // ── Project numbers count up once, when they come into view ──
  const counts = $$('[data-count]');
  if (counts.length && !calm && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      const el = e.target, m = el.textContent.match(/^(\d+)(.*)$/); if (!m) return;
      const end = +m[1], tail = m[2], t0 = performance.now(), dur = 1300;
      const tick = t => {
        const k = clamp((t - t0) / dur), eased = 1 - Math.pow(1 - k, 4);
        el.textContent = Math.round(end * eased) + tail;
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: .6 });
    counts.forEach(c => io.observe(c));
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
    // The three lines of the headline slide apart as the hero leaves.
    $$('.hero h1 .line').forEach((line, i) => gsap.to(line, { x: [-70, 110, -30][i] || 0, y: -40, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } }));
    gsap.from('.intro-poster', { y: 70, ease: 'none',
      scrollTrigger: { trigger: '.intro', start: 'top bottom', end: 'top 45%', scrub: .5 } });
  }

  // ── What we do: the illustration slowly moves in and travels down as the section
  //    passes, so the reader sees more of its detail. It adds no scrolling. ──
  const art = $('[data-story-art]');
  if (art) gsap.fromTo(art, { scale: 1.06, yPercent: 7 }, { scale: 1.5, yPercent: -12, ease: 'none',
    scrollTrigger: { trigger: art.closest('figure'), start: 'top bottom', end: 'bottom top', scrub: .6 } });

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
