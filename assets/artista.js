/* One Vision Tattoo — perfil de artista */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const raf = fn => requestAnimationFrame(fn);
  const NAME = document.body.dataset.artist;
  const pad = n => String(n).padStart(2, '0');

  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* Reloj de Monterrey */
  const fmt = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Monterrey' });
  const tick = () => $$('[data-clock]').forEach(el => el.textContent = fmt.format(new Date()));
  tick(); setInterval(tick, 15000);

  /* Titulares por palabra */
  $$('.split').forEach(el => {
    let i = 0;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) { f.append(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const sp = document.createElement('span'); sp.textContent = p; sp.style.setProperty('--i', i++);
          w.append(sp); f.append(w);
        });
        n.replaceWith(f);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
  });

  /* Reveal */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  $$('.rv,.split').forEach(el => io.observe(el));
  /* Las fotos con máscara (clip-path) se vigilan a través de su contenedor */
  const ioImg = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target._kids.forEach(k => k.classList.add('in')); ioImg.unobserve(e.target); } }), { threshold: .08 });
  $$('.rv-img').forEach(el => { const p = el.parentElement; (p._kids = p._kids || []).push(el); ioImg.observe(p); });

  /* Header + barra + CTA móvil */
  const hdr = $('#hdr'), bar = $('#bar'), mcta = $('#mcta');
  let lastY = scrollY, ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    hdr.classList.toggle('solid', y > 20);
    if (!document.body.classList.contains('lock')) {
      if (y > 640 && y > lastY + 6) hdr.classList.add('hide');
      else if (y < lastY - 6 || y < 640) hdr.classList.remove('hide');
    }
    lastY = y;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    mcta.classList.toggle('show', y > innerHeight * .7 && y < max - 500);
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; raf(onScroll); } }, { passive: true });
  onScroll();

  /* Navegación activa */
  const links = $$('#links a'), pill = $('#links .pill');
  const movePill = a => {
    links.forEach(l => l.removeAttribute('aria-current'));
    if (!a) { pill.style.opacity = 0; return; }
    a.setAttribute('aria-current', 'true');
    $$('#sheet .sh-nav a').forEach(l => l.classList.toggle('on', l.getAttribute('href') === a.getAttribute('href')));
    pill.style.opacity = 1; pill.style.width = a.offsetWidth + 'px'; pill.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) movePill(links.find(l => l.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -54% 0px' });
  ['top', 'sobre', 'trabajo', 'agenda'].forEach(id => { const el = document.getElementById(id); if (el) spy.observe(el); });

  /* Menú móvil */
  const burger = $('#burger'), sheet = $('#sheet');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    sheet.classList.toggle('open', open); sheet.setAttribute('aria-hidden', !open);
    document.body.classList.toggle('lock', open); hdr.classList.remove('hide');
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', sheet).forEach(a => a.addEventListener('click', () => setMenu(false)));
  let shY = null;
  sheet.addEventListener('touchstart', e => { shY = sheet.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  sheet.addEventListener('touchend', e => { if (shY !== null && e.changedTouches[0].clientY - shY > 90) setMenu(false); shY = null; }, { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* Toast */
  const toast = $('#toast'); let tt;
  const say = m => { toast.textContent = m; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 2400); };

  /* Compartir */
  const url = location.href.split('#')[0].split('?')[0];
  const shareText = `Conoce el trabajo de ${NAME} en One Vision Tattoo, Monterrey`;
  $$('[data-url]').forEach(el => { if (/^https?:/.test(url)) el.textContent = url.replace(/^https?:\/\//, '').replace(/index\.html$/, '').replace(/\/$/, ''); });
  const copyLink = async () => { try { await navigator.clipboard.writeText(url); say('Enlace copiado'); } catch { say('No se pudo copiar'); } };
  $$('[data-copylink]').forEach(b => b.addEventListener('click', copyLink));
  $$('[data-share]').forEach(b => b.addEventListener('click', async () => {
    setMenu(false);
    if (navigator.share) { try { await navigator.share({ title: document.title, text: shareText, url }); } catch { /* cancelado */ } }
    else copyLink();
  }));
  $$('[data-wa]').forEach(a => a.href = `https://wa.me/?text=${encodeURIComponent(shareText + ': ' + url)}`);

  /* Visor del portafolio */
  const works = $$('.work');
  const items = works.map(w => { const s = $('img', w).getAttribute('src'); return { s, l: s.replace('-600.webp', '-1400.webp') }; });
  const lb = $('#lb'), lbImg = $('#lbImg'), lbThumbs = $('#lbThumbs'), lbPick = $('#lbPick');
  let lbI = 0, lbReturn = null;
  const lbShow = i => {
    const n = items.length; lbI = (i + n) % n;
    lbImg.src = items[lbI].l;
    lbImg.alt = `Tatuaje de ${NAME}, foto ${lbI + 1} de ${n}`;
    lbImg.style.animation = 'none'; void lbImg.offsetWidth; lbImg.style.animation = '';
    $('#lbCount').textContent = `${pad(lbI + 1)} / ${pad(n)}`;
    const th = $$('button', lbThumbs);
    th.forEach((b, x) => b.setAttribute('aria-current', x === lbI));
    if (th[lbI]) th[lbI].scrollIntoView({ block: 'nearest', inline: 'center' });
    new Image().src = items[(lbI + 1) % n].l;
  };
  const openLb = (i, from) => {
    lbReturn = from;
    $('#lbTitle').innerHTML = `<em>${NAME}</em>`;
    $('#lbNo').textContent = 'Portafolio · One Vision Tattoo';
    $('.lb-foot .mono').textContent = 'Trabajo real de One Vision · ← → para navegar';
    lbPick.firstChild.textContent = `Quiero tatuarme con ${NAME} `;
    lbThumbs.innerHTML = items.map((it, x) => `<button type="button" aria-label="Ver foto ${x + 1}"><img src="${it.s}" alt=""></button>`).join('');
    $$('button', lbThumbs).forEach((b, x) => b.addEventListener('click', () => lbShow(x)));
    lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); document.body.classList.add('lock');
    lbShow(i);
    setTimeout(() => $('#lbX').focus(), 50);
  };
  const closeLb = () => {
    if (!lb.classList.contains('open')) return;
    lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); document.body.classList.remove('lock');
    if (lbReturn) lbReturn.focus({ preventScroll: true });
  };
  works.forEach((w, i) => w.addEventListener('click', () => openLb(i, w)));
  $('#lbX').addEventListener('click', closeLb);
  $('#lbPrev').addEventListener('click', () => lbShow(lbI - 1));
  $('#lbNext').addEventListener('click', () => lbShow(lbI + 1));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.id === 'lbStage') closeLb(); });
  addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowRight') lbShow(lbI + 1);
    if (e.key === 'ArrowLeft') lbShow(lbI - 1);
    if (e.key === 'Tab') {
      const f = $$('button', lb).filter(b => b.offsetParent), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
  let sx = null;
  $('#lbStage').addEventListener('pointerdown', e => { sx = e.clientX; });
  $('#lbStage').addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) lbShow(lbI + (dx < 0 ? 1 : -1)); });
  lbPick.addEventListener('click', () => { location.href = `../?artista=${encodeURIComponent(NAME)}#idea`; });
})();
