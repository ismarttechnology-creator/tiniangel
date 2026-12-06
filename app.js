const $ = s => document.querySelector(s);
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
const admin = () => localStorage.getItem('family');

async function call(path, opt = {}) {
  let r;
  try { r = await fetch(API + path, opt); } catch { throw Object.assign(new Error('Няма връзка. Проверете интернета и опитайте пак.'), { retry: true }); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Нещо се обърка. Опитайте пак.'), { status: r.status, retry: r.status >= 500 && r.status !== 507 });
  return d;
}
async function steady(path, opt) {
  for (let i = 0; ; i++) {
    try { return await call(path, opt); }
    catch (e) { if (!e.retry || i >= 4) throw e; await new Promise(r => setTimeout(r, 1000 * 2 ** i)); }
  }
}
const srcOf = f => { if (f.src) return f.src; const u = new URL(f.url); return API + u.pathname + u.search; };
const isVid = f => f.type.startsWith('video');
const when = e => new Date(e.created).toLocaleDateString('bg-BG', { day: 'numeric', month: 'long', year: 'numeric' });
let reel = [], at = 0;
function present(i) {
  at = (i + reel.length) % reel.length;
  const { f, e } = reel[at], m = el(isVid(f) ? 'video' : 'img');
  if (isVid(f)) { if (window.stopMusic) stopMusic(); m.controls = m.playsInline = m.autoplay = true; } else m.alt = 'Снимка от ' + e.name;
  m.src = srcOf(f);
  $('#stage').replaceChildren(m);
  $('#cap').textContent = e.caption || [e.description, 'Споделено от ' + e.name].filter(Boolean).join(' · ');
  $('#prev').hidden = $('#next').hidden = reel.length < 2;
}
const lazy = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.src = x.target.dataset.src; lazy.unobserve(x.target); } }), { rootMargin: '300px' });
function thumb(f, e, list) {
  const b = el('button', 'thumb' + (isVid(f) ? ' vid' : '')), m = el(isVid(f) ? 'video' : 'img');
  b.setAttribute('aria-label', isVid(f) ? 'Пусни видеото' : 'Увеличи снимката');
  if (isVid(f)) { m.muted = m.playsInline = true; m.preload = 'metadata'; m.dataset.src = srcOf(f) + '#t=0.1'; lazy.observe(m); }
  else { m.loading = 'lazy'; m.alt = 'Снимка от ' + e.name; m.src = srcOf(f); }
  b.onclick = () => { reel = list || e.files.map(g => ({ f: g, e })); present(reel.findIndex(r => r.f === f)); $('#view').showModal(); };
  b.append(m);
  return b;
}
const FAMILY = { robi: 'От твоя любящ син Роби', stefi: 'От твоята любяща дъщеря Стефи', rumen: 'От твоя любящ съпруг Румен' };
const CAT = { photo: 'Снимки', video: 'Видеа', link: 'Линкове', text: 'Текст', wisdom: 'Мъдрости' };
const ASK = { learned: 'На какво ме научи', helped: 'С какво ми помогна', remember: 'Какво ще запомня' };
function anchor(e) { const a = el('a', 'link', e.link); a.href = e.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }
const Q_REL = 'Откъде познаваш Тини?', Q_TEXT = 'Твоят спомен за Тини';
function byline(e) { const b = el('div', 'by'); b.append(el('b', '', e.name), el('span', '', when(e))); if (e.relation) b.append(el('p', 'qa', Q_REL), el('p', 'ans', e.relation)); return b; }
function answers(e, box) { for (const k in ASK) if (e[k]) box.append(el('h4', '', ASK[k]), el('p', '', e[k])); }
function card(e) {
  const c = el('article', 'card');
  if (e.files.length) { const p = el('div', 'pics' + (e.files.length > 1 ? ' many' : '')); e.files.forEach(f => p.append(thumb(f, e))); c.append(p); }
  const b = el('div', 'body');
  b.append(el('div', 'meta', e.letter ? 'Към посланието' : CAT[e.category]));
  if (e.description) b.append(el('p', 'desc', e.description));
  if (e.text) b.append(el('p', 'qa', e.category === 'wisdom' ? 'Мъдрост от Тинчето' : Q_TEXT), el('p', '', e.text));
  if (e.link) b.append(anchor(e));
  answers(e, b);
  b.append(el('div', 'who', e.name), el('div', 'meta', when(e)));
  if (e.relation) b.append(el('p', 'qa', Q_REL), el('p', '', e.relation));
  c.append(b);
  return c;
}
$('#prev').onclick = () => present(at - 1);
$('#next').onclick = () => present(at + 1);
$('#shut').onclick = () => $('#view').close();
$('#view').addEventListener('close', () => $('#stage').replaceChildren());
$('#view').addEventListener('keydown', e => { if (reel.length > 1 && e.key === 'ArrowLeft') present(at - 1); if (reel.length > 1 && e.key === 'ArrowRight') present(at + 1); });
let tx = null;
$('#stage').addEventListener('touchstart', e => { tx = e.touches.length === 1 && e.target.tagName !== 'VIDEO' ? e.touches[0].clientX : null; }, { passive: true });
$('#stage').addEventListener('touchend', e => { if (tx == null || reel.length < 2) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) present(at + (d < 0 ? 1 : -1)); });

