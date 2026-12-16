// Proposed residents (data/new-characters.json), grouped by district, each
// with its Codex brief one click away.
(async () => {
  const data = await fetch('data/new-characters.json?v=1').then(r => r.json());
  const box = document.getElementById('people');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const briefs = {};
  async function briefOf(c) {
    if (!briefs[c.id]) briefs[c.id] = fetch(c.brief + '?v=1').then(r => r.ok ? r.text() : 'Brief not found.');
    return briefs[c.id];
  }
  function render(q = '') {
    const groups = {};
    for (const c of data.characters) {
      const d = data.districts[c.faction] || {};
      const hay = `${c.name} ${c.role} ${d.faction} ${d.region} ${c.look}`.toLowerCase();
      if (q && !hay.includes(q)) continue;
      (groups[c.faction] = groups[c.faction] || []).push(c);
    }
    box.replaceChildren(...Object.entries(groups).map(([fid, list]) => {
      const d = data.districts[fid] || {};
      const sec = document.createElement('section');
      sec.className = 'district';
      sec.innerHTML = `<h2>${esc(d.faction || fid)}</h2>
        <p class="about">${esc(d.region || '')} · ${list.length} proposed ·
        <a href="walk.html?r=${esc(d.walkRegion)}">walk the district</a></p>`;
      const grid = document.createElement('div');
      grid.className = 'grid';
      for (const c of list) {
        const el = document.createElement('article');
        el.className = 'person';
        el.innerHTML = `<h3>${esc(c.name)}<span class="status">${esc(c.status)}</span></h3>
          <div class="meta">${esc(c.role)} · works at the ${esc(c.workplace.replace(/_/g, ' '))}</div>
          <p>${esc(c.look)}.</p><p><em>${esc(c.story)}</em></p>
          <details><summary>Codex brief</summary><pre>Loading…</pre></details>`;
        const det = el.querySelector('details');
        det.addEventListener('toggle', async () => {
          if (det.open) det.querySelector('pre').textContent = await briefOf(c);
        });
        grid.append(el);
      }
      sec.append(grid);
      return sec;
    }));
  }
  render();
  document.getElementById('filter').addEventListener('input', e => render(e.target.value.toLowerCase()));
})();
