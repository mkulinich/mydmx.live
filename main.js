// MyDMX Live: scroll animations (GSAP + ScrollTrigger), video autoplay in view,
// and small touches (spotlight, card glow, counters). Everything stays visible
// and still when GSAP is missing or the visitor prefers reduced motion.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Nav: glass once the page scrolls.
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Videos play only while on screen (saves battery and bandwidth).
  const vids = $$('video[data-autoplay]');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const v = e.target;
      if (e.isIntersecting && !reduce) v.play().catch(() => {});
      else v.pause();
    }
  }, { threshold: 0.25 });
  vids.forEach((v) => io.observe(v));
  if (reduce) $('.hero-video')?.pause();

  // Spotlight that follows the pointer over the hero.
  const hero = $('.hero'), spot = $('#spot');
  hero?.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    spot.style.setProperty('--x', `${e.clientX - r.left}px`);
    spot.style.setProperty('--y', `${e.clientY - r.top}px`);
  });

  // Feature cards: glow under the pointer.
  $$('.card').forEach((c) => c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${e.clientX - r.left}px`);
    c.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  const counters = $$('[data-count]');
  const showCount = (el, v) => {
    el.textContent = `${el.dataset.prefix || ''}${Math.round(v).toLocaleString('en-US')}${el.dataset.suffix || ''}`;
  };

  if (!window.gsap || !window.ScrollTrigger || reduce) {
    counters.forEach((el) => showCount(el, Number(el.dataset.count)));
    $$('.tl-row i').forEach((i) => { i.style.width = getComputedStyle(i).getPropertyValue('--w'); });
    return;
  }

  document.documentElement.classList.add('js');
  gsap.registerPlugin(ScrollTrigger);
  const ease = 'power3.out';

  // ---------- hero ----------
  gsap.timeline({ defaults: { ease } })
    .to('.hero-title .word', { y: 0, duration: 1.1, stagger: 0.09 }, 0.15)
    .to('.hero .reveal-up', { opacity: 1, y: 0, duration: 0.9, stagger: 0.1 }, 0.55);
  gsap.to('.hero-video', {
    scale: 1.18, yPercent: 8, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.to('.hero-copy', {
    y: -120, opacity: 0, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: '25% top', end: 'bottom top', scrub: true },
  });

  const mm = gsap.matchMedia();

  // ---------- the app, pinned (desktop) ----------
  const steps = $$('#steps li');
  const setStep = (p) => {
    const i = Math.min(steps.length - 1, Math.floor(p * steps.length * 0.999));
    steps.forEach((li, k) => li.classList.toggle('active', k === i));
  };
  mm.add('(min-width: 981px)', () => {
    gsap.set('#device', { rotateX: 26, scale: 0.86, y: 40 });
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '.showcase', start: 'top top', end: '+=1800', pin: '.showcase-pin', scrub: 0.6,
        onUpdate: (st) => setStep(st.progress),
      },
    });
    tl.to('#device', { rotateX: 0, scale: 1, y: 0, ease: 'none', duration: 0.35 })
      .to('.device-glow', { opacity: 1, scale: 1.08, ease: 'none', duration: 0.35 }, 0)
      .to({}, { duration: 0.65 });
    return () => gsap.set('#device', { clearProps: 'all' });
  });
  mm.add('(max-width: 980px)', () => {
    ScrollTrigger.create({ trigger: '#steps', start: 'top 75%', end: 'bottom 30%', onUpdate: (st) => setStep(st.progress) });
    gsap.from('#device', { y: 60, opacity: 0, duration: 1, ease, scrollTrigger: { trigger: '#device', start: 'top 85%' } });
  });

  // ---------- the chain ----------
  gsap.to('.chain-line path', {
    strokeDashoffset: 0, ease: 'none',
    scrollTrigger: { trigger: '#chain', start: 'top 80%', end: 'bottom 45%', scrub: true },
  });
  gsap.to('#chain .node', {
    opacity: 1, y: 0, duration: 0.8, stagger: 0.14, ease,
    scrollTrigger: { trigger: '#chain', start: 'top 78%' },
  });

  // ---------- split sections ----------
  $$('.split').forEach((sec) => {
    gsap.to($$('.split-copy > *', sec), {
      opacity: 1, y: 0, duration: 0.9, stagger: 0.08, ease,
      scrollTrigger: { trigger: sec, start: 'top 70%' },
    });
    const media = $('.split-media', sec);
    gsap.fromTo(media, { y: 80 }, {
      y: -40, ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
  gsap.fromTo('.tilt', { rotateY: -14, rotateX: 6, transformPerspective: 1400 }, {
    rotateY: 0, rotateX: 0, ease: 'none',
    scrollTrigger: { trigger: '#ai', start: 'top 85%', end: 'center 55%', scrub: true },
  });
  $$('.tl-row i').forEach((bar, k) => {
    gsap.to(bar, {
      width: getComputedStyle(bar).getPropertyValue('--w'), duration: 1.2, delay: k * 0.12, ease: 'power2.out',
      scrollTrigger: { trigger: '.timeline', start: 'top 85%' },
    });
  });

  // ---------- 3D room ----------
  gsap.fromTo('.room-media', { yPercent: -3, scale: 1.04 }, {
    yPercent: 3, scale: 1, ease: 'none',
    scrollTrigger: { trigger: '.room', start: 'top bottom', end: 'bottom top', scrub: true },
  });
  gsap.to('.room-copy > *', {
    opacity: 1, y: 0, duration: 1, stagger: 0.1, ease,
    scrollTrigger: { trigger: '.room', start: 'top 35%' },
  });

  // ---------- features and numbers ----------
  ScrollTrigger.batch('.card', {
    start: 'top 88%',
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.8, stagger: 0.09, ease }),
  });
  ScrollTrigger.batch('.stat', {
    start: 'top 88%',
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.8, stagger: 0.09, ease }),
  });
  counters.forEach((el) => {
    const obj = { v: 0 };
    gsap.to(obj, {
      v: Number(el.dataset.count), duration: 1.8, ease: 'power2.out',
      onUpdate: () => showCount(el, obj.v),
      scrollTrigger: { trigger: el, start: 'top 90%' },
    });
  });

  // ---------- gallery: sideways while you scroll (desktop) ----------
  mm.add('(min-width: 981px)', () => {
    const track = $('#track');
    const distance = () => track.scrollWidth - innerWidth + 48;
    gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: { trigger: '.gallery', start: 'top top', end: () => `+=${distance()}`, pin: '.gallery-pin', scrub: 0.8, invalidateOnRefresh: true },
    });
  });

  // ---------- CTA ----------
  gsap.from('.cta-inner > *', {
    opacity: 0, y: 40, duration: 0.9, stagger: 0.1, ease,
    scrollTrigger: { trigger: '.cta', start: 'top 70%' },
  });

  // Pinned sections change the page height once media has its size.
  addEventListener('load', () => ScrollTrigger.refresh());
})();