// Photos shrink before upload so they go fast on mobile data.
async function prepare(f) {
  const ext = f.name.split('.').pop().toLowerCase();
  const type = f.type || { mov: 'video/quicktime', mp4: 'video/mp4', webm: 'video/webm' }[ext] || '';
  if (type.startsWith('video/')) {
    if (!['video/mp4', 'video/quicktime', 'video/webm'].includes(type)) throw new Error(`Видеото „${f.name}“ е в неподдържан вид. Опитайте с MP4.`);
    if (f.size > 500 * 1024 * 1024) throw new Error(`Видеото „${f.name}“ е над 500 MB.`);
    return { blob: f, type };
  }
  if (type === 'image/gif') return { blob: f, type };
  const u = URL.createObjectURL(f);
  const c = document.createElement('canvas');
  try {
    const i = new Image(); i.src = u; await i.decode();
    const k = Math.min(1, 1800 / Math.max(i.naturalWidth, i.naturalHeight));
    c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
    i.src = '';
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
    if (!blob) throw 0;
    return { blob, type: 'image/jpeg' };
  } catch { throw new Error(`Не успяхме да отворим „${f.name}“. Опитайте с JPG снимка.`); }
  // Phones crash the page when old canvases pile up, so each one is emptied at once.
  finally { c.width = c.height = 0; URL.revokeObjectURL(u); }
}


// Only the family page sends its login; everything else waits for approval.
async function upload(data, files, bar, say, family) {
  const A = family && admin() ? { authorization: 'Bearer ' + admin() } : {};
  const ready = [];
  for (const f of files) ready.push(await prepare(f));
  const total = ready.reduce((a, f) => a + f.blob.size, 0) || 1;
  const d = await call('/api/entries', { method: 'POST', headers: { ...A, 'content-type': 'application/json' }, body: JSON.stringify({ ...data, files: ready.map(f => ({ type: f.type, size: f.blob.size })) }) });
  const H = { 'x-token': d.token };
  let sent = 0;
  if (files.length) say('Качваме. Моля, не затваряй страницата.');
  for (let i = 0; i < ready.length; i++) {
    const b = ready[i].blob;
    for (let n = 1, o = 0; o < b.size; n++, o += d.part) {
      const piece = b.slice(o, o + d.part);
      await steady(`/api/files/${d.files[i]}/parts/${n}`, { method: 'PUT', headers: H, body: piece });
      sent += piece.size; bar.value = sent / total;
    }
    await steady(`/api/files/${d.files[i]}/complete`, { method: 'POST', headers: H });
  }
  return steady(`/api/entries/${d.id}/finish`, { method: 'POST', headers: { ...H, ...A } });
}

let uploading = false;
addEventListener('beforeunload', e => { if (uploading) e.preventDefault(); });
function bindForm(form, done) {
  const q = s => form.querySelector(s), input = q('.files'), btn = q('.send'), bar = q('progress');
  let chosen = [];
  const say = (t, err) => { q('.msg').textContent = t; q('.msg').className = 'msg' + (err ? ' err' : ''); };
  const draw = () => {
    if (!input) return;
    q('.chosen').replaceChildren(...chosen.map(f => {
      const li = el('li', '', f.name), x = el('button', '', 'Махни');
      x.type = 'button'; x.onclick = () => { if (!uploading) { chosen = chosen.filter(g => g !== f); draw(); } };
      li.append(x); return li;
    }));
  };
  // A phone may reload the page while its photo picker is open; what was typed comes back.
  const key = 'draft:' + (form.id || form.dataset.category || 'share');
  let back = false;
  try { const d = JSON.parse(localStorage.getItem(key) || '{}'); for (const k in d) if (d[k] && form.elements[k] && !form.elements[k].value) { form.elements[k].value = d[k]; if (k !== 'name') back = true; } } catch {}
  const keep = () => { try { localStorage.setItem(key, JSON.stringify(Object.fromEntries([...new FormData(form)].filter(([, v]) => typeof v === 'string')))); } catch {} };
  form.addEventListener('input', keep);
  if (input) input.addEventListener('click', keep);
  if (back) {
    say(input ? 'Текстът ти е запазен. Ако си избрал снимки, избери ги отново и натисни „Изпрати“.' : 'Текстът ти е запазен. Натисни „Изпрати“.');
    const d = form.closest('details'); if (d) d.open = true;
    const go = () => form.scrollIntoView({ block: 'start' });
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    setTimeout(go, 600); addEventListener('load', () => setTimeout(go, 300));
  }
  if (input) input.onchange = () => { chosen = [...chosen, ...input.files]; input.value = ''; draw(); };
  form.onsubmit = async ev => {
    ev.preventDefault();
    if (uploading) return;
    const data = Object.fromEntries([...new FormData(form)].filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, v.trim()]));
    const cat = form.dataset.category, files = !cat || cat === 'photo' || cat === 'video' ? chosen : [];
    if (cat !== 'link') delete data.link;
    if (!cat && !data.text && !files.length) return say('Добави спомен, снимка или видео.', true);
    if (files.length > 30) return say('Най-много 30 файла наведнъж.', true);
    uploading = true; btn.disabled = true; bar.hidden = !files.length; bar.removeAttribute('value');
    try {
      say(files.length ? 'Подготвяме файловете…' : 'Изпращаме…');
      const r = await upload({ ...data, category: cat }, files, bar, say, form.id === 'add');
      const name = data.name; form.reset(); try { localStorage.removeItem(key); } catch {} form.elements.name.value = name; chosen = []; draw();
      say(r.status === 'approved' ? 'Готово. Вече е на сайта.' : 'Благодарим ти. Ще се появи, след като семейството го одобри.');
      if (done) done(r.status);
    } catch (e) { say(e.message, true); }
    uploading = false; btn.disabled = false; bar.hidden = true;
  };
}

