import { api, session, CATEGORIES } from './api.js';

const app = document.getElementById('app');
const nav = document.getElementById('nav');
const dlg = document.getElementById('dlg');
const toast = document.getElementById('toast');

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const opts = (arr, sel = '') => arr.map(o => `<option ${o === sel ? 'selected' : ''}>${esc(o)}</option>`).join('');
const today = () => new Date().toISOString().slice(0, 10);

function say(msg, bad = false) {
  toast.textContent = msg; toast.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(say.t); say.t = setTimeout(() => (toast.className = ''), 3500);
}

const card = i => `
  <article class="card" data-id="${i._id}" tabindex="0" role="button" aria-label="View ${esc(i.title)}">
    ${i.image ? `<img src="${esc(i.image)}" alt="${esc(i.title)}" loading="lazy">` : `<div class="noimg">${esc(i.category)}</div>`}
    <div class="cbody"><span class="badge ${i.type}">${i.type}</span>${i.status === 'returned' ? '<span class="badge returned">returned</span>' : ''}
      <h3>${esc(i.title)}</h3><p>${esc(i.location)}, ${fmt(i.date)}</p></div>
  </article>`;

/* ---------- Navigation ---------- */
function renderNav() {
  const u = session.user(), cur = location.hash.slice(1) || 'home';
  const link = (h, t) => `<a href="#${h}" class="${cur === h ? 'on' : ''}">${t}</a>`;
  nav.innerHTML = link('home', 'Home') + link('report', 'Report an item') +
    (u ? link('dashboard', 'My dashboard') + (u.role === 'admin' ? link('admin', 'Admin') : '') +
      `<button data-act="logout">Log out (${esc(u.name.split(' ')[0])})</button>`
      : link('login', 'Log in') + link('register', 'Register'));
}

/* ---------- Home: recent items, search and filters ---------- */
async function home() {
  app.innerHTML = `
    <section class="hero">
      <h1>Lost something on campus? Found something?</h1>
      <p>Search the listings, or report an item so its owner can find it.</p>
      <form id="sf" class="filters" role="search">
        <input name="q" type="search" placeholder="Keyword, e.g. bottle" aria-label="Keyword">
        <select name="type" aria-label="Listing type"><option value="">Lost and found</option><option value="lost">Lost</option><option value="found">Found</option></select>
        <select name="category" aria-label="Category"><option value="">All categories</option>${opts(CATEGORIES)}</select>
        <input name="location" placeholder="Location or building" aria-label="Location">
        <select name="sort" aria-label="Sort by"><option value="">Newest listed</option><option value="date">Date of incident</option><option value="oldest">Oldest listed</option></select>
        <button class="btn">Search</button>
      </form>
    </section>
    <h2 id="rt">Recently reported</h2><div id="grid" class="grid"></div>`;
  const load = async () => {
    const p = new URLSearchParams([...new FormData($('#sf'))].filter(([, v]) => v));
    try {
      const items = await api('/items?' + p);
      $('#rt').textContent = p.toString() ? `${items.length} result${items.length === 1 ? '' : 's'}` : 'Recently reported';
      $('#grid').innerHTML = items.length ? items.map(card).join('') : '<p class="empty">No items match. Try fewer filters, or report the item yourself.</p>';
    } catch (e) { say(e.message, true); }
  };
  $('#sf').addEventListener('submit', e => { e.preventDefault(); load(); });
  load();
}

/* ---------- Item detail + claim ---------- */
async function openItem(id) {
  try {
    const i = await api('/items/' + id), u = session.user();
    const mine = u && i.owner?._id === u.id;
    const claimUi = i.status !== 'open' ? '<p class="empty">This item has been returned to its owner.</p>'
      : mine ? '<p class="empty">This is your listing. Manage it from your dashboard.</p>'
      : u ? `<form id="cf"><label for="cm">Why is this yours? Describe something only the owner would know.</label>
          <textarea id="cm" name="message" required minlength="10" maxlength="500"></textarea>
          <p><button class="btn">Submit claim</button></p></form>`
      : '<p><a href="#login" data-close>Log in</a> to submit a claim.</p>';
    dlg.innerHTML = `
      ${i.image ? `<img src="${esc(i.image)}" alt="${esc(i.title)}">` : ''}
      <h2>${esc(i.title)}</h2>
      <p><span class="badge ${i.type}">${i.type}</span> ${esc(i.category)}</p>
      <p>${esc(i.description)}</p>
      <p><b>Where:</b> ${esc(i.location)}<br><b>When:</b> ${fmt(i.date)}<br><b>Reported by:</b> ${esc(i.owner?.name)}</p>
      ${claimUi}<p><button class="btn alt sm" data-close>Close</button></p>`;
    dlg.showModal();
    $('#cf', dlg)?.addEventListener('submit', async e => {
      e.preventDefault();
      try { await api('/claims', { method: 'POST', body: { itemId: id, message: e.target.message.value } }); dlg.close(); say('Claim submitted. Track it on your dashboard.'); }
      catch (err) { say(err.message, true); }
    });
  } catch (e) { say(e.message, true); }
}

