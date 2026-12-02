// Asks the browser to play at once; where sound is blocked, the first tap starts it.
const song = document.getElementById('player'), soundBtn = document.getElementById('sound');
let playing = false, stopped = false;
song.src = API + '/media/song';
const tell = () => { playing = !song.paused; soundBtn.textContent = playing ? '■ Спри музиката' : '♫ Пусни музиката'; soundBtn.classList.toggle('on', playing); };
['play', 'pause', 'ended'].forEach(t => song.addEventListener(t, tell));
function playMusic() { stopped = false; return song.play().then(off, () => {}); }
function stopMusic() { stopped = true; off(); song.pause(); }
function toggleMusic() { playing ? stopMusic() : playMusic(); }
function openMusic() { playMusic(); document.getElementById('music').scrollIntoView({ behavior: 'smooth' }); }
const TAPS = ['click', 'touchend', 'keydown'];
const tap = e => { if (stopped || playing || (e.target.closest && e.target.closest('#sound,#player,.music-link,video'))) return; playMusic(); };
const off = () => TAPS.forEach(t => removeEventListener(t, tap, true));
TAPS.forEach(t => addEventListener(t, tap, true));
playMusic();
