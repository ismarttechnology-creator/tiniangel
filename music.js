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
const tap = e => { if (stopped || playing || (e.target.closest && e.target.closest('#sound,#player,.music-link,video,#film'))) return; playMusic(); };
const off = () => TAPS.forEach(t => removeEventListener(t, tap, true));
TAPS.forEach(t => addEventListener(t, tap, true));
playMusic();

// The film and the background song never play together.
const movie = document.getElementById('movie');
movie.addEventListener('play', stopMusic);
song.addEventListener('play', () => { if (!movie.paused) stopMusic(); });
document.getElementById('playFilm').onclick = () => {
  stopMusic();
  movie.play().catch(() => {});
  if (movie.requestFullscreen) movie.requestFullscreen().catch(() => {});
  else if (movie.webkitEnterFullscreen) movie.webkitEnterFullscreen();
};

const FILM = 'https://www.tiniangel.com/film', copied = document.getElementById('copied');
document.getElementById('copyFilm').onclick = async () => {
  try { await navigator.clipboard.writeText(FILM); copied.textContent = 'Линкът е копиран: ' + FILM; }
  catch { copied.textContent = 'Копирай този линк: ' + FILM; }
};
const shareBtn = document.getElementById('shareFilm');
shareBtn.hidden = !navigator.share;
shareBtn.onclick = () => navigator.share({ title: 'Моята история', url: FILM }).catch(() => {});