/* ---------- Report an item ---------- */
function report() {
  app.innerHTML = `<div class="panel narrow"><h1>Report an item</h1>
    <form id="rf" enctype="multipart/form-data">
      <label for="t">Listing type</label><select id="t" name="type" required><option value="lost">I lost something</option><option value="found">I found something</option></select>
      <label for="ti">Item name</label><input id="ti" name="title" required minlength="3" maxlength="80">
      <label for="c">Category</label><select id="c" name="category" required>${opts(CATEGORIES)}</select>
      <label for="d">Description</label><textarea id="d" name="description" required minlength="10" maxlength="1000" placeholder="Colour, brand, marks, contents"></textarea>
      <div class="two"><div><label for="l">Location</label><input id="l" name="location" required maxlength="100"></div>
      <div><label for="dt">Date</label><input id="dt" name="date" type="date" required max="${today()}" value="${today()}"></div></div>
      <label for="im">Photo (optional, JPG/PNG/WEBP, 2 MB)</label><input id="im" name="image" type="file" accept="image/jpeg,image/png,image/webp">
      <p><button class="btn">Post listing</button></p>
    </form><div id="matches"></div></div>`;
  $('#rf').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      const { item, possibleMatches } = await api('/items', { method: 'POST', body: new FormData(e.target) });
      say('Listing posted');
      if (possibleMatches.length) {
        $('#matches').innerHTML = `<div class="alert"><b>Possible matches found.</b> These open ${item.type === 'lost' ? 'found' : 'lost'} items look similar:
          ${possibleMatches.map(m => `<div class="row"><span>${esc(m.title)}<br><small>${esc(m.location)}, ${fmt(m.date)}</small></span><button class="btn sm" data-open="${m._id}">View</button></div>`).join('')}
          <p><a href="#dashboard">Go to my dashboard</a></p></div>`;
        e.target.reset();
      } else location.hash = 'dashboard';
    } catch (err) { say(err.message, true); }
  });
}

/* ---------- User dashboard ---------- */
async function dashboard() {
  app.innerHTML = '<p class="empty">Loading…</p>';
  try {
    const [items, mine, received] = await Promise.all([api('/items/mine'), api('/claims/mine'), api('/claims/received')]);
    const claimRow = (c, who) => `<div class="row"><span><b>${esc(c.item?.title || 'Deleted item')}</b> <span class="badge ${c.status}">${c.status}</span><br>
      <small>${who ? 'From ' + esc(c.claimant?.name) + ' (' + esc(c.claimant?.email) + '): ' : ''}${esc(c.message)}</small></span>
      ${who && c.status === 'pending' ? `<span class="act"><button class="btn good sm" data-act="approve" data-id="${c._id}">Approve</button><button class="btn bad sm" data-act="reject" data-id="${c._id}">Reject</button></span>` : ''}</div>`;
    app.innerHTML = `<h1>My dashboard</h1>
      <section class="panel"><h2>My listings</h2>${items.length ? items.map(i => `<div class="row"><span><span class="badge ${i.type}">${i.type}</span> <b>${esc(i.title)}</b> <span class="badge ${i.status}">${i.status}</span><br><small>${esc(i.location)}, ${fmt(i.date)}</small></span>
        <span class="act">${i.status === 'open' ? `<button class="btn alt sm" data-act="return" data-id="${i._id}">Mark returned</button>` : `<button class="btn alt sm" data-act="reopen" data-id="${i._id}">Reopen</button>`}<button class="btn bad sm" data-act="del" data-id="${i._id}">Delete</button></span></div>`).join('') : '<p class="empty">You have no listings yet. <a href="#report">Report an item</a>.</p>'}</section>
      <section class="panel"><h2>Claims on my listings</h2>${received.length ? received.map(c => claimRow(c, true)).join('') : '<p class="empty">No claims received.</p>'}</section>
      <section class="panel"><h2>My claims</h2>${mine.length ? mine.map(c => claimRow(c, false)).join('') : '<p class="empty">You have not claimed any items.</p>'}</section>`;
  } catch (e) { say(e.message, true); }
}

