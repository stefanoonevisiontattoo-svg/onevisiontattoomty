/* =========================================================
   One Vision Tattoo — Agenda en vivo + Sin cita
   ---------------------------------------------------------
   EDITA AQUÍ el horario del estudio y los artistas.
   La disponibilidad es una SIMULACIÓN: se genera igual para
   todos los visitantes (mismo día = mismos huecos) y se
   actualiza con la hora real de Monterrey. Para que sea real,
   se puede conectar después a Google Calendar o Calendly.
   ========================================================= */
window.OV_AGENDA = {
  tz: 'America/Monterrey',
  // 0 = domingo … 6 = sábado. [abre, cierra] en horas 24h; null = cerrado
  hours: { 0: null, 1: [13, 20], 2: [13, 20], 3: [13, 20], 4: [13, 20], 5: [13, 20], 6: [13, 20] },  // horario oficial (Bing): Lun–Sáb 1–8 p. m., Dom cerrado
  slot: 2,          // horas por bloque de sesión
  days: 14,         // días que se muestran
  artists: [
    { name: 'Jordan', slug: 'jordan', img: 'assets/jordan-sofa-700.jpg', spec: 'Blackwork · Black & grey', load: .5 },
    { name: 'Low', slug: 'low', img: 'assets/low-700.jpg', spec: 'Black & grey · Lettering', load: .45 },
    { name: 'Javy', slug: 'javy', img: 'assets/javy-700.jpg', spec: 'Black & grey · Realismo', load: .55 }
  ]
};

