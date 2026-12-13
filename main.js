const clocks = document.querySelectorAll('.clock');
const sonomaTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});
function showTime() {
  const now = new Date();
  clocks.forEach((clock) => {
    clock.dateTime = now.toISOString();
    clock.textContent = sonomaTime.format(now);
  });
}
showTime();
setInterval(showTime, 30000);

// Keep section links useful for bookmarks and visitors without JavaScript.
// On the site, scroll and move focus without leaving a fragment in the URL.
function followSection(hash, instant = false) {
  const id = ['#process', '#features', '#week'].includes(hash) ? 'workflows' : hash.slice(1);
  const target = document.getElementById(id);
  if (!target) return false;
  if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start', behavior: instant ? 'instant' : 'auto' });
  return true;
}
function openAddress() {
  if (location.protocol === 'file:') return;
  const hash = location.hash;
  if (hash || location.search || location.pathname.endsWith('/index.html')) {
    history.replaceState(history.state, '', './');
  }
  if (hash) followSection(hash, true);
}
openAddress();
window.addEventListener('hashchange', openAddress);
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (followSection(link.hash)) e.preventDefault();
  });
});

// Mobile navigation
const masthead = document.querySelector('.masthead');
const menu = masthead.querySelector('.menu-button');
function setMenu(open) {
  masthead.classList.toggle('menu-open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menu.addEventListener('click', (e) => {
  const open = !masthead.classList.contains('menu-open');
  setMenu(open);
  if (open && e.detail === 0) masthead.querySelector('nav a').focus();
});
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('focusin', (e) => {
  if (!masthead.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && masthead.classList.contains('menu-open')) {
    setMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width:820px)').addEventListener('change', () => setMenu(false));
function updateHeader() {
  masthead.classList.toggle('is-stuck', scrollY > 4);
}
updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });

// On contact, the booking links take visitors straight to the form.
// Elsewhere, use the same fields in a native, keyboard-accessible dialog.
const dialog = document.querySelector('#demoModal');
const inquiry = document.querySelector('.inquiry');
const success = document.querySelector('.success');
document.querySelectorAll('[data-book]').forEach((link) => {
  link.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (dialog) {
      if (!dialog.showModal) return;
      e.preventDefault();
      dialog.showModal();
      dialog.scrollTop = 0;
    } else {
      e.preventDefault();
      const target = success.hidden ? inquiry : success;
      target.scrollIntoView({ block: 'center' });
      (target.querySelector('input[name="name"]') || target).focus({ preventScroll: true });
    }
  });
});
if (dialog) {
  dialog
    .querySelectorAll('[data-close]')
    .forEach((btn) => btn.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
}
inquiry.addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = inquiry.querySelector('button[type="submit"]');
  if (button.disabled) return;
  const error = inquiry.querySelector('.form-error');
  const title = button.querySelector('span');
  error.hidden = true;
  button.disabled = true;
  title.textContent = 'Sending…';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(inquiry.action, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new FormData(inquiry),
      signal: controller.signal,
    });
    if (!response.ok) throw Error('Form submission failed');
    inquiry.reset();
    inquiry.hidden = true;
    success.hidden = false;
    if (dialog) dialog.querySelector('.form-copy').hidden = true;
    if (!dialog || dialog.open) success.focus();
  } catch {
    error.hidden = false;
  } finally {
    clearTimeout(timeout);
    button.disabled = false;
    title.textContent = 'Request a meeting';
  }
});

// Reveal supporting sections when they come into view. Keep deep links and
// keyboard navigation immediate, even if an observer hasn't fired yet.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
if (!reducedMotion.matches && window.IntersectionObserver) {
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('enter');
      reveal.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.approach,.about .wrap,.closing .wrap').forEach((el) => reveal.observe(el));
}
