// Admin catalog of social groups (Russian UI: only the admin uses it).
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let G = [], POSTS = {}, S = { reg: '', net: '', deal: '', q: '' }, P = [], EDIT = null;
const inReg = (g, r) => !r || (r === OGG.ALL ? g.area === OGG.ALL : (g.city === r || g.area === r));
async function load() {
  const [{ data, error }, ps] = await Promise.all([sb.from('social_groups').select('*').order('created_at'), sb.from('social_posts').select('group_id')]);
  if (error) { $('#gate').textContent = 'Ошибка: ' + error.message; return false }
  G = data || []; POSTS = {}; for (const x of ps.data || []) POSTS[x.group_id] = (POSTS[x.group_id] || 0) + 1; return true;
}
function side() {
  let h = `<button class="${S.reg ? '' : 'a'}" data-r=""><span>Все регионы</span><em>${G.length}</em></button>`;
  for (const [a, cs] of OGG.areas()) {
    const c = G.filter((g) => inReg(g, a)).length;
    h += `<h4>${esc(a)}</h4><button class="${S.reg === a ? 'a' : ''}" data-r="${esc(a)}"><span>${a === OGG.ALL ? 'Вся страна' : 'Вся область'}</span>${c ? `<em>${c}</em>` : '<em class="z">0</em>'}</button>`;
    for (const ci of cs) { const k = G.filter((g) => g.city === ci).length; h += `<button class="${S.reg === ci ? 'a' : ''}" data-r="${esc(ci)}"><span>${esc(ci)}</span>${k ? `<em>${k}</em>` : '<em class="z">0</em>'}</button>` }
  }
  $('#side').innerHTML = h;
}
const dealPills = (d) => (d.includes('s') ? '<span class="pill s">Продажа</span>' : '') + (d.includes('r') ? '<span class="pill r">Аренда</span>' : '');
function regOpts(v) { return OGG.areas().map(([a, cs]) => `<optgroup label="${esc(a)}"><option value="${esc(a)}" ${v === a ? 'selected' : ''}>${esc(a)}${a === OGG.ALL ? '' : ' — вся'}</option>${cs.map((c) => `<option ${v === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</optgroup>`).join('') }
function row(g) {
  const N = OGG.NET[g.network] || OGG.NET.other;
  if (EDIT === g.id) return `<tr class="ed" data-id="${g.id}"><td><span class="nw ${g.network}">${N[1]}</span></td>
   <td><input data-f="name" value="${esc(g.name)}" placeholder="Название"><input data-f="url" value="${esc(g.url)}" style="margin-top:4px"></td>
   <td><select data-f="where">${regOpts(OGG.label(g))}</select></td>
   <td><select data-f="deal"><option value="sr" ${g.deal === 'sr' ? 'selected' : ''}>Продажа и аренда</option><option value="s" ${g.deal === 's' ? 'selected' : ''}>Продажа</option><option value="r" ${g.deal === 'r' ? 'selected' : ''}>Аренда</option></select></td>
   <td><input data-f="lang" value="${esc(g.lang)}" style="width:70px"></td><td><input data-f="members" type="number" value="${g.members ?? ''}" style="width:90px"></td>
   <td><input data-f="rules" value="${esc(g.rules)}" placeholder="Правила"><label style="font-size:12px;display:flex;gap:4px;margin-top:4px"><input type="checkbox" data-f="own" ${g.own ? 'checked' : ''} style="width:auto">наш канал</label></td>
   <td colspan="3"><button class="b p sm" data-save="${g.id}">Сохранить</button> <button class="b sm" data-cancel>Отмена</button> <button class="b sm" data-del="${g.id}" style="color:var(--danger)">Удалить</button></td></tr>`;
  return `<tr data-edit="${g.id}" style="cursor:pointer"><td><span class="nw ${g.network}">${N[1]}</span></td><td class="nm"><b>${esc(g.name || '(без названия)')}${g.own ? ' <span class="pill ok">наш</span>' : ''}</b><a href="${esc(OGG.href(g.url))}" target="_blank" rel="noopener">${esc(g.url)}</a></td><td>${esc(OGG.label(g))}</td><td>${dealPills(g.deal)}</td><td>${esc(g.lang)}</td><td>${g.members ? Number(g.members).toLocaleString('bg-BG') : '—'}</td><td>${g.rules ? `<span class="pill">${esc(g.rules)}</span>` : '<span class="mute">—</span>'}</td><td>${POSTS[g.id] || 0}</td><td><button class="tog ${g.enabled ? '' : 'off'}" data-tog="${g.id}" title="вкл/выкл"></button></td><td></td></tr>`;
}
function list() {
  const L = G.filter((g) => inReg(g, S.reg) && (!S.net || g.network === S.net || (S.net === 'fb' && g.network === 'mp')) && (!S.deal || g.deal.includes(S.deal)) && (!S.q || ((g.name || '') + g.url).toLowerCase().includes(S.q)));
  $('#ttl').textContent = S.reg || 'Все регионы';
  const all = G.filter((g) => inReg(g, S.reg));
  $('#kp').innerHTML = `<div><b>${all.length}</b><span>групп и каналов</span></div><div><b>${all.filter((g) => g.network === 'fb' || g.network === 'mp').length}</b><span>Facebook</span></div><div><b>${all.filter((g) => g.network === 'tg').length}</b><span>Telegram</span></div><div><b>${all.reduce((s, g) => s + (POSTS[g.id] || 0), 0)}</b><span>публикаций собственников</span></div>`;
  $('#tb').innerHTML = L.map(row).join('') || `<tr><td colspan="10" class="mute" style="padding:20px">${G.length ? 'Ничего не найдено.' : 'Каталог пуст — нажмите «Добавить списком».'}</td></tr>`;
}
function draw() { side(); list() }
function parse() {
  const seen = new Set(G.map((g) => g.url.toLowerCase())), loc = new Set(); P = [];
  for (const line of $('#ta').value.split('\n')) {
    if (!line.trim()) continue;
    const [u, ...rest] = line.split(/\s*\|\s*|\t/); const name = rest.join(' ').trim(); const d = OGG.detect(u);
    if (!d) { P.push({ st: 'bad', raw: line, why: 'не ссылка' }); continue }
    const k = d.url.toLowerCase();
    if (seen.has(k)) { P.push({ st: 'dup', ...d, name, why: 'уже в каталоге' }); continue }
    if (loc.has(k)) { P.push({ st: 'dup', ...d, name, why: 'повтор в списке' }); continue }
    loc.add(k); P.push({ st: 'ok', ...d, name });
  }
  const ok = P.filter((p) => p.st === 'ok').length;
  $('#pst').textContent = `${ok} новых · ${P.filter((p) => p.st === 'dup').length} дубликатов · ${P.filter((p) => p.st === 'bad').length} с ошибкой`;
  $('#prev').innerHTML = P.length ? `<table><thead><tr><th></th><th>Ссылка</th><th>Название</th><th>Итог</th></tr></thead><tbody>${P.map((p, i) => `<tr><td>${p.network ? `<span class="nw ${p.network}">${(OGG.NET[p.network] || OGG.NET.other)[1]}</span>` : ''}</td><td style="word-break:break-all">${esc(p.url || p.raw)}</td><td>${p.st === 'ok' ? `<input data-pn="${i}" value="${esc(p.name)}" placeholder="можно потом" style="width:100%;padding:5px 8px;font-size:12.5px">` : esc(p.name)}</td><td>${p.st === 'ok' ? '<span class="ok">✓ добавим</span>' : p.st === 'dup' ? `<span class="dup">⟳ ${p.why}</span>` : `<span class="bad">✕ ${p.why}</span>`}</td></tr>`).join('')}</tbody></table>
  <div class="foot"><button class="b p" id="save" ${ok ? '' : 'disabled'}>Сохранить ${ok} → ${esc($('#aReg').value)}</button><span class="mute">дубликаты и ошибки пропустим</span></div>` : '';
}
async function insert(rows) {
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await sb.from('social_groups').insert(rows.slice(i, i + 200));
    if (error) { alert('Ошибка: ' + error.message); return false }
  } return true;
}
async function save() {
  document.querySelectorAll('[data-pn]').forEach((el) => { P[+el.dataset.pn].name = el.value.trim() });
  const w = OGG.where($('#aReg').value), deal = $('#aDeal').value, lang = $('#aLang').value, rules = $('#aRules').value.trim() || null;
  const rows = P.filter((p) => p.st === 'ok').map((p) => ({ network: p.network, url: p.url, name: p.name || null, ...w, deal, lang, rules }));
  $('#save').disabled = true;
  if (!(await insert(rows))) { $('#save').disabled = false; return }
  $('#ta').value = ''; $('#prev').innerHTML = ''; $('#pst').textContent = `Сохранено: ${rows.length}`; $('#dr').classList.remove('o');
  await load(); draw();
}
// CSV: url;name;where;deal;lang;members;rules (comma, semicolon or tab)
async function csv(file) {
  const text = await file.text(); const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const sep = (lines[0].match(/\t/) ? '\t' : lines[0].split(';').length >= lines[0].split(',').length ? ';' : ',');
  const seen = new Set(G.map((g) => g.url.toLowerCase())); const rows = []; let skip = 0;
  for (const l of lines) {
    const c = l.split(sep).map((x) => x.trim().replace(/^"|"$/g, '')); const d = OGG.detect(c[0]);
    if (!d || seen.has(d.url.toLowerCase())) { skip++; continue } seen.add(d.url.toLowerCase());
    const wv = c[2] && (OGG.areas().some(([a, cs]) => a === c[2] || cs.includes(c[2]))) ? c[2] : (S.reg || OGG.ALL);
    rows.push({ network: d.network, url: d.url, name: c[1] || null, ...OGG.where(wv), deal: ['s', 'r', 'sr'].includes(c[3]) ? c[3] : 'sr', lang: c[4] || 'BG', members: parseInt(String(c[5] || '').replace(/\D/g, ''), 10) || null, rules: c[6] || null });
  }
  if (!rows.length) { alert(`Новых ссылок нет (пропущено строк: ${skip}).`); return }
  if (!confirm(`Добавить ${rows.length} групп? Пропущено строк: ${skip} (заголовок, дубликаты или не ссылка).`)) return;
  if (await insert(rows)) { await load(); draw() }
}
document.addEventListener('click', async (e) => {
  const t = e.target.closest('button,[data-edit]'); if (!t) return;
  if (t.dataset.r !== undefined) { S.reg = t.dataset.r; EDIT = null; draw(); return }
  if (t.parentElement && (t.parentElement.id === 'fNet' || t.parentElement.id === 'fDeal')) { [...t.parentElement.children].forEach((x) => x.classList.toggle('a', x === t)); S[t.parentElement.id === 'fNet' ? 'net' : 'deal'] = t.dataset.v; list(); return }
  if (t.id === 'openAdd') { $('#aReg').innerHTML = regOpts(S.reg || OGG.ALL); $('#dr').classList.add('o'); return }
  if (t.id === 'close') { $('#dr').classList.remove('o'); return }
  if (t.id === 'parse') { parse(); return }
  if (t.id === 'save') { save(); return }
  if (t.id === 'csvb') { $('#csvf').click(); return }
  if (t.dataset.tog) { e.stopPropagation(); const g = G.find((x) => x.id === t.dataset.tog); const { error } = await sb.from('social_groups').update({ enabled: !g.enabled, updated_at: new Date().toISOString() }).eq('id', g.id); if (error) return alert(error.message); g.enabled = !g.enabled; list(); return }
  if (t.dataset.cancel !== undefined) { EDIT = null; list(); return }
  if (t.dataset.del) { if (!confirm('Удалить группу из каталога? Отметки собственников о публикации тоже удалятся.')) return; const { error } = await sb.from('social_groups').delete().eq('id', t.dataset.del); if (error) return alert(error.message); EDIT = null; await load(); draw(); return }
  if (t.dataset.save) {
    const tr = t.closest('tr'), v = (f) => tr.querySelector(`[data-f="${f}"]`); const d = OGG.detect(v('url').value);
    if (!d) return alert('Ссылка не похожа на адрес группы');
    const patch = { name: v('name').value.trim() || null, url: d.url, network: d.network, ...OGG.where(v('where').value), deal: v('deal').value, lang: v('lang').value.trim() || 'BG', members: parseInt(v('members').value, 10) || null, rules: v('rules').value.trim() || null, own: v('own').checked, updated_at: new Date().toISOString() };
    const { error } = await sb.from('social_groups').update(patch).eq('id', t.dataset.save); if (error) return alert(error.message);
    EDIT = null; await load(); draw(); return;
  }
  if (t.dataset.edit && !e.target.closest('a')) { EDIT = t.dataset.edit; list(); return }
});
$('#q').oninput = (e) => { S.q = e.target.value.toLowerCase(); list() };
$('#csvf').onchange = (e) => { const f = e.target.files[0]; if (f) csv(f); e.target.value = '' };
(async () => {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { $('#gate').innerHTML = 'Войдите в кабинет Огледко Pro (<a href="/login/">вход</a>) и откройте эту страницу снова.'; return }
  const { data: p } = await sb.from('profiles').select('is_admin').eq('id', session.user.id).maybeSingle();
  if (!p || !p.is_admin) { $('#gate').textContent = 'Только для администратора.'; return }
  if (!(await load())) return;
  $('#gate').style.display = 'none'; $('#app').style.display = 'block'; draw();
})();
