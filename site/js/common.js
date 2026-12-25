// Shared behaviour: header, menu, night/paper theme, search.
const root = document.documentElement, top_ = document.getElementById('top');
const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];

const solid = () => top_.classList.toggle('solid', scrollY > 24 || !$('.hero'));
addEventListener('scroll', solid, { passive: true }); solid();

$('[data-menu]')?.addEventListener('click', e => { const on = top_.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', on); });

$('[data-theme-toggle]')?.addEventListener('click', () => {
  const t = root.dataset.theme === 'light' ? 'dark' : 'light'; root.dataset.theme = t; try { localStorage.setItem('theme', t); } catch {}
  $('meta[name=theme-color]').content = t === 'light' ? '#f4eee1' : '#04050f'; dispatchEvent(new CustomEvent('themechange', { detail: t }));
});

// Search opens on "/" or a click. Its index and code load only when first used.
let finder; const open = async () => { finder ||= import(new URL('./search.js', import.meta.url)); (await finder).open(); };
$('[data-find]')?.addEventListener('click', open);
addEventListener('keydown', e => { if ((e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName) || (e.key === 'k' && (e.metaKey || e.ctrlKey)))) { e.preventDefault(); open(); } if (e.key === 'Escape') { top_.classList.remove('open'); $('[data-menu]')?.setAttribute('aria-expanded', 'false'); } });
