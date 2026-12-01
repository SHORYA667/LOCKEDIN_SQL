/* Shared helpers for LockedIn. All data lives in this browser's localStorage. */
const $ = s => document.querySelector(s);
const KEYS = { users: 'lockedin_users', session: 'lockedin_session', tasks: 'lockedin_tasks' };
const SESSION_MS = 2 * 60 * 60 * 1000; // sessions expire after 2 hours
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
};
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

async function hash(pw, salt) {
  const data = new TextEncoder().encode(salt + pw);
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381; for (const c of data) h = ((h << 5) + h + c) >>> 0; return 'f' + h; // fallback
}
function currentUser() {
  const s = store.get(KEYS.session, null);
  if (!s || s.exp < Date.now()) { localStorage.removeItem(KEYS.session); return null; }
  return store.get(KEYS.users, []).find(u => u.id === s.userId) || null;
}
function startSession(u) { store.set(KEYS.session, { userId: u.id, exp: Date.now() + SESSION_MS }); }
function flash(m) { sessionStorage.setItem('lockedin_flash', m); } // message shown after a page change

let tt;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2400); }
const f = sessionStorage.getItem('lockedin_flash');
if (f) { sessionStorage.removeItem('lockedin_flash'); addEventListener('DOMContentLoaded', () => toast(f)); }

/* 3D tilt on any .tilt element */
document.addEventListener('mousemove', e => {
  const el = e.target.closest && e.target.closest('.tilt');
  document.querySelectorAll('.tilt').forEach(x => { if (x !== el) x.style.transform = ''; });
  if (!el) return;
  const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  el.style.transform = `perspective(800px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateZ(8px)`;
});
