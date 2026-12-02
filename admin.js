let tab = 'pending', lettersReady = false;
async function letters() {
  if (lettersReady) return;
  let d; try { d = await call('/api/letters'); } catch { return; }
  if (lettersReady) return;
  lettersReady = true;
  for (const k in FAMILY) {
    const f = el('form'), l = el('label', '', FAMILY[k]), t = el('textarea'), b = el('button', 'btn', 'Запази'), m = el('p', 'msg');
    t.maxLength = 8000; t.value = d[k] || ''; m.setAttribute('role', 'status'); l.append(t); f.append(l, m, b);
    f.onsubmit = async ev => {
      ev.preventDefault(); b.disabled = true; m.className = 'msg'; m.textContent = 'Запазваме…';
      try { await call('/api/admin/letters/' + k, { method: 'POST', headers: auth(), body: JSON.stringify({ text: t.value }) }); m.textContent = t.value.trim() ? 'Запазено. Вече е на сайта.' : 'Запазено. Полето е празно и не се показва.'; }
      catch (x) { m.className = 'msg err'; m.textContent = x.status === 401 ? 'Влез отново с паролата. Първо копирай текста си.' : x.message; }
      b.disabled = false;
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
