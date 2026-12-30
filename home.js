// Home page: the app window, and all GSAP motion. Everything is visible and usable without this file.
{
  // App window: a normal tab list (click, arrow keys, Home and End)
  const tabs = [...document.querySelectorAll('.tabs [role=tab]')];
  const pane = tab => document.getElementById(tab.getAttribute('aria-controls'));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const select = tab => {
    if (tab.getAttribute('aria-selected') === 'true') return;
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; pane(t).hidden = !on;
    });
    const row = tab.parentElement;
    row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
    if (window.gsap && !calm.matches) {
      gsap.fromTo(pane(tab).querySelectorAll('.pane-text > *'), { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: .4, stagger: .03, ease: 'power3.out', overwrite: true });
      gsap.fromTo(pane(tab).querySelectorAll('.pane-shot > *'), { opacity: 0, y: 36, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .6, stagger: .07, ease: 'expo.out', overwrite: true, clearProps: 'filter' });
    }
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', e => {
      const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const next = tabs[(to + tabs.length) % tabs.length];
      next.focus(); select(next);
    });
  });

  // Hairlines brighten near the pointer
  document.querySelectorAll('.cells').forEach(c => c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--x', e.clientX - r.left + 'px'); c.style.setProperty('--y', e.clientY - r.top + 'px');
  }));
}

if (window.gsap && window.ScrollTrigger && window.SplitText) {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const mm = gsap.matchMedia(), css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // Opening: headline lines rise out of a mask, then the window swings up
    SplitText.create('.hero h1', { type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: s => gsap.from(s.lines, { yPercent: 105, duration: 1.1, stagger: .09, ease: 'expo.out' }) });
    gsap.from('.hero .lead, .hero-actions', { opacity: 0, y: 18, filter: 'blur(6px)', duration: .9, delay: .25, stagger: .1, ease: 'power3.out', clearProps: 'filter,transform' });
    gsap.from('.window-space', { opacity: 0, y: 90, duration: 1.3, delay: .35, ease: 'expo.out', clearProps: 'transform' });
    // and lies flat as it is scrolled into view
    gsap.fromTo('.window', { rotationX: 16, scale: .96 }, { rotationX: 0, scale: 1, ease: 'none',
      scrollTrigger: { trigger: '.window-space', start: 'top 85%', end: 'top 18%', scrub: .6 } });

    // About: words light up at reading pace
    SplitText.create('.statement', { type: 'words', tag: 'span', aria: 'none', autoSplit: true,
      onSplit: s => gsap.fromTo(s.words, { color: css('--unread') }, { color: css('--text'), stagger: .1, ease: 'none',
        scrollTrigger: { trigger: '.statement', start: 'top 78%', end: 'bottom 48%', scrub: true } }) });
  });

  // Repairs: scrolling takes the phone apart, then points to the part behind each fix
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 861px) and (min-height: 600px), (prefers-reduced-motion: no-preference) and (min-height: 740px)', () => {
    const box = document.querySelector('.teardown'), parts = [...box.querySelectorAll('[data-part]')], items = [...box.querySelectorAll('.fixes li')];
    const layers = [...box.querySelectorAll('.layer')], z = layers.map(l => +l.style.getPropertyValue('--z'));
    let current;
    const point = i => {
      if (i === current) return;
      current = i;
      parts.forEach(p => p.classList.toggle('on', i >= 0 && p.dataset.part === items[i].dataset.part));
    };
    box.classList.add('stepping');
    const OPEN = .3;
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' },
      scrollTrigger: { trigger: box, start: 'top top', end: () => '+=' + innerHeight * 2.4, pin: true, scrub: .5, anticipatePin: 1, invalidateOnRefresh: true } });
    // Closed: the parts sit a few pixels apart
    layers.forEach((l, i) => tl.fromTo(l, { z: (i - 3) * 5 }, { z: z[i], duration: OPEN }, 0));
    tl.fromTo('.phone', { rotationX: 34, rotationZ: -14 }, { rotationX: 56, rotationZ: -38, duration: OPEN }, 0)
      .to('.phone', { rotationZ: -52, duration: 1 - OPEN, ease: 'none' }, OPEN);
    tl.eventCallback('onUpdate', () => {
      const p = tl.progress();
      point(p < OPEN * .85 ? -1 : Math.min(items.length - 1, Math.floor((p - OPEN * .85) / (1 - OPEN * .85) * items.length)));
    });
    return () => { box.classList.remove('stepping'); parts.forEach(p => p.classList.remove('on')); };
  });

  // Pinning adds height, so a direct #link has to be placed again
  addEventListener('load', () => {
    ScrollTrigger.refresh();
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: 'instant' });
  });
}
