/* One Vision Tattoo — botón flotante de WhatsApp */
(() => {
  const fab = document.getElementById('waFab');
  if (!fab) return;
  const tip = document.getElementById('waTip'), btn = fab.querySelector('.wa-btn');
  const artist = document.body.dataset.artist;
  const NUM = '528129418924';
  const msg = artist
    ? `Hola One Vision, vi el perfil de ${artist} y quiero cotizar un tatuaje con él.`
    : 'Hola One Vision, quiero información para un tatuaje.';
  btn.href = `https://wa.me/${NUM}?text=${encodeURIComponent(msg)}`;

  /* Estado abierto / cerrado (usa el horario de agenda.js) */
  const paint = () => {
    const open = typeof window.OV_OPEN === 'function' ? window.OV_OPEN() : false;
    fab.classList.toggle('open', open);
    tip.querySelector('b').textContent = artist ? `¿Te late el estilo de ${artist}?` : '¿Tienes una idea?';
    tip.querySelector('span').textContent = open
      ? 'Estamos abiertos ahora. Escríbenos por WhatsApp y te orientamos.'
      : 'Déjanos tu mensaje por WhatsApp y te respondemos al abrir.';
  };
  paint(); setInterval(paint, 60000);

  /* Burbuja: una vez por visita */
  const KEY = 'ov-wa-tip';
  let seen = false;
  try { seen = sessionStorage.getItem(KEY) === '1'; } catch { /* sin almacenamiento */ }
  const show = () => {
    if (seen || document.body.classList.contains('lock')) return;
    seen = true; tip.classList.add('show');
    try { sessionStorage.setItem(KEY, '1'); } catch { /* nada */ }
    setTimeout(() => tip.classList.remove('show'), 9000);
  };
  const t = setTimeout(show, 9000);
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (max > 0 && scrollY / max > .35) { clearTimeout(t); show(); removeEventListener('scroll', onScroll); }
  };
  addEventListener('scroll', onScroll, { passive: true });
  tip.querySelector('.wa-tip-x').addEventListener('click', () => tip.classList.remove('show'));
  btn.addEventListener('click', () => tip.classList.remove('show'));
})();