if ($('#stories')) {
  const FIRST = { f: { src: 'portrait.jpg', type: 'image/jpeg' }, e: { name: 'семейството', caption: 'Край морето' } };
  let album = [FIRST];
  $('#first').onclick = () => { reel = album; present(0); $('#view').showModal(); };
  let texts = {}, posts = [];
  const drawLetters = () => {
    $('#letters').replaceChildren();
    for (const k in FAMILY) {
      const mine = posts.filter(e => e.letter === k).flatMap(e => e.files.map(f => ({ f, e })));
      if (!texts[k] && !mine.length) continue;
      const a = el('article', 'family-letter');
      a.append(el('h3', '', FAMILY[k]));
      if (texts[k]) a.append(el('p', 'say', texts[k]));
      if (mine.length) { const p = el('div', 'pics' + (mine.length > 1 ? ' many' : '')); mine.forEach(r => p.append(thumb(r.f, r.e, mine))); a.append(p); }
      if (texts[k]) a.append(el('b', '', FAMILY[k]));
      $('#letters').append(a);
    }
    $('#family').hidden = !$('#letters').children.length;
  };
  const load = async () => {
    const all = []; let before = '', more = true;
    try { while (more) { const d = await steady('/api/entries?before=' + before); all.push(...d.entries); more = d.more && d.entries.length; before = d.entries.at(-1)?.created; } }
    catch (e) { $('#state').hidden = false; $('#state').textContent = e.message; if (!all.length) return; }
    album = [FIRST];
    for (const id of ['#photos', '#wall', '#sayings', '#lessons', '#linkList']) $(id).replaceChildren();
    for (const e of all) {
      for (const f of e.files) { album.push({ f, e }); $('#photos').append(thumb(f, e, album)); }
      if (e.letter) continue; // shown with the family letter
      if (e.category === 'link') {
        const s = el('article', 'story');
        if (e.description) s.append(el('h3', '', e.description));
        s.append(anchor(e)); if (e.text) s.append(el('p', 'say', e.text)); s.append(byline(e)); $('#linkList').append(s);
      } else if (e.category === 'wisdom') {
        if (e.text) { const w = el('blockquote', 'saying'); w.append(el('p', '', e.text), byline(e)); $('#sayings').append(w); }
        if (e.learned || e.helped || e.remember) { const l = el('article', 'lesson'); answers(e, l); l.append(byline(e)); $('#lessons').append(l); }
      } else if (e.text || e.description) {
        const s = el('article', 'story');
        if (e.description) s.append(el('h3', '', e.description));
        s.append(byline(e));
        if (e.text) s.append(el('p', 'qa', Q_TEXT), el('p', 'say', e.text));
        if (e.files.length) { const r = el('div', 'strip'); e.files.slice(0, 4).forEach(f => r.append(thumb(f, e))); s.append(r); }
        $('#wall').append(s);
      }
    }
    posts = all.filter(e => e.letter).reverse(); drawLetters();
    if ($('#state').textContent === 'Зареждане…') $('#state').textContent = 'Все още няма публикувани спомени. Тук ще съберем вашите истински истории за Тини.';
    $('#state').hidden = !!$('#wall').children.length;
    $('#noWisdom').hidden = !!($('#sayings').children.length + $('#lessons').children.length);
    $('#links').hidden = !$('#linkList').children.length;
  };
  load();
  steady('/api/letters').then(d => { texts = d; drawLetters(); }, () => {});
  document.querySelectorAll('[data-send]').forEach(f => bindForm(f, s => { if (s === 'approved') load(); }));
}
