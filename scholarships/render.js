/* Scholarship tracker renderer. Loaded live from GitHub by index.html, so UI changes need no Netlify deploy. */
(function(){
const css = `
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:20px 0}
.card{background:var(--card);border-radius:14px;padding:16px}.n{font-size:2rem;font-weight:700}.l{color:var(--mu);font-size:.8rem}
h2{font-size:1.1rem;margin:28px 0 10px}h3{font-size:.95rem;margin:16px 0 8px;color:var(--mu);text-transform:uppercase;letter-spacing:.05em}
table{width:100%;border-collapse:collapse;font-size:.88rem}td,th{padding:8px;border-bottom:1px solid #334155;text-align:left;vertical-align:top}
th{color:var(--mu);font-weight:500;position:sticky;top:0;background:var(--card)}
.tag{font-size:.72rem;padding:2px 8px;border-radius:9px;background:#334155;white-space:nowrap;display:inline-block}
.tag.pos{background:#14532d;color:#86efac}.tag.rej{background:#7f1d1d;color:#fecaca}
.tag.bounce{background:#7c2d12;color:#fed7aa}.tag.wait{background:#78350f;color:#fde68a}
.tag.closed{background:#334155;color:#94a3b8}.tag.review{background:#4c1d95;color:#ddd6fe}
.tag.mail{background:#1e3a5f;color:#7dd3fc}.tag.skip{background:#1f2937;color:#9ca3af}
ul{padding:0;list-style:none;margin:0}
li.p{background:var(--card);border-left:4px solid var(--a);border-radius:8px;padding:12px;margin-bottom:8px}
li.pos{border-left-color:var(--g)}li.wait{border-left-color:var(--y)}li.soon{border-left-color:var(--r);box-shadow:0 0 0 1px #f8717188}
li.closed{border-left-color:#64748b;opacity:.8}
.due{display:inline-block;margin-top:6px;font-size:.8rem;padding:2px 8px;border-radius:9px;background:#fbbf2433;color:#fde68a}
li.soon .due{background:#f8717133;color:#fecaca}
.need{margin-top:6px;color:#fde68a;font-size:.85rem}
.filters{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin:0 0 10px}
.filters input,.filters select{background:#0f172a;color:var(--tx);border:1px solid #334155;border-radius:8px;padding:6px 8px;font:inherit}
a{color:var(--a)}
.note{color:var(--mu);font-size:.85rem;margin-top:4px}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
document.querySelector('main').innerHTML = `
<h1>Hammad Rehman · Scholarship &amp; PhD Tracker</h1>
<div class="mu" id="upd">Loading…</div>
<div class="grid" id="cards"></div>
<h2>Upcoming deadlines</h2>
<div id="upcoming"></div>
<h2>Positive replies</h2>
<div id="pos"></div>
<h2>Waiting on Hammad / portal</h2>
<div id="waiting"></div>
<h2>All schemes</h2>
<div class="filters">
  <label>Search <input id="q" type="search" placeholder="University, supervisor, project…"></label>
  <label>Status <select id="status"><option value="all">All</option></select></label>
  <label>How applied <select id="method">
    <option value="all">All</option>
    <option value="email enquiry">Email enquiry</option>
    <option value="formal email application">Formal email application</option>
    <option value="portal">Portal</option>
    <option value="skipped">Skipped</option>
  </select></label>
  <label>Country <select id="country"><option value="all">All</option></select></label>
</div>
<div class="card" style="overflow-x:auto;max-height:70vh">
  <table>
    <thead><tr>
      <th>University</th><th>Scheme / project</th><th>Supervisor</th><th>Country</th>
      <th>How</th><th>Contacted</th><th>Deadline</th><th>Status</th><th>Link</th>
    </tr></thead>
    <tbody id="rows"></tbody>
  </table>
</div>
<p class="mu" id="src" style="margin-top:16px"></p>`;

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uk = iso => {
  if(!iso) return '';
  const d = new Date(iso);
  if(Number.isNaN(d.getTime())) return esc(iso);
  return d.toLocaleString('en-GB',{timeZone:'Europe/London',dateStyle:'medium',timeStyle:'short'}) + ' UK time';
};
const ukd = iso => {
  if(!iso) return '';
  const d = new Date(iso);
  if(Number.isNaN(d.getTime())) return esc(iso);
  return d.toLocaleString('en-GB',{timeZone:'Europe/London',weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}) + ' UK';
};
const day = iso => {
  if(!iso) return '—';
  const d = new Date(iso.length===10 ? iso+'T12:00:00+00:00' : iso);
  if(Number.isNaN(d.getTime())) return esc(iso);
  return d.toLocaleDateString('en-GB',{timeZone:'Europe/London',day:'numeric',month:'short',year:'numeric'});
};
const left = iso => {
  if(!iso) return '';
  const ms = new Date(iso) - Date.now();
  if(Number.isNaN(ms)) return '';
  if(ms < 0) return 'date passed';
  const h = Math.round(ms/36e5);
  return h < 48 ? h+'h left' : Math.round(h/24)+' days left';
};
const tagClass = status => {
  if(status==='reply positive') return 'pos';
  if(status==='reply rejected') return 'rej';
  if(status==='bounced or delivery failed') return 'bounce';
  if(status==='portal pending (needs Hammad)') return 'wait';
  if(status==='closed or deadline passed') return 'closed';
  if(status==='under review') return 'review';
  if(status==='skipped') return 'skip';
  return 'mail';
};
const RAW = 'https://raw.githubusercontent.com/HammadRehmanAwan/job-tracker-data/main/scholarships/data.json';
const load = () => fetch(RAW+'?t='+Date.now(),{cache:'no-store'})
  .then(r=>{if(!r.ok) throw r.status; return r.json();})
  .catch(()=>fetch('data.json',{cache:'no-store'}).then(r=>r.json()))
  .then(draw)
  .catch(e=>{document.getElementById('upd').textContent='Could not load data: '+e;});

function cardItem(it, cls){
  const soon = it.deadline_at && (new Date(it.deadline_at)-Date.now()) < 48*36e5 && new Date(it.deadline_at) > Date.now();
  const overdue = it.deadline_at && new Date(it.deadline_at) < Date.now() && !it.open_ended;
  const due = it.open_ended
    ? `<span class="due">Open / rolling</span>`
    : (it.deadline_at
        ? `<span class="due">${overdue?'Deadline passed · ':''}${ukd(it.deadline_at)}${overdue?'':' · '+left(it.deadline_at)}</span>`
        : (it.deadline ? `<span class="due">${esc(it.deadline)}</span>` : ''));
  return `<li class="p ${cls}${soon?' soon':''}${it.status==='closed or deadline passed'?' closed':''}">
    <span class="tag ${tagClass(it.status)}" style="float:right">${esc(it.status)}</span>
    <b>${esc(it.university)}</b>
    ${it.supervisor?`<div class="mu">${esc(it.supervisor)}</div>`:''}
    <div>${esc(it.title)}</div>
    ${due}
    ${it.needs_hammad && !(it.needs_hammad||'').toLowerCase().startsWith('deadline passed')?`<div class="need">${esc(it.needs_hammad)}</div>`:''}
    ${it.reply_summary?`<div class="note">${esc(it.reply_summary)}</div>`:''}
    ${it.url?`<div><a href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">Public listing</a></div>`:''}
  </li>`;
}

function draw(s){
  document.getElementById('upd').textContent = 'Last updated '+uk(s.updated_at)+' · logs '+esc(s.log_first)+' to '+esc(s.log_last)+' ('+(s.log_count||'')+')';
  const c = s.counts||{};
  const cards = [
    ['Schemes tracked', c.total],
    ['Emailed', c.emailed],
    ['Positive replies', c.positive_replies],
    ['Rejections', c.rejections],
    ['Delivery failures', c.delivery_failures],
    ['Upcoming deadlines', c.upcoming_deadlines],
    ['Waiting on Hammad', c.waiting_on_hammad],
    ['No reply yet', c.no_reply],
    ['Under review', c.under_review],
    ['Closed / deadline passed', c.closed],
    ['Skipped', c.skipped],
  ];
  document.getElementById('cards').innerHTML = cards.map(([l,n])=>`<div class="card"><div class="n">${n??0}</div><div class="l">${l}</div></div>`).join('');

  const upcoming = s.upcoming||[];
  document.getElementById('upcoming').innerHTML = upcoming.length
    ? `<ul>${upcoming.map(it=>cardItem(it, (it.deadline_at && new Date(it.deadline_at)-Date.now()<48*36e5)?'wait soon':'wait')).join('')}</ul>`
    : '<p class="mu">No dated upcoming deadlines in the logs.</p>';

  const positives = s.positives||[];
  const posOpen = positives.filter(it=>it.status==='reply positive');
  const posClosed = positives.filter(it=>it.status!=='reply positive');
  let ph = `<h3>Open (${posOpen.length})</h3><ul>${posOpen.map(it=>cardItem(it,'pos')).join('')||'<li class="p">None currently open.</li>'}</ul>`;
  if(posClosed.length) ph += `<h3>Closed after a positive reply (${posClosed.length})</h3><ul>${posClosed.map(it=>cardItem(it,'pos closed')).join('')}</ul>`;
  document.getElementById('pos').innerHTML = ph;

  const waiting = s.waiting||[];
  document.getElementById('waiting').innerHTML = waiting.length
    ? `<ul>${waiting.map(it=>cardItem(it,'wait')).join('')}</ul>`
    : '<p class="mu">Nothing currently waiting on a portal step or a decision.</p>';

  const items = s.items||[];
  const statuses = [...new Set(items.map(i=>i.status).filter(Boolean))].sort();
  const countries = [...new Set(items.map(i=>i.country).filter(Boolean))].sort();
  const statusSel = document.getElementById('status');
  statuses.forEach(st=>{const o=document.createElement('option');o.value=st;o.textContent=st;statusSel.appendChild(o);});
  const countrySel = document.getElementById('country');
  countries.forEach(st=>{const o=document.createElement('option');o.value=st;o.textContent=st;countrySel.appendChild(o);});

  const render = ()=>{
    const q = (document.getElementById('q').value||'').toLowerCase();
    const stv = statusSel.value, mv = document.getElementById('method').value, cv = countrySel.value;
    const rows = items.filter(it=>{
      if(stv!=='all' && it.status!==stv) return false;
      if(mv!=='all' && it.method!==mv) return false;
      if(cv!=='all' && it.country!==cv) return false;
      if(q){
        const blob = [it.university,it.title,it.supervisor,it.country,it.status,it.note,it.needs_hammad].join(' ').toLowerCase();
        if(!blob.includes(q)) return false;
      }
      return true;
    });
    document.getElementById('rows').innerHTML = rows.map(it=>`<tr>
      <td>${esc(it.university)}</td>
      <td>${esc(it.title)}${it.needs_hammad && it.status!=='closed or deadline passed' && it.status!=='reply rejected'?`<div class="need">${esc(it.needs_hammad)}</div>`:''}</td>
      <td>${esc(it.supervisor)||'—'}</td>
      <td>${esc(it.country)||'—'}</td>
      <td><span class="tag">${esc(it.method||'—')}</span></td>
      <td>${it.date_contacted?day(it.date_contacted):'—'}</td>
      <td>${it.open_ended?'Open / rolling':(it.deadline_at?`${day(it.deadline_at)}${left(it.deadline_at)?'<div class="mu">'+esc(left(it.deadline_at))+'</div>':''}`:(esc(it.deadline)||'—'))}</td>
      <td><span class="tag ${tagClass(it.status)}">${esc(it.status)}</span></td>
      <td>${/^https?:\/\//i.test(it.url||'')?`<a href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">Listing</a>`:'—'}</td>
    </tr>`).join('') || '<tr><td colspan="9">No matching schemes.</td></tr>';
  };
  document.getElementById('q').oninput = render;
  statusSel.onchange = render;
  document.getElementById('method').onchange = render;
  countrySel.onchange = render;
  render();
  document.getElementById('src').textContent = s.source || '';
}

window.__scholarshipRender = true;
load();
if(window.__trackerTimer) clearInterval(window.__trackerTimer);
window.__trackerTimer = setInterval(load, 300000);
})();
