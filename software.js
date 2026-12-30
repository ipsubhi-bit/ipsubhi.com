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
  const highlight = a => a.querySelector(`.dl[data-os="${mine}"], .dl[data-os="web"]`)?.classList.add('mine');
  apps.forEach(highlight);

  // Show current versions and sizes. The links always point at the newest file, so this is only for display.
  const size = n => n < 1e6 ? Math.round(n / 1e3) + ' KB' : n < 1e7 ? (n / 1e6).toFixed(1) + ' MB' : n < 1e9 ? Math.round(n / 1e6) + ' MB' : (n / 1e9).toFixed(2) + ' GB';
  const API = location.hostname === 'localhost' ? 'http://localhost:8787' : 'https://downloads.ekrita-relay.workers.dev';
  ['https://api.github.com/repos/ipsubhi-bit/downloads/releases?per_page=100', API + '/releases'].forEach(url => fetch(url)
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
    .catch(() => {}));

  // Requests: this browser remembers the ones it sent, and the approval email carries one in its link
  const saved = JSON.parse(localStorage.getItem('requests') || '[]'), sent = new URLSearchParams(location.search).get('request');
  if (/^[\w-]{20,60}$/.test(sent ?? '') && !saved.includes(sent)) saved.push(sent);
  const save = () => localStorage.setItem('requests', JSON.stringify(saved.slice(-20)));
  const icon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 20h14"/></svg>';
  const ask = app => app.querySelector('.ask');
  const label = (app, text, small) => { const span = ask(app).querySelector('span'); span.firstChild.data = text; span.querySelector('small').textContent = small; };
  const check = async id => {
    const res = await fetch(`${API}/requests/${id}`);
    if (res.status === 404) { saved.splice(saved.indexOf(id), 1); return save(); }
    if (!res.ok) return;
    const { app: tag, status, files } = await res.json(), app = document.getElementById(tag);
    if (!app || !ask(app)) return;
    if (status === 'pending') { ask(app).disabled = true; label(app, 'Request sent', 'Waiting for approval. Check back here.'); }
    if (status === 'declined') label(app, 'Request again', 'Your last request was not approved.');
    if (status === 'expired') label(app, 'Request again', 'Your download link has expired.');
    if (status === 'approved') {
      const box = app.querySelector('.dls');
      box.replaceChildren(...files.map(f => {
        // "FLORA-Windows-Portable.zip" reads as "Windows portable"
        const what = f.name.replace(/\.\w+$/, '').replace(/^[^-]+-/, '').replace(/-(Setup|unsigned)$/, '').replaceAll('-', ' ').replace('Portable', 'portable');
        const a = document.createElement('a');
        a.className = 'dl'; a.href = `${API}/d/${id}/${encodeURIComponent(f.name)}`; a.dataset.os = what.split(' ')[0].toLowerCase();
        a.innerHTML = icon + '<span><small></small></span>';
        a.querySelector('span').prepend(what); a.querySelector('small').textContent = size(f.size) + (f.older ? ', older version' : '');
        a.setAttribute('aria-label', `Download ${app.querySelector('h2').firstChild.data.trim()} for ${what}`);
        return a;
      }));
      highlight(app);
      if (id === sent) app.scrollIntoView();
    }
  };
  const checkAll = () => Promise.all([...saved].map(id => check(id).catch(() => {})));
  save(); checkAll(); addEventListener('focus', checkAll);

  const dialog = document.getElementById('ask'), form = dialog.querySelector('form'), status = form.querySelector('.form-status'), submit = form.querySelector('[type=submit]');
  let wanted;
  const say = (text, kind = '') => { status.textContent = text; status.className = 'form-status ' + kind; };
  document.querySelectorAll('.ask').forEach(b => b.addEventListener('click', () => {
    wanted = b.closest('.app');
    dialog.querySelector('h2').textContent = b.getAttribute('aria-label');
    say(''); dialog.showModal();
  }));
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.checkValidity()) { form.classList.add('tried'); return say('Please fill in your name and a valid email.', 'error'); }
    submit.disabled = true; say('Sending…');
    try {
      const data = { app: wanted.id, ...Object.fromEntries(new FormData(form)) };
      const res = await fetch(API + '/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const out = await res.json();
      if (!res.ok) throw new Error(out.error);
      saved.push(out.id); save();
      // Tell the owner by email, through the same service as the booking form
      if (location.hostname !== 'localhost') await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: '7a9786e1-c2fb-4779-aa5c-d119d5e31f47', subject: `Download request: ${wanted.id}`, from_name: 'ipsubhi.com', name: data.name, email: data.email, app: wanted.id, message: data.note || '(no note)', approve_here: API + '/admin' }) }).catch(() => {});
      await check(out.id).catch(() => {});
      form.classList.remove('tried'); dialog.close();
    } catch (err) {
      say(err instanceof TypeError ? 'Could not send your request. Please try again.' : err.message, 'error');
    } finally { submit.disabled = false; }
  });
}