/* ---------- Admin dashboard ---------- */
async function admin() {
  app.innerHTML = '<p class="empty">Loading…</p>';
  try {
    const [s, items, claims] = await Promise.all([api('/admin/stats'), api('/admin/items'), api('/admin/claims')]);
    const max = Math.max(1, ...s.byCategory.map(c => c.count));
    const stat = (n, l) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`;
    app.innerHTML = `<h1>Admin dashboard</h1>
      <div class="stats">${stat(s.users, 'Users')}${stat(s.items, 'Listings')}${stat(s.lost, 'Lost')}${stat(s.found, 'Found')}${stat(s.returned, 'Returned')}${stat(s.pending, 'Pending claims')}</div>
      <section class="panel"><h2>Listings by category</h2>${s.byCategory.map(c => `<div class="bar"><span>${esc(c._id)}</span><i style="width:${(c.count / max) * 100}%"></i><b>${c.count}</b></div>`).join('')}</section>
      <section class="panel"><h2>All listings</h2>${items.map(i => `<div class="row"><span><span class="badge ${i.type}">${i.type}</span> <b>${esc(i.title)}</b> <span class="badge ${i.status}">${i.status}</span><br><small>By ${esc(i.owner?.name)}, ${esc(i.location)}</small></span>
        <span class="act"><button class="btn alt sm" data-act="${i.status === 'open' ? 'return' : 'reopen'}" data-id="${i._id}">${i.status === 'open' ? 'Mark returned' : 'Reopen'}</button><button class="btn bad sm" data-act="del" data-id="${i._id}">Delete</button></span></div>`).join('')}</section>
      <section class="panel"><h2>All claims</h2>${claims.length ? claims.map(c => `<div class="row"><span><b>${esc(c.item?.title)}</b> <span class="badge ${c.status}">${c.status}</span><br><small>${esc(c.claimant?.name)}: ${esc(c.message)}</small></span>
        ${c.status === 'pending' ? `<span class="act"><button class="btn good sm" data-act="approve" data-id="${c._id}">Approve</button><button class="btn bad sm" data-act="reject" data-id="${c._id}">Reject</button></span>` : ''}</div>`).join('') : '<p class="empty">No claims yet.</p>'}</section>`;
  } catch (e) { say(e.message, true); }
}

/* ---------- Login / Register ---------- */
function authForm(mode) {
  const reg = mode === 'register';
  app.innerHTML = `<div class="panel narrow"><h1>${reg ? 'Create an account' : 'Log in'}</h1>
    <form id="af">${reg ? '<label for="n">Full name</label><input id="n" name="name" required minlength="2" autocomplete="name">' : ''}
    <label for="e">Email</label><input id="e" name="email" type="email" required autocomplete="email">
    <label for="p">Password${reg ? ' (at least 6 characters)' : ''}</label><input id="p" name="password" type="password" required minlength="${reg ? 6 : 1}" autocomplete="${reg ? 'new-password' : 'current-password'}">
    <p><button class="btn">${reg ? 'Register' : 'Log in'}</button></p></form>
    <p>${reg ? 'Already registered? <a href="#login">Log in</a>' : 'New here? <a href="#register">Create an account</a>'}</p></div>`;
  $('#af').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      const { token, user } = await api('/auth/' + mode, { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      session.set(token, user); say(`Welcome, ${user.name}`); location.hash = 'home';
    } catch (err) { say(err.message, true); }
  });
}

/* ---------- Router and global events ---------- */
const views = { home, report, dashboard, admin, login: () => authForm('login'), register: () => authForm('register') };

function route() {
  const v = location.hash.slice(1) || 'home', u = session.user();
  renderNav();
  if (['report', 'dashboard', 'admin'].includes(v) && !u) { location.hash = 'login'; return; }
  if (v === 'admin' && u.role !== 'admin') { location.hash = 'home'; return; }
  (views[v] || home)();
}
addEventListener('hashchange', route);

document.addEventListener('click', async e => {
  const open = e.target.closest('.card, [data-open]');
  if (open) return openItem(open.dataset.id || open.dataset.open);
  if (e.target.closest('[data-close]')) dlg.close();
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const { act, id } = b.dataset;
  try {
    if (act === 'logout') { session.clear(); location.hash = 'home'; route(); return; }
    if (act === 'del') { if (!confirm('Delete this listing and its claims?')) return; await api('/items/' + id, { method: 'DELETE' }); }
    else if (act === 'return' || act === 'reopen') await api(`/items/${id}/status`, { method: 'PATCH', body: { status: act === 'return' ? 'returned' : 'open' } });
    else if (act === 'approve' || act === 'reject') await api(`/claims/${id}/status`, { method: 'PATCH', body: { status: act === 'approve' ? 'approved' : 'rejected' } });
    say('Updated'); route();
  } catch (err) { say(err.message, true); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.classList?.contains('card')) openItem(e.target.dataset.id);
});

route();
