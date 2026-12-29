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
