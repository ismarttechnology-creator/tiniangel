let tab = 'pending', lettersReady = false;
async function letters() {
  if (lettersReady) return;
  let d; try { d = await call('/api/letters'); } catch { return; }
  if (lettersReady) return;
  lettersReady = true;
  for (const k in FAMILY) {
    const f = el('form'), l = el('label', '', FAMILY[k]), t = el('textarea'), b = el('button', 'btn', 'Запази'), pk = el('label', 'pick', 'Добави снимки или видеа към посланието'), inp = el('input', 'files'), ch = el('p', 'note'), bar = el('progress'), m = el('p', 'msg');
    t.maxLength = 8000; t.value = d[k] || ''; m.setAttribute('role', 'status'); l.append(t);
    inp.type = 'file'; inp.multiple = true; inp.accept = $('#add .files').accept; bar.max = 1; bar.hidden = true; pk.append(inp);
    inp.onchange = () => { ch.textContent = inp.files.length ? 'Избрани: ' + [...inp.files].map(x => x.name).join(', ') : ''; };
    f.append(l, pk, ch, bar, m, b);
    f.onsubmit = async ev => {
      ev.preventDefault();
      if (uploading) return;
      uploading = true; b.disabled = true; m.className = 'msg'; m.textContent = 'Запазваме…';
      try { await call('/api/admin/letters/' + k, { method: 'POST', headers: auth(), body: JSON.stringify({ text: t.value }) });
        const files = [...inp.files];
        if (files.length) {
          bar.hidden = false; bar.removeAttribute('value');
          await upload({ name: { robi: 'Роби', stefi: 'Стефи', rumen: 'Румен' }[k], letter: k }, files, bar, x => { m.textContent = x; }, true);
          inp.value = ''; ch.textContent = ''; show();
        }
        m.textContent = files.length ? 'Готово. Вече е на сайта.' : t.value.trim() ? 'Запазено. Вече е на сайта.' : 'Запазено. Полето е празно и не се показва.'; }
      catch (x) { m.className = 'msg err'; m.textContent = x.status === 401 ? 'Влез отново с паролата. Първо копирай текста си.' : x.message; }
      uploading = false; b.disabled = false; bar.hidden = true;
    };
    $('#famForms').append(f);
  }
}
const auth = () => ({ authorization: 'Bearer ' + admin(), 'content-type': 'application/json' });
const LABEL = { approved: 'Одобри', hidden: 'Скрий' };
async function show() {
  $('#login').hidden = !!admin(); $('#panel').hidden = !admin();
  if (!admin()) return;
  letters();
  document.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === tab));
  $('#state').hidden = false; $('#state').textContent = 'Зареждане…'; $('#wall').replaceChildren();
  const want = tab;
  try {
    const d = await call('/api/admin/entries?status=' + want, { headers: auth() });
    if (want !== tab) return;
    const list = d.entries.filter(e => !$('#filter').value || e.category === $('#filter').value);
    $('#state').hidden = !!list.length; $('#state').textContent = 'Тук няма нищо.';
    for (const e of list) {
      const c = card(e), r = el('div', 'acts row');
      for (const s of ['approved', 'hidden']) if (s !== e.status) {
        const b = el('button', s === 'approved' ? 'btn' : 'btn ghost', LABEL[s]);
        b.onclick = async () => {
          b.disabled = true;
          try { await call('/api/admin/entries/' + e.id, { method: 'POST', headers: auth(), body: JSON.stringify({ status: s }) }); c.remove(); if (!$('#wall').children.length) show(); }
          catch (x) { b.disabled = false; alert(x.message); }
        };
        r.append(b);
      }
      c.append(r); $('#wall').append(c);
    }
  } catch (e) {
    if (e.status === 401) { localStorage.removeItem('family'); show(); }
    $('#state').textContent = e.message;
  }
}
document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { tab = b.dataset.s; show(); });
$('#out').onclick = () => { localStorage.removeItem('family'); show(); };
$('#login').onsubmit = async e => {
  e.preventDefault(); $('#msg').textContent = '';
  try {
    const d = await call('/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: new FormData(e.target).get('password') }) });
    localStorage.setItem('family', d.token); e.target.reset(); show();
  } catch (x) { $('#msg').textContent = x.message; }
};
const TEXT = { photo: 'Послание', video: 'Послание', link: 'Послание', text: 'Текст', wisdom: 'Мъдрост от Тинчето' };
function pickCat(c) {
  $('#add').dataset.category = c;
  document.querySelectorAll('#cats button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === c));
  $('#fLink').hidden = c !== 'link'; $('#fAsk').hidden = c !== 'wisdom'; $('#fFiles').hidden = c !== 'photo' && c !== 'video'; $('#fDesc').hidden = c === 'wisdom';
  $('#tLabel').textContent = TEXT[c];
}
for (const c in CAT) {
  if (c === 'wisdom') continue; // hidden for now, with the public section
  const b = el('button', 'btn ghost', CAT[c]); b.type = 'button'; b.dataset.c = c; b.onclick = () => { if (!uploading) pickCat(c); }; $('#cats').append(b);
  const o = el('option', '', CAT[c]); o.value = c; $('#filter').append(o);
}
$('#filter').onchange = show;
bindForm($('#add'), () => show());
pickCat('photo');
show();
