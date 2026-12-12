// Tech X interactions
const menuToggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');
menuToggle.addEventListener('click', () => nav.classList.toggle('open'));
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => nav.classList.remove('open')));
document.getElementById('year').textContent = new Date().getFullYear();
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
// Update these two links to your own Tech X social pages when ready.
const facebookUrl = '';
const messengerUrl = '';
if (facebookUrl) document.getElementById('facebook').href = facebookUrl;
if (messengerUrl) document.getElementById('messenger').href = messengerUrl;

// Keep catalogue admin entry visible on mobile and configure social contact destinations.
const adminNav = document.querySelector('#nav a[href="admin.html"]');
if (adminNav) adminNav.addEventListener('click', () => nav.classList.remove('open'));