(() => {
  const C = window.OV_AGENDA;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const pad = n => String(n).padStart(2, '0');
  const hh = h => `${pad(h)}:00`;
  const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const DOWL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MON = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const MONL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  /* Hora actual en Monterrey */
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: C.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  const now = () => {
    const p = Object.fromEntries(fmt.formatToParts(new Date()).map(x => [x.type, x.value]));
    const y = +p.year, m = +p.month, d = +p.day, h = (+p.hour) % 24, min = +p.minute;
    return { y, m, d, h, min, dow: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
  };
  const dayList = n => Array.from({ length: C.days }, (_, i) => {
    const dt = new Date(Date.UTC(n.y, n.m - 1, n.d + i));
    return { i, key: dt.toISOString().slice(0, 10), dow: dt.getUTCDay(), d: dt.getUTCDate(), m: dt.getUTCMonth(), y: dt.getUTCFullYear(), hours: C.hours[dt.getUTCDay()] };
  });

  /* Generador determinista: mismo día y artista = misma disponibilidad */
  const hash = str => { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rnd = seed => { let t = seed + 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const isBusy = (a, day, h) => rnd(hash(`${a.name}|${day.key}|${h}`)) < a.load + (day.dow === 5 || day.dow === 6 ? .15 : 0);
  const starts = day => { if (!day.hours) return []; const [o, c] = day.hours; const r = []; for (let h = o; h < c; h += C.slot) r.push(h); return r; };
  const fin = (day, h) => Math.min(h + C.slot, day.hours[1]);   // el último bloque puede ser más corto
  const slotState = (a, day, h, n) => {
    if (day.i === 0 && fin(day, h) <= n.h) return 'past';
    if (isBusy(a, day, h)) return 'busy';
    if (day.i === 0 && h <= n.h) return 'now';           // bloque en curso libre = walk-in ahora
    return 'free';
  };

  /* Estado del estudio */
  const studio = n => {
    const today = C.hours[n.dow];
    const open = !!today && n.h >= today[0] && n.h < today[1];
    let next = '';
    if (!open) {
      if (today && n.h < today[0]) next = `hoy a las ${hh(today[0])}`;
      else for (let i = 1; i <= 7; i++) { const dw = (n.dow + i) % 7, hs = C.hours[dw]; if (hs) { next = `${i === 1 ? 'mañana' : 'el ' + DOWL[dw]} a las ${hh(hs[0])}`; break; } }
    }
    return { open, today, next, closeAt: today ? hh(today[1]) : '' };
  };
  const weekText = () => {
    const groups = []; let cur = null;
    [1, 2, 3, 4, 5, 6, 0].forEach(d => {
      const v = C.hours[d] ? C.hours[d].join('-') : 'x';
      if (cur && cur.v === v) cur.to = d; else groups.push(cur = { v, from: d, to: d });
    });
    return groups.map(g => `${DOW[g.from]}${g.from !== g.to ? '–' + DOW[g.to] : ''} ${g.v === 'x' ? 'cerrado' : g.v.split('-').map(Number).map(hh).join('–')}`).join(' · ');
  };
  const artistNow = (a, n) => {
    const s = studio(n); if (!s.open) return 'off';
    const day = dayList(n)[0]; const st = starts(day).filter(h => h <= n.h && n.h < fin(day, h))[0];
    return st === undefined ? 'off' : (isBusy(a, day, st) ? 'busy' : 'free');
  };
  const NOWTXT = { free: 'Disponible ahora', busy: 'Tatuando ahora', off: 'Fuera de horario' };

  /* Textos sueltos: [data-open-status] y [data-hours] */
  const paintStatus = () => {
    const n = now(), s = studio(n);
    $$('[data-open-status]').forEach(el => {
      el.innerHTML = s.open ? `<i class="dot free"></i>Abierto · walk-ins hasta ${s.closeAt}` : `<i class="dot busy"></i>Cerrado · abrimos ${s.next}`;
    });
    $$('[data-hours]').forEach(el => el.textContent = weekText());
  };

  /* ---------- Componente: agenda ---------- */
  function Agenda(root) {
    const base = root.dataset.base || '';
    const fixed = root.dataset.artist;
    const list = fixed ? C.artists.filter(a => a.name === fixed) : C.artists;
    let A = list[0], sel = 0, pick = null;

    root.innerHTML = `
      <div class="ag-panel">
        ${list.length > 1 ? `<div class="ag-tabs" role="group" aria-label="Elige artista">${list.map(a => `<button type="button" class="ag-tab" data-a="${a.name}" aria-pressed="false"><img src="${base}${a.img}" alt=""><span>${a.name}</span><i class="dot"></i></button>`).join('')}</div>` : ''}
        <div class="ag-head">
          <div><span class="mono ag-month"></span><h3 class="ag-title"></h3></div>
          <div class="ag-nav"><button type="button" data-dir="-1" aria-label="Días anteriores">←</button><button type="button" data-dir="1" aria-label="Días siguientes">→</button></div>
        </div>
        <div class="ag-days" aria-label="Días"></div>
        <div class="ag-slots" aria-live="polite"></div>
        <div class="ag-legend mono"><span><i class="dot free"></i>Disponible</span><span><i class="dot busy"></i>Ocupado</span><span><i class="dot now"></i>Walk-in ahora</span><span>Bloques de hasta ${C.slot} h</span></div>
      </div>
      <aside class="ag-side">
        <div class="ag-now">
          <span class="mono ag-k">Ahora en Monterrey</span>
          <div class="ag-clock"></div>
          <span class="ag-status"></span>
          <ul class="ag-list"></ul>
        </div>
        <div class="ag-pick empty">
          <span class="mono ag-k">Tu horario</span>
          <div class="who"><img alt=""><div><b></b><span class="mono"></span></div></div>
          <div class="when">Elige un día y un horario</div>
          <button type="button" class="btn ink ag-go" disabled>Apartar y armar mi ficha <span class="i" aria-hidden="true">→</span></button>
          <p class="ag-note">Simulación de disponibilidad. Confirmamos tu horario por mensaje.</p>
        </div>
      </aside>`;
    root.classList.add('agenda');

    const daysEl = $('.ag-days', root), slotsEl = $('.ag-slots', root);
    const label = (day, h) => `${DOW[day.dow]} ${day.d} ${MON[day.m]} · ${hh(h)}–${hh(fin(day, h))}`;

    const renderTabs = n => $$('.ag-tab', root).forEach(t => {
      t.setAttribute('aria-pressed', t.dataset.a === A.name);
      $('.dot', t).className = 'dot ' + artistNow(C.artists.find(a => a.name === t.dataset.a), n);
    });
    const renderDays = n => {
      const days = dayList(n);
      daysEl.innerHTML = days.map(day => {
        const st = starts(day).map(h => slotState(A, day, h, n));
        const free = st.filter(x => x === 'free' || x === 'now').length;
        return `<button type="button" class="ag-day${day.hours ? '' : ' closed'}" data-i="${day.i}" aria-pressed="${day.i === sel}" aria-label="${DOWL[day.dow]} ${day.d} de ${MONL[day.m]}: ${day.hours ? free + ' horarios libres' : 'cerrado'}">
          <span class="wd mono">${day.i === 0 ? 'Hoy' : day.i === 1 ? 'Mañana' : DOW[day.dow]}</span><b>${day.d}</b>
          ${day.hours ? `<span class="meter">${st.map(x => `<i class="${x === 'free' || x === 'now' ? 'on' : ''}"></i>`).join('')}</span>` : '<span class="mono cl">Cerrado</span>'}
        </button>`;
      }).join('');
      $$('.ag-day', daysEl).forEach(b => b.addEventListener('click', () => { sel = +b.dataset.i; pick = null; render(); }));
    };
    const renderSlots = n => {
      const day = dayList(n)[sel];
      $('.ag-month', root).textContent = `${MONL[day.m]} ${day.y}`;
      $('.ag-title', root).innerHTML = `${day.i === 0 ? 'Hoy, ' : day.i === 1 ? 'Mañana, ' : ''}${DOWL[day.dow]} <em>${day.d}</em>`;
      if (!day.hours) { slotsEl.innerHTML = `<div class="ag-empty"><b>Estudio cerrado</b><span>Elige otro día para ver la agenda de ${A.name}.</span></div>`; return; }
      const items = starts(day).map(h => ({ h, s: slotState(A, day, h, n) }));
      slotsEl.innerHTML = items.map(({ h, s }) => {
        const on = pick && pick.key === day.key && pick.h === h && pick.a === A.name;
        const txt = { free: 'Disponible', busy: 'Ocupado', past: 'Ya pasó', now: 'Walk-in ahora' }[s];
        const ok = s === 'free' || s === 'now';
        return `<button type="button" class="slot ${s}" data-h="${h}" ${ok ? '' : 'disabled'} aria-pressed="${!!on}">
          <span class="t">${hh(h)}<small> – ${hh(fin(day, h))}</small></span>
          <span class="s"><i class="dot ${s === 'past' ? 'off' : s}"></i>${txt}</span>
        </button>`;
      }).join('');
      if (!items.some(x => x.s === 'free' || x.s === 'now')) slotsEl.insertAdjacentHTML('beforeend', `<div class="ag-empty"><b>Día lleno para ${A.name}</b><span>Prueba otro día o con otro artista.</span></div>`);
      $$('.slot:not([disabled])', slotsEl).forEach(b => b.addEventListener('click', () => {
        const h = +b.dataset.h; pick = { a: A.name, key: day.key, h, text: label(day, h), img: A.img, spec: A.spec, walk: b.classList.contains('now') };
        render();
      }));
    };
    const renderSide = n => {
      const s = studio(n);
      $('.ag-clock', root).innerHTML = `${pad(n.h)}:${pad(n.min)}<small class="mono"> MTY</small>`;
      const stEl = $('.ag-status', root);
      stEl.className = 'ag-status mono' + (s.open ? '' : ' closed');
      stEl.innerHTML = s.open ? `<i class="dot free"></i>Abierto · cierra ${s.closeAt}` : `<i class="dot busy"></i>Cerrado · abre ${s.next}`;
      $('.ag-list', root).innerHTML = C.artists.filter(a => !fixed || a.name === fixed).map(a => { const x = artistNow(a, n); return `<li><b>${a.name}</b><span class="mono"><i class="dot ${x}"></i>${NOWTXT[x]}</span></li>`; }).join('');
      const pk = $('.ag-pick', root), go = $('.ag-go', root);
      pk.classList.toggle('empty', !pick);
      go.disabled = !pick;
      if (pick) {
        $('.who img', pk).src = base + pick.img;
        $('.who b', pk).textContent = pick.a;
        $('.who .mono', pk).textContent = pick.spec;
        $('.when', pk).innerHTML = `${pick.text}${pick.walk ? '<small class="mono">Puedes llegar ahora mismo</small>' : ''}`;
      } else $('.when', pk).textContent = 'Elige un día y un horario';
    };
    const render = () => { const n = now(); renderTabs(n); renderDays(n); renderSlots(n); renderSide(n); };
    /* Abre en el primer día que tenga horarios libres */
    const firstFree = () => { const n = now(); const i = dayList(n).findIndex(day => starts(day).some(h => ['free', 'now'].includes(slotState(A, day, h, n)))); return i < 0 ? 0 : i; };
    const showDay = () => { const b = $(`.ag-day[data-i="${sel}"]`, daysEl); if (b) daysEl.scrollTo({ left: Math.max(0, b.offsetLeft - daysEl.offsetLeft - 4), behavior: 'smooth' }); };
    sel = firstFree();

    $$('.ag-tab', root).forEach(t => t.addEventListener('click', () => { A = C.artists.find(a => a.name === t.dataset.a); pick = null; sel = firstFree(); render(); showDay(); }));
    $$('.ag-nav button', root).forEach(b => b.addEventListener('click', () => {
      const step = daysEl.clientWidth * .9 * +b.dataset.dir; daysEl.scrollBy({ left: step, behavior: 'smooth' });
    }));
    $('.ag-go', root).addEventListener('click', () => {
      if (!pick) return;
      const ev = new CustomEvent('agenda:pick', { bubbles: true, cancelable: true, detail: { artist: pick.a, label: pick.text } });
      if (root.dispatchEvent(ev) && root.dataset.link) {
        location.href = `${root.dataset.link}?artista=${encodeURIComponent(pick.a)}&fecha=${encodeURIComponent(pick.text)}#idea`;
      }
    });
    root._select = name => { const a = C.artists.find(x => x.name === name); if (a && list.includes(a)) { A = a; pick = null; sel = firstFree(); render(); showDay(); } };
    render();
    setInterval(render, 30000);
  }

  /* ---------- Componente: sin cita ---------- */
  function Walkin(root) {
    const paint = () => {
      const n = now(), s = studio(n), day = dayList(n)[0];
      const left = s.today ? C.artists.reduce((acc, a) => acc + starts(day).filter(h => ['free', 'now'].includes(slotState(a, day, h, n))).length, 0) : 0;
      const freeNow = C.artists.filter(a => artistNow(a, n) === 'free').map(a => a.name);
      $('[data-wk-status]', root).innerHTML = s.open ? `<i class="dot free"></i>Abierto ahora` : `<i class="dot busy"></i>Cerrado ahora`;
      $('[data-wk-big]', root).innerHTML = s.open
        ? (freeNow.length ? `${freeNow.join(' y ').replace(/ y (?=.* y )/g, ', ')} ${freeNow.length > 1 ? 'pueden' : 'puede'} recibirte <em>ahora.</em>` : `Todos tatuando, pero hay <em>${left} ${left === 1 ? 'espacio' : 'espacios'}</em> más tarde.`)
        : `Abrimos <em>${s.next}.</em>`;
      $('[data-wk-left]', root).textContent = s.today ? `${left} ${left === 1 ? 'espacio libre' : 'espacios libres'} hoy` : 'Hoy cerrado';
      $('[data-wk-hours]', root).textContent = weekText();
    };
    paint(); setInterval(paint, 30000);
  }

  window.OV_OPEN = () => studio(now()).open;
  paintStatus(); setInterval(paintStatus, 30000);
  $$('[data-agenda]').forEach(Agenda);
  $$('[data-walkin]').forEach(Walkin);
})();
