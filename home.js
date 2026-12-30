// Home page motion (GSAP). The page is complete and usable without this file.
if (window.gsap && window.ScrollTrigger && window.SplitText) {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const mm = gsap.matchMedia(), css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // Opening: the name rises out of a mask, line by line while figure.js gathers the points
    SplitText.create('h1', { type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: s => { s.masks.forEach(m => { m.style.paddingBottom = '.14em'; m.style.marginBottom = '-.14em'; }); return gsap.from(s.lines, { yPercent: 115, duration: 1.2, stagger: .1, ease: 'expo.out' }); } });
    gsap.from('.hero .intro > :not(h1)', { opacity: 0, y: 20, duration: .9, delay: .3, stagger: .08, ease: 'power3.out', clearProps: 'transform' });

    // About: words light up at reading pace
    SplitText.create('.statement', { type: 'words', tag: 'span', aria: 'none', autoSplit: true,
      onSplit: s => gsap.fromTo(s.words, { color: css('--unread') }, { color: css('--text'), stagger: .1, ease: 'none',
        scrollTrigger: { trigger: '.statement', start: 'top 78%', end: 'bottom 48%', scrub: true } }) });
  });

  // Work: a panel sinks back as the next colour slides over it, and its screens drift at their own depth
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 1001px) and (min-height: 700px)', () => {
    const panels = gsap.utils.toArray('.project');
    panels.forEach((panel, i) => {
      const next = panels[i + 1] || document.querySelector('.more');
      gsap.to(panel.firstElementChild, { scale: .9, opacity: .35, ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 64px', scrub: true } });
      gsap.from(panel.querySelectorAll('.pics img'), { y: k => 140 + k * 170, rotation: k => k ? 7 : -3, ease: 'power1.out', scrollTrigger: { trigger: panel, start: 'top bottom', end: 'top 64px', scrub: .5 } });
    });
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
