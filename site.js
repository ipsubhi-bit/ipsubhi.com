// Shared by every page: footer year and the mobile menu
document.getElementById('year').textContent = new Date().getFullYear();
{
  const header = document.querySelector('.nav');
  const toggle = header.querySelector('.menu-toggle');
  const setMenu = open => {
    header.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  toggle.addEventListener('click', () => setMenu(!header.classList.contains('open')));
  header.querySelectorAll('nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
}
// Lists arrive one item after another as they scroll into view. Anything on screen, or opened by a direct #link, is left alone.
if (!location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const groups = document.querySelectorAll('.expertise, .timeline, .pro-services, .services, .steps, .app-grid, .socials, .apps, .how');
  const io = new IntersectionObserver(entries => {
    entries.filter(e => e.isIntersecting).forEach((e, i) => {
      io.unobserve(e.target);
      e.target.classList.remove('wait');
      e.target.animate(
        [{ opacity: 0, transform: 'translateY(28px)', clipPath: 'inset(0 0 60% 0)' }, { opacity: 1, transform: 'none', clipPath: 'inset(0 0 0 0)' }],
        { duration: 650, delay: Math.min(i, 5) * 70, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' });
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  groups.forEach(g => [...g.children].forEach(el => {
    if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('wait'); io.observe(el); }
  }));
}
