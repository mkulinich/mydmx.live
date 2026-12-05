// MyDMX Live: scroll animations (GSAP + ScrollTrigger), viewport-aware video
// playback with user controls, mobile navigation, screenshot lightbox,
// interactive showcase steps, and early-access email composer.
// Everything remains visible and usable when GSAP is absent or reduced motion is on.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EMAIL = 'hello@mydmx.live';

  if (window.__mydmxRevealFallback) {
    clearTimeout(window.__mydmxRevealFallback);
  }

  // ---------- toast ----------
  const toastEl = $('#toast');
  let toastTimer = null;
  const showToast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3200);
  };

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  };

  // ---------- nav glass & scrollspy ----------
  const nav = $('#nav');
  const onScroll = () => nav?.classList.toggle('scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const navLinks = $$('.links a[href^="#"], .mobile-nav-panel a[href^="#"]');
  const spySections = ['how', 'ai', 'movement', 'features', 'faq']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if (spySections.length && 'IntersectionObserver' in window) {
    const spyIO = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const hash = `#${entry.target.id}`;
        navLinks.forEach((a) => {
          const match = a.getAttribute('href') === hash;
          a.classList.toggle('is-active', match);
          if (match) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      }
    }, { rootMargin: '-35% 0px -55% 0px' });
    spySections.forEach((sec) => spyIO.observe(sec));
  }

  // ---------- mobile menu drawer ----------
  const menuToggle = $('#menu-toggle');
  const mobileNav = $('#mobile-nav');
  const setMenuOpen = (open, restoreFocus = false) => {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    mobileNav.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    if (open) {
      const firstLink = $('a', mobileNav);
      firstLink?.focus();
    } else if (restoreFocus) {
      menuToggle.focus();
    }
  };

  menuToggle?.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    setMenuOpen(!isOpen);
  });
  $$('[data-close-menu], .mobile-nav-panel a').forEach((el) => {
    el.addEventListener('click', () => setMenuOpen(false));
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileNav && !mobileNav.hidden) {
      setMenuOpen(false, true);
    }
  });
  matchMedia('(min-width: 981px)').addEventListener('change', (e) => {
    if (e.matches && mobileNav && !mobileNav.hidden) setMenuOpen(false);
  });

  // ---------- videos: viewport autoplay + pause/play controls ----------
  const vids = $$('video[data-autoplay]');
  const syncToggleBtn = (video, paused) => {
    const btn = $(`[data-video-toggle="${video.id}"]`);
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(paused));
    const base = btn.dataset.labelBase || btn.getAttribute('aria-label')?.replace(/^(Pause|Play)\s+/i, '') || 'video';
    btn.dataset.labelBase = base;
    btn.setAttribute('aria-label', `${paused ? 'Play' : 'Pause'} ${base}`);
  };

  vids.forEach((v) => {
    if (reduce) {
      v.dataset.userPaused = 'true';
      v.pause();
      syncToggleBtn(v, true);
    } else {
      syncToggleBtn(v, false);
    }
    v.addEventListener('play', () => syncToggleBtn(v, false));
    v.addEventListener('pause', () => syncToggleBtn(v, true));
  });

  if ('IntersectionObserver' in window) {
    const videoIO = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const v = e.target;
        if (e.isIntersecting && v.dataset.userPaused !== 'true') {
          v.play().catch(() => { syncToggleBtn(v, true); });
        } else {
          v.pause();
        }
      }
    }, { threshold: 0.2 });
    vids.forEach((v) => videoIO.observe(v));
  }

  $$('[data-video-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const video = document.getElementById(btn.dataset.videoToggle);
      if (!video) return;
      if (video.paused) {
        video.dataset.userPaused = 'false';
        video.play().catch(() => {});
      } else {
        video.dataset.userPaused = 'true';
        video.pause();
      }
    });
  });

  // ---------- interactive showcase steps ----------
  const stepItems = $$('#steps li');
  const stepButtons = $$('#steps .step-btn');
  const appVideo = $('#app-video');
  let manualStepUntil = 0;

  const activateStep = (idx, seekVideo = false) => {
    const safeIdx = Math.max(0, Math.min(stepItems.length - 1, idx));
    stepItems.forEach((li, k) => {
      const active = k === safeIdx;
      li.classList.toggle('active', active);
      const b = $('.step-btn', li);
      if (b) {
        if (active) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
      }
    });
    if (seekVideo && appVideo) {
      const targetTime = Number(stepButtons[safeIdx]?.dataset.time || 0);
      const seek = () => {
        try { appVideo.currentTime = Math.min(targetTime, Math.max(0, (appVideo.duration || 40) - 0.5)); } catch (_) {}
      };
      if (appVideo.readyState >= 1) seek();
      else appVideo.addEventListener('loadedmetadata', seek, { once: true });
      if (appVideo.dataset.userPaused !== 'true' && !reduce) {
        appVideo.play().catch(() => {});
      }
    }
  };

  stepButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      manualStepUntil = Date.now() + 900;
      activateStep(idx, true);
    });
  });

  // ---------- pointer spotlight & card glow ----------
  if (!reduce) {
    const hero = $('.hero');
    const spot = $('#spot');
    hero?.addEventListener('pointermove', (e) => {
      if (!spot) return;
      const r = hero.getBoundingClientRect();
      spot.style.setProperty('--x', `${e.clientX - r.left}px`);
      spot.style.setProperty('--y', `${e.clientY - r.top}px`);
    });

    $$('.card').forEach((c) => c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${e.clientX - r.left}px`);
      c.style.setProperty('--my', `${e.clientY - r.top}px`);
    }));
  }

  // ---------- mobile gallery prev/next controls ----------
  const track = $('#track');
  const galPrev = $('#gal-prev');
  const galNext = $('#gal-next');
  const updateGalleryButtons = () => {
    if (!track) return;
    if (galPrev) galPrev.disabled = track.scrollLeft <= 2;
    if (galNext) galNext.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
  };
  const scrollTrackBy = (dir) => {
    if (!track) return;
    const card = $('figure', track);
    const step = (card?.getBoundingClientRect().width || 300) + 26;
    track.scrollBy({ left: dir * step, behavior: reduce ? 'auto' : 'smooth' });
  };
  galPrev?.addEventListener('click', () => scrollTrackBy(-1));
  galNext?.addEventListener('click', () => scrollTrackBy(1));
  track?.addEventListener('scroll', updateGalleryButtons, { passive: true });
  addEventListener('resize', updateGalleryButtons, { passive: true });
  updateGalleryButtons();

  // ---------- accessible screenshot lightbox ----------
  const lightbox = $('#lightbox');
  const lbImg = $('#lb-img');
  const lbCaption = $('#lb-caption');
  const lbCount = $('#lb-count');
  const slides = $$('#track figure').map((fig) => {
    const img = $('img', fig);
    const cap = $('figcaption', fig);
    return {
      src: img?.getAttribute('src') || '',
      alt: img?.getAttribute('alt') || '',
      caption: cap?.textContent?.trim() || '',
    };
  });
  let lbIndex = 0;

  const renderLightbox = (index) => {
    if (!slides.length || !lbImg) return;
    lbIndex = (index + slides.length) % slides.length;
    const slide = slides[lbIndex];
    lbImg.src = slide.src;
    lbImg.alt = slide.alt;
    if (lbCaption) lbCaption.textContent = slide.caption;
    if (lbCount) lbCount.textContent = `${lbIndex + 1} / ${slides.length}`;
  };

  $$('[data-lightbox-index]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      if (!lightbox || !slides.length) return;
      renderLightbox(Number(trigger.dataset.lightboxIndex || 0));
      if (typeof lightbox.showModal === 'function') lightbox.showModal();
      else lightbox.setAttribute('open', '');
    });
  });

  $('#lb-close')?.addEventListener('click', () => lightbox?.close());
  $('#lb-prev')?.addEventListener('click', () => renderLightbox(lbIndex - 1));
  $('#lb-next')?.addEventListener('click', () => renderLightbox(lbIndex + 1));

  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) lightbox.close();
  });
  lightbox?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); renderLightbox(lbIndex - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); renderLightbox(lbIndex + 1); }
  });

  // ---------- early access composer & copy email ----------
  const form = $('#access-form');
  const formStatus = $('#form-status');

  const setFormStatus = (msg, isError = false) => {
    if (!formStatus) return;
    formStatus.textContent = msg;
    formStatus.classList.toggle('is-error', isError);
  };

  const accessFields = ['name', 'church'].map((name) => ({
    input: form?.elements.namedItem(name),
    error: $(`#access-${name}-error`),
  }));
  const setInvalid = ({ input, error }, invalid) => {
    if (!input || !error) return;
    if (invalid) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    error.hidden = !invalid;
  };
  accessFields.forEach((field) => field.input?.addEventListener('input', () => {
    if (field.input.value.trim()) setInvalid(field, false);
    if (accessFields.every(({ input }) => input?.value.trim()) && formStatus?.classList.contains('is-error')) {
      setFormStatus('');
    }
  }));

  const getAccessPayload = (requireFields = true) => {
    if (!form) return null;
    const nameInput = form.elements.namedItem('name');
    const churchInput = form.elements.namedItem('church');
    const protocolInput = form.elements.namedItem('protocol');
    const rigInput = form.elements.namedItem('rig');
    const notesInput = form.elements.namedItem('notes');

    const name = nameInput?.value.trim() || '';
    const church = churchInput?.value.trim() || '';
    const protocol = protocolInput?.value || 'Art-Net';
    const rig = rigInput?.value || '15–40 fixtures';
    const notes = notesInput?.value.trim() || '';

    if (requireFields) {
      const missing = accessFields.filter(({ input }) => !input?.value.trim());
      accessFields.forEach((field) => setInvalid(field, missing.includes(field)));
      if (missing.length) {
        setFormStatus('Complete the required fields to prepare your email.', true);
        missing[0].input?.focus();
        return null;
      }
    }

    const subject = church
      ? `MyDMX Live early access — ${church}`
      : 'MyDMX Live early access';
    const lines = [
      'Hi MyDMX Live team,',
      '',
      `Name: ${name || '(not provided)'}`,
      `Church / Venue: ${church || '(not provided)'}`,
      `DMX protocol: ${protocol}`,
      `Approximate rig size: ${rig}`,
    ];
    if (notes) {
      lines.push('', 'Room & setup notes:', notes);
    }
    lines.push('', 'Looking forward to getting set up!');

    return { subject, body: lines.join('\n') };
  };

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const payload = getAccessPayload(true);
    if (!payload) return;
    const mailto = `mailto:${EMAIL}?subject=${encodeURIComponent(payload.subject)}&body=${encodeURIComponent(payload.body)}`;
    window.location.href = mailto;
    setFormStatus('Send the draft from your email app. If it did not open, use Gmail or copy the message.');
  });

  $('#btn-gmail')?.addEventListener('click', () => {
    const payload = getAccessPayload(true);
    if (!payload) return;
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL)}&su=${encodeURIComponent(payload.subject)}&body=${encodeURIComponent(payload.body)}`;
    window.open(gmailUrl, '_blank', 'noopener,noreferrer');
    setFormStatus('Send the draft in Gmail. If it did not open, copy the message and paste it into an email.');
  });

  $('#btn-copy-msg')?.addEventListener('click', async () => {
    const payload = getAccessPayload(false);
    if (!payload) return;
    const fullText = `To: ${EMAIL}\nSubject: ${payload.subject}\n\n${payload.body}`;
    try {
      await copyText(fullText);
      setFormStatus('Copied your early-access message to the clipboard.');
      showToast('Copied early-access message');
    } catch (_) {
      setFormStatus(`Copy failed — please email ${EMAIL} directly.`, true);
    }
  });

  form?.querySelector('[type="submit"]')?.removeAttribute('disabled');

  $('#btn-copy-email')?.addEventListener('click', async () => {
    try {
      await copyText(EMAIL);
      showToast(`Copied ${EMAIL}`);
    } catch (_) {
      showToast(`Email: ${EMAIL}`);
    }
  });

  // ---------- counters & GSAP scroll animations ----------
  const counters = $$('[data-count]');
  const showCount = (el, v) => {
    el.textContent = `${el.dataset.prefix || ''}${Math.round(v).toLocaleString('en-US')}${el.dataset.suffix || ''}`;
  };

  if (!window.gsap || !window.ScrollTrigger || reduce) {
    document.documentElement.classList.remove('js');
    counters.forEach((el) => showCount(el, Number(el.dataset.count)));
    $$('.tl-row i').forEach((bar) => {
      bar.style.width = getComputedStyle(bar).getPropertyValue('--w').trim();
    });
    return;
  }

  document.documentElement.classList.add('js');
  gsap.registerPlugin(ScrollTrigger);
  const ease = 'power3.out';

  // ---------- hero ----------
  gsap.timeline({ defaults: { ease } })
    .to('.hero-title .word', { y: 0, duration: 1.05, stagger: 0.08 }, 0.1)
    .to('.hero .reveal-up', { opacity: 1, y: 0, duration: 0.85, stagger: 0.09 }, 0.45);
  gsap.to('.hero-video', {
    scale: 1.16, yPercent: 8, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.to('.hero-copy', {
    y: -110, opacity: 0, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: '25% top', end: 'bottom top', scrub: true },
  });

  const mm = gsap.matchMedia();

  // ---------- the app, pinned (desktop) ----------
  const setStepFromScroll = (p) => {
    if (Date.now() < manualStepUntil) return;
    const i = Math.min(stepItems.length - 1, Math.floor(p * stepItems.length * 0.999));
    activateStep(i, false);
  };
  mm.add('(min-width: 981px)', () => {
    gsap.set('#device', { rotateX: 24, scale: 0.88, y: 36 });
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '.showcase', start: 'top top', end: '+=1600', pin: '.showcase-pin', scrub: 0.6,
        onUpdate: (st) => setStepFromScroll(st.progress),
      },
    });
    tl.to('#device', { rotateX: 0, scale: 1, y: 0, ease: 'none', duration: 0.35 })
      .to('.device-glow', { opacity: 1, scale: 1.08, ease: 'none', duration: 0.35 }, 0)
      .to({}, { duration: 0.65 });
    return () => gsap.set('#device', { clearProps: 'all' });
  });
  mm.add('(max-width: 980px)', () => {
    ScrollTrigger.create({
      trigger: '#steps', start: 'top 75%', end: 'bottom 30%',
      onUpdate: (st) => setStepFromScroll(st.progress),
    });
    gsap.from('#device', { y: 48, opacity: 0, duration: 0.9, ease, scrollTrigger: { trigger: '#device', start: 'top 88%', once: true } });
  });

  // ---------- the chain ----------
  gsap.to('.chain-line path', {
    strokeDashoffset: 0, ease: 'none',
    scrollTrigger: { trigger: '#chain', start: 'top 82%', end: 'center 52%', scrub: true },
  });
  gsap.to('#chain .node', {
    opacity: 1, y: 0, duration: 0.75, stagger: 0.12, ease,
    scrollTrigger: { trigger: '#chain', start: 'top 82%', once: true },
  });

  // ---------- split sections ----------
  $$('.split').forEach((sec) => {
    gsap.to($$('.split-copy > *', sec), {
      opacity: 1, y: 0, duration: 0.85, stagger: 0.08, ease,
      scrollTrigger: { trigger: sec, start: 'top 76%', once: true },
    });
    const media = $('.split-media', sec);
    if (media) {
      gsap.fromTo(media, { y: 60 }, {
        y: -30, ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    }
  });
  gsap.fromTo('.tilt', { rotateY: -12, rotateX: 5, transformPerspective: 1400 }, {
    rotateY: 0, rotateX: 0, ease: 'none',
    scrollTrigger: { trigger: '#ai', start: 'top 85%', end: 'center 55%', scrub: true },
  });
  $$('.tl-row i').forEach((bar, k) => {
    const targetW = getComputedStyle(bar).getPropertyValue('--w').trim();
    gsap.to(bar, {
      width: targetW, duration: 1.1, delay: k * 0.1, ease: 'power2.out',
      scrollTrigger: { trigger: '.timeline', start: 'top 88%', once: true },
    });
  });

  // ---------- 3D room ----------
  gsap.fromTo('.room-media', { yPercent: -3, scale: 1.04 }, {
    yPercent: 3, scale: 1, ease: 'none',
    scrollTrigger: { trigger: '.room', start: 'top bottom', end: 'bottom top', scrub: true },
  });
  gsap.to('.room-copy > *', {
    opacity: 1, y: 0, duration: 0.9, stagger: 0.1, ease,
    scrollTrigger: { trigger: '.room', start: 'top 65%', once: true },
  });

  // ---------- features and numbers ----------
  ScrollTrigger.batch('.card', {
    start: 'top 90%', once: true,
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.75, stagger: 0.08, ease }),
  });
  ScrollTrigger.batch('.stat', {
    start: 'top 90%', once: true,
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.75, stagger: 0.08, ease }),
  });
  counters.forEach((el) => {
    const target = Number(el.dataset.count);
    const obj = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: 'top 92%', once: true,
      onEnter: () => {
        gsap.to(obj, {
          v: target, duration: 1.6, ease: 'power2.out',
          onUpdate: () => showCount(el, obj.v),
        });
      },
    });
  });

  // ---------- gallery: sideways while you scroll (desktop) ----------
  mm.add('(min-width: 981px)', () => {
    if (!track) return;
    const distance = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
    if (distance() <= 0) return;
    gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: {
        trigger: '.gallery', start: 'top top', end: () => `+=${distance()}`,
        pin: '.gallery-pin', scrub: 0.8, invalidateOnRefresh: true,
      },
    });
    return () => gsap.set(track, { clearProps: 'transform' });
  });

  // ---------- CTA ----------
  gsap.fromTo('.cta-inner > *',
    { opacity: 0, y: 32 },
    {
      opacity: 1, y: 0, duration: 0.85, stagger: 0.08, ease,
      scrollTrigger: { trigger: '.cta', start: 'top 92%', once: true },
    }
  );

  // Keep pin & scroll measurements fresh after media, fonts, resizes, or FAQ accordions change layout.
  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  $$('.faq-item').forEach((d) => d.addEventListener('toggle', () => ScrollTrigger.refresh()));
  let resizeTimer = null;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 180);
  }, { passive: true });
})();
