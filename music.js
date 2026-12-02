// Asks the browser to play at once; where sound is blocked, the first tap starts it.
let player, ready = false, playing = false, stopped = false;
function onYouTubeIframeAPIReady() {
  player = new YT.Player('player', {
    host: 'https://www.youtube-nocookie.com', videoId: 'RgKAFK5djSk', width: '100%', height: '100%',
    playerVars: { autoplay: 1, playsinline: 1, origin: location.origin },
    events: {
      onReady: () => { ready = true; if (!stopped) player.playVideo(); },
      onStateChange: e => { playing = e.data === 1; const s = document.getElementById('sound'); s.textContent = playing ? '■ Спри музиката' : '♫ Пусни музиката'; s.classList.toggle('on', playing); },
    },
  });
}
function playMusic() { stopped = false; if (ready) player.playVideo(); }
function stopMusic() { stopped = true; if (ready) player.pauseVideo(); }
function toggleMusic() { playing ? stopMusic() : playMusic(); }
function openMusic() { playMusic(); document.getElementById('music').scrollIntoView({ behavior: 'smooth' }); }
const first = e => {
  if (e.target.closest && e.target.closest('#sound')) return off();
  if (!ready) return;
  if (!playing && !stopped) player.playVideo();
  off();
};
const off = () => ['click', 'touchend', 'keydown'].forEach(t => removeEventListener(t, first, true));
['click', 'touchend', 'keydown'].forEach(t => addEventListener(t, first, true));
const yt = document.createElement('script'); yt.src = 'https://www.youtube.com/iframe_api'; document.head.append(yt);
