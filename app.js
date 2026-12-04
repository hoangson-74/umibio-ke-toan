// Khung chung: thanh menu, chuyển vai trò, điều hướng, ngăn kéo form, lưu dữ liệu.
import { MENUS } from './menus/registry.js';

const PREFIX = 'kt:';
const state = { role: localStorage.getItem(PREFIX + 'role') || 'admin' };

// Lưu dữ liệu tạm trên trình duyệt (localStorage). Sau này thay bằng máy chủ khi deploy.
function store(key, seed) {
  const k = PREFIX + 'data:' + key;
  return {
    get() {
      const raw = localStorage.getItem(k);
      if (raw) return JSON.parse(raw);
      const data = seed();
      localStorage.setItem(k, JSON.stringify(data));
      return data;
    },
    set(data) { localStorage.setItem(k, JSON.stringify(data)); },
  };
}

const $ = (s) => document.querySelector(s);
const allItems = () => MENUS.flatMap((g) => g.items);

const ctx = {
  get role() { return state.role; },
  store,
  esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  openDrawer(title, bodyHtml, footHtml = '') {
    const d = $('#drawer');
    d.innerHTML = `
      <div class="drawer-head"><h2>${title}</h2><button class="x" data-close>×</button></div>
      <div class="drawer-body">${bodyHtml}</div>
      ${footHtml ? `<div class="drawer-foot">${footHtml}</div>` : ''}`;
    d.classList.add('open');
    $('#drawerBackdrop').classList.add('open');
    d.querySelectorAll('[data-close]').forEach((b) => (b.onclick = ctx.closeDrawer));
    return d;
  },
  closeDrawer() {
    $('#drawer').classList.remove('open');
    $('#drawerBackdrop').classList.remove('open');
  },
  toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove('show'), 2200);
  },
  refresh: () => render(),
};

function currentId() {
  const id = location.hash.replace('#/', '').split('/')[0];
  return allItems().some((m) => m.id === id) ? id : allItems()[0].id;
}

function renderNav() {
  const active = currentId();
  $('#nav').innerHTML = MENUS.map((g) => `
    ${g.group ? `<div class="nav-group">${g.group}</div>` : ''}
    ${g.items.map((m) => {
      const n = m.count ? m.count(ctx) : 0;
      return `<a class="nav-item ${m.id === active ? 'active' : ''}" href="#/${m.id}">
        ${m.icon}<span>${m.title}</span>${n ? `<span class="count">${n}</span>` : ''}</a>`;
    }).join('')}`).join('');
}

function renderRole() {
  document.querySelectorAll('#roleSwitch button').forEach((b) => b.classList.toggle('on', b.dataset.role === state.role));
}

function render() {
  renderNav();
  renderRole();
  const menu = allItems().find((m) => m.id === currentId());
  menu.render($('#main'), ctx);
}

$('#roleSwitch').onclick = (e) => {
  const r = e.target.dataset.role;
  if (!r) return;
  state.role = r;
  localStorage.setItem(PREFIX + 'role', r);
  render();
};
$('#resetData').onclick = (e) => {
  e.preventDefault();
  Object.keys(localStorage).filter((k) => k.startsWith(PREFIX + 'data:')).forEach((k) => localStorage.removeItem(k));
  ctx.toast('Đã làm lại dữ liệu mẫu');
  render();
};
$('#drawerBackdrop').onclick = ctx.closeDrawer;
document.addEventListener('keydown', (e) => e.key === 'Escape' && ctx.closeDrawer());
window.addEventListener('hashchange', render);
render();
