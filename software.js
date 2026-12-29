{
  // Filter the list by device
  const apps = [...document.querySelectorAll('.app')];
  const buttons = [...document.querySelectorAll('[data-filter]')];
  const show = os => {
    buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === os));
    apps.forEach(a => { a.hidden = os !== 'all' && !a.dataset.os.split(' ').includes(os); });
  };
  buttons.forEach(b => b.addEventListener('click', () => {
    const go = () => { apps.forEach(a => a.classList.remove('wait')); show(b.dataset.filter); };
    document.startViewTransition ? document.startViewTransition(go) : go();
  }));

  // Confirm a click at once, since the browser can take a moment to show the download
  document.querySelectorAll('.dl:not([data-os="web"])').forEach(a => a.addEventListener('click', () => {
    a.classList.add('going');
    setTimeout(() => a.classList.remove('going'), 2500);
  }));

  // Highlight the download that suits this device
  const ua = navigator.userAgent;
  const mine = /iPhone|iPad/.test(ua) ? 'iphone' : /Android/.test(ua) ? 'android' : /Windows/.test(ua) ? 'windows' : '';
  apps.forEach(a => a.querySelector(`.dl[data-os="${mine}"], .dl[data-os="web"]`)?.classList.add('mine'));

  // Show current versions and sizes. The links always point at the newest file, so this is only for display.
  const size = n => n < 1e6 ? Math.round(n / 1e3) + ' KB' : n < 1e7 ? (n / 1e6).toFixed(1) + ' MB' : n < 1e9 ? Math.round(n / 1e6) + ' MB' : (n / 1e9).toFixed(2) + ' GB';
  fetch('https://api.github.com/repos/ipsubhi-bit/downloads/releases?per_page=100')
    .then(r => r.ok ? r.json() : [])
    .then(list => list.forEach(rel => {
      const app = document.getElementById(rel.tag_name);
      if (!app) return;
      const version = rel.name.split(' ').pop();
      const ver = app.querySelector('.ver');
      if (ver && /^\d/.test(version)) ver.textContent = version;
      rel.assets.forEach(f => {
        const small = [...app.querySelectorAll('.dl')].find(a => a.href.endsWith('/' + f.name))?.querySelector('small');
        if (small) small.textContent = size(f.size) + (rel.body?.includes(`older copy of \`${f.name}\``) ? ', older version' : '');
      });
    }))
    .catch(() => {});
}
