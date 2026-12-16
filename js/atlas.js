// Hollow March overworld atlas: renders the world graph (data/world.json)
// and the faction register (data/factions.json). Settlements plot by their
// real-world coordinates; routes draw between them.
(async () => {
  const [world, factions, completion] = await Promise.all([
    fetch('data/world.json').then(r => r.json()),
    fetch('data/factions.json').then(r => r.json()),
    fetch('data/completion.json?t=' + Date.now()).then(r => r.ok ? r.json() : null).catch(() => null),
  ]);
  // District completion (tools/completion.py): grey until a district has
  // been built at all, then coloured by how far it has come.
  const done = Object.fromEntries((completion?.districts || []).map(d => [d.id, d]));
  const par = completion?.par ?? 80;
  const PART_NAMES = { quarter: 'faction quarter and landmark', style: 'faction architecture',
    workplaces: 'workplaces', residents: 'residents', lairs: 'creature lairs',
    roofs: 'roof check', verified: 'checked in the walk' };
  const colourOf = d => {
    if (!d || d.status === 'untouched') return '#6b6458';
    if (d.percent >= par) return '#c9a227';
    const t = Math.max(0, Math.min(1, d.percent / par));
    const mix = (a, b) => Math.round(a + (b - a) * t);
    return `rgb(${mix(104, 196)},${mix(58, 104)},${mix(40, 48)})`; // copper, deepening toward par
  };

  // --- faction cards ---
  const box = document.getElementById('factions');
  document.getElementById('faction-count').textContent = '';
  const byId = Object.fromEntries(factions.factions.map(f => [f.id, f]));
  function card(f) {
    const el = document.createElement('article');
    el.className = 'card';
    const home = f.settlement
      ? `<p class="home">Home: <strong>${f.settlement.inWorldName}</strong></p><p>Leader: ${f.leader}</p>`
      : '<p>Home: not yet assigned</p>';
    el.innerHTML = `<div class="meta">${f.canonRegion} · tier ${f.tier}</div>
      <h3>${f.name}</h3>${f.formerly ? `<p>Formerly ${f.formerly}</p>` : ''}
      <p><em>${f.opening}</em></p>${home}
      ${f.thread && byId[f.thread] ? `<p>Thread: ${byId[f.thread].name}</p>` : ''}`;
    return el;
  }
  const TIERS = { 1: 'Tier I — where the march begins', 2: 'Tier II — roads, harbours, abbeys',
                  3: 'Tier III — the hard country', 4: 'Tier IV — the end of the road' };
  function render(list) {
    const out = [];
    for (const t of [1, 2, 3, 4]) {
      const group = list.filter(f => f.tier === t)
        .sort((a, b) => a.canonRegion.localeCompare(b.canonRegion) || a.name.localeCompare(b.name));
      if (!group.length) continue;
      const h = document.createElement('h3');
      h.className = 'tier-head';
      h.textContent = `${TIERS[t]} · ${group.length} factions`;
      out.push(h, ...group.map(card));
    }
    box.replaceChildren(...out);
  }
  render(factions.factions);
  document.getElementById('filter').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    render(factions.factions.filter(f =>
      (f.name + ' ' + f.canonRegion + ' ' + f.formerly).toLowerCase().includes(q)));
  });

  // --- world graph map (equirectangular over settlement extent) ---
  const cv = document.getElementById('map'), ctx = cv.getContext('2d');
  const S = world.settlements || [], R = world.routes || [];
  ctx.strokeStyle = '#2c2519';
  for (let i = 1; i < 12; i++) {
    ctx.beginPath(); ctx.moveTo(cv.width * i / 12, 0); ctx.lineTo(cv.width * i / 12, cv.height); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, cv.height * i / 12); ctx.lineTo(cv.width, cv.height * i / 12); ctx.stroke();
  }
  if (!S.length) {
    ctx.fillStyle = '#a99a7d'; ctx.font = '20px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('The march is being surveyed — first settlements land region by region.', cv.width / 2, cv.height / 2);
    return;
  }
  const lons = S.map(s => s.lon), lats = S.map(s => s.lat);
  const pad = 0.15, x0 = Math.min(...lons), x1 = Math.max(...lons), y0 = Math.min(...lats), y1 = Math.max(...lats);
  const px = s => [cv.width * (pad + (1 - 2 * pad) * (s.lon - x0) / ((x1 - x0) || 1)),
                   cv.height * (1 - pad - (1 - 2 * pad) * (s.lat - y0) / ((y1 - y0) || 1))];
  const pos = Object.fromEntries(S.map(s => [s.id, px(s)]));
  const show = { status: 'all', min: 0 };
  const visible = st => {
    const d = done[st.id];
    const status = d?.status || 'untouched';
    if (show.status !== 'all' && status !== show.status) return false;
    return (d?.percent ?? 0) >= show.min;
  };
  function draw() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = '#2c2519'; ctx.lineWidth = 1;
    for (let i = 1; i < 12; i++) {
      ctx.beginPath(); ctx.moveTo(cv.width * i / 12, 0); ctx.lineTo(cv.width * i / 12, cv.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, cv.height * i / 12); ctx.lineTo(cv.width, cv.height * i / 12); ctx.stroke();
    }
    ctx.lineWidth = 1.6;
    for (const r of R) {
      if (!pos[r.from] || !pos[r.to]) continue;
      const a = S.find(x => x.id === r.from), b = S.find(x => x.id === r.to);
      ctx.strokeStyle = a && b && visible(a) && visible(b) ? '#7a6a3e' : '#2c2519';
      ctx.beginPath(); ctx.moveTo(...pos[r.from]); ctx.lineTo(...pos[r.to]); ctx.stroke();
    }
    ctx.font = '13px Georgia'; ctx.textAlign = 'left';
    // labels step down past any label already drawn, so districts that
    // share a town (or sit close) stay readable
    const placed = [];
    for (const st of S) {
      if (!visible(st)) continue;
      const [x, y] = pos[st.id];
      const d = done[st.id];
      ctx.fillStyle = colourOf(d); ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill();
      const text = `${st.inWorldName} · ${d ? d.percent : 0}%`;
      const w = ctx.measureText(text).width;
      // try right, above-right, left, above-left, below; a label with no
      // free spot is left off (click the dot for its card)
      const spots = [[10, 4], [10, -9], [-10 - w, 4], [-10 - w, -9], [10, 18], [-10 - w, 18]];
      const free = spots.map(([dx, dy]) => ({ x0: x + dx, x1: x + dx + w, y0: y + dy - 11, y1: y + dy + 3 }))
        .find(r => !placed.some(q => r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0));
      if (!free) continue;
      placed.push(free);
      ctx.fillStyle = d && d.status !== 'untouched' ? '#e8ddc9' : '#a99a7d';
      ctx.fillText(text, free.x0, free.y1 - 3);
    }
  }
  draw();
  const statusSel = document.getElementById('status-filter');
  const minRange = document.getElementById('min-filter');
  const minOut = document.getElementById('min-out');
  if (statusSel) statusSel.addEventListener('change', () => { show.status = statusSel.value; draw(); });
  if (minRange) minRange.addEventListener('input', () => {
    show.min = +minRange.value; minOut.textContent = minRange.value + '%'; draw();
  });
  const overall = document.getElementById('overall');
  if (overall && completion) {
    const n = completion.districts.length;
    const c = s => completion.districts.filter(d => d.status === s).length;
    overall.textContent = `March complete: ${completion.overall}% · ${c('par')} of ${n} districts up to par, `
      + `${c('in-progress')} in progress, ${c('untouched')} untouched`;
  }
  cv.addEventListener('click', e => {
    const rect = cv.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * cv.width / rect.width;
    const my = (e.clientY - rect.top) * cv.height / rect.height;
    const hit = S.find(s => visible(s) && Math.hypot(pos[s.id][0] - mx, pos[s.id][1] - my) < 14);
    const d = document.getElementById('detail');
    if (!hit) { d.hidden = true; return; }
    d.hidden = false;
    d.innerHTML = `<h3>${hit.inWorldName}</h3><p>${hit.summary || ''}</p>
      <p>
      Faction: ${byId[hit.factionId]?.name || hit.factionId} · Tier: ${hit.tier}</p>
      <p>Retained: ${(hit.retained || []).join(', ')}</p>
      ${(() => { const d = done[hit.id]; if (!d) return '';
        const left = d.todo.map(k => PART_NAMES[k] || k);
        return `<p><strong>${d.percent}% complete</strong>${d.region ? ` · <a href="walk.html?r=${d.region}">walk it</a>` : ''}</p>`
          + (d.region ? (left.length ? `<p>Still to do: ${left.join(', ')}</p>` : '<p>Up to par.</p>')
                      : '<p>No walk region yet.</p>'); })()}`;
  });
})();
