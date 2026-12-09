const songVideoId = 'dCHg-miRk34';
const trackButtons = [...document.querySelectorAll('[data-track]')];
const tracks = trackButtons.map(button => ({
  slug: button.dataset.slug,
  en: button.dataset.locationEn,
  name: button.querySelector('.track-copy span').textContent,
  start: Number(button.dataset.start),
  end: Number(button.dataset.end)
}));
const toggle = document.querySelector('#audio-toggle');
const seek = document.querySelector('#seek');
const timer = document.querySelector('#timer');
const landmarkPlayers = [...document.querySelectorAll('[data-landmark-listen]')];
const songDock = document.querySelector('#song-dock');
const songFrame = document.querySelector('#song-frame');
const songMessage = document.querySelector('#song-message');
let activeTrack = 0;
let songState = 'idle';
let songPlayer;
let songReady = false;
let songApi;
let songClock;
let elapsed = 0;
let songOpener;

function clock(seconds) {
  const whole = Math.floor(seconds || 0);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

function updateProgress() {
  const track = tracks[activeTrack];
  const duration = track.end - track.start;
  const label = clock(elapsed) + ' / ' + clock(duration);
  seek.value = elapsed * 100 / duration;
  seek.disabled = !songReady || songState === 'error';
  seek.setAttribute('aria-valuetext', label);
  timer.textContent = label;
}

function updatePlayback() {
  const playing = songState === 'playing';
  toggle.querySelector('use').setAttribute('href', playing ? '#pause' : '#play');
  toggle.setAttribute('aria-label', tracks[activeTrack].name + (playing ? ' 일시정지' : ' 재생'));
  trackButtons.forEach((button, i) => {
    const selected = i === activeTrack;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    button.setAttribute('aria-label', button.querySelector('strong').textContent + ', ' + tracks[i].name + (selected && playing ? ' 일시정지' : ' 듣기'));
  });
  for (const button of landmarkPlayers) {
    const current = playing && button.dataset.landmarkListen === tracks[activeTrack].slug;
    button.setAttribute('aria-pressed', String(current));
    button.querySelector('use').setAttribute('href', current ? '#pause' : '#play');
    const label = button.getAttribute('aria-label').replace(/ (듣기|일시정지)$/, '');
    button.setAttribute('aria-label', label + (current ? ' 일시정지' : ' 듣기'));
  }
}

function setSongState(state, message = '') {
  songState = state;
  songMessage.textContent = message;
  updateProgress();
  updatePlayback();
  document.dispatchEvent(new Event('songstatechange'));
}

function closeSong() {
  if (songDock.hidden) return;
  songDock.hidden = true;
  clearInterval(songClock);
  songReady = false;
  songFrame.replaceChildren();
  songPlayer?.destroy?.();
  songPlayer = null;
  elapsed = 0;
  setSongState('idle');
}

function selectTrack(index) {
  if (index === activeTrack) return;
  closeSong();
  activeTrack = index;
  const track = tracks[index];
  document.querySelector('.sound-stage').dataset.cover = track.slug;
  document.querySelector('#scene-en').textContent = track.en;
  document.querySelector('#scene-title').textContent = track.name;
  updatePlayback();
  updateProgress();
}

function getSongApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!songApi) {
    songApi = new Promise((resolve, reject) => {
      window.onYouTubeIframeAPIReady = () => resolve(window.YT);
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = () => { songApi = null; script.remove(); reject(new Error('YouTube API unavailable')); };
      document.head.append(script);
    });
  }
  return songApi;
}

function placeSongPlayer(button) {
  const card = button.closest('.landmark-card');
  if (card) {
    const row = [...card.parentElement.querySelectorAll('.landmark-card')].filter(item => item.offsetTop === card.offsetTop);
    row[row.length - 1].after(songDock);
  } else if (button.closest('.walk')) {
    document.querySelector('.walk-frame').after(songDock);
  } else if (button.closest('.eyewear-feature')) {
    document.querySelector('.eyewear-feature').after(songDock);
  } else if (button.matches('[data-track]') && matchMedia('(max-width:700px)').matches) {
    button.after(songDock);
  } else {
    document.querySelector('.cover-stage').after(songDock);
  }
}

function openSong(button) {
  closeSong();
  document.dispatchEvent(new Event('songopen'));
  const track = tracks[activeTrack];
  const params = new URLSearchParams({
    start: track.start, end: track.end, autoplay: 1, playsinline: 1, enablejsapi: 1, rel: 0
  });
  if (location.origin !== 'null') params.set('origin', location.origin);
  const frame = document.createElement('iframe');
  frame.title = track.name + ' · 가야금사빠 가야금 연주';
  frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.src = 'https://www.youtube.com/embed/' + songVideoId + '?' + params;
  songDock.querySelector('#dock-title').textContent = track.name;
  songDock.querySelector('#song-original').href = 'https://www.youtube.com/watch?v=' + songVideoId + '&t=' + track.start + 's';
  songOpener = button;
  placeSongPlayer(button);
  songDock.hidden = false;
  songFrame.replaceChildren(frame);
  const bounds = songFrame.getBoundingClientRect();
  const visibleHeight = Math.min(innerHeight, bounds.bottom) - Math.max(0, bounds.top);
  if (visibleHeight < bounds.height / 2) songFrame.scrollIntoView({block:'nearest', behavior:'instant'});
  setSongState('loading', '가야금사빠 · 가야금 연주');
  const isCurrent = () => songFrame.contains(frame);
  const duration = track.end - track.start;

  function updateClock() {
    if (!isCurrent() || !songReady || songState !== 'playing') return;
    const time = songPlayer.getCurrentTime();
    elapsed = Math.max(0, Math.min(duration, time - track.start));
    if (time >= track.end) {
      songPlayer.pauseVideo();
      setSongState('ended', '곡이 끝났어요.');
    } else {
      updateProgress();
    }
  }

  function onStateChange(event) {
    if (!isCurrent()) return;
    switch (event.data) {
      case 1:
        setSongState('playing', '가야금사빠 · 가야금 연주');
        updateClock();
        break;
      case 2:
        if (songState !== 'ended') setSongState('paused', '일시정지');
        break;
      case 0:
        elapsed = duration;
        setSongState('ended', '곡이 끝났어요.');
        break;
    }
  }

  getSongApi().then(YT => {
    if (!isCurrent()) return;
    songPlayer = new YT.Player(frame, {events: {
      onReady(event) {
        if (!isCurrent()) return;
        songReady = true;
        updateProgress();
        const state = event.target.getPlayerState();
        onStateChange({data:state});
        if ((state === -1 || state === 5) && songState === 'loading') event.target.playVideo();
        songClock = setInterval(updateClock, 300);
      },
      onStateChange,
      onAutoplayBlocked() {
        if (isCurrent()) setSongState('paused', '영상의 ▶를 눌러 주세요.');
      },
      onError() {
        if (isCurrent()) setSongState('error', '원본에서 들을 수 있어요.');
      }
    }});
  }).catch(() => {
    if (isCurrent()) setSongState('native', '영상에서 재생해 주세요.');
  });
}

function toggleAudio(button) {
  if (songReady && songState === 'playing') songPlayer.pauseVideo();
  else if (songReady && (songState === 'paused' || songState === 'loading')) songPlayer.playVideo();
  else openSong(button);
}
function toggleTrack(index, button) {
  selectTrack(index);
  toggleAudio(button);
}
trackButtons.forEach((button, i) => button.addEventListener('click', () => toggleTrack(i, button)));
toggle.addEventListener('click', () => toggleAudio(toggle));
seek.addEventListener('input', () => {
  if (!songReady) return;
  const track = tracks[activeTrack];
  elapsed = (track.end - track.start) * Number(seek.value) / 100;
  songPlayer.seekTo(Math.min(track.end - 0.1, track.start + elapsed), true);
  updateProgress();
});
songDock.querySelector('#dock-close').addEventListener('click', () => {
  closeSong();
  songOpener?.focus({preventScroll:true});
});
songDock.querySelector('#song-original').addEventListener('click', closeSong);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !songDock.hidden) {
    if (songReady) songPlayer.pauseVideo();
    else closeSong();
  }
});
window.addEventListener('pagehide', closeSong);
updateProgress();
updatePlayback();

const dialog = document.querySelector('#film-dialog');
const film = dialog.querySelector('video');
const screenPlayer = dialog.querySelector('.screen-player');
const screenOptions = dialog.querySelector('.screen-options');
let hideToolsTimer;

function showScreenTools() {
  screenPlayer.classList.remove('idle');
  clearTimeout(hideToolsTimer);
  if (!screenOptions.open && !film.paused) {
    hideToolsTimer = setTimeout(() => screenPlayer.classList.add('idle'), 2300);
  }
}
function closeFilm() {
  if (dialog.open) dialog.close();
  if (document.fullscreenElement === screenPlayer && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  } else if (document.webkitFullscreenElement === screenPlayer && document.webkitExitFullscreen) {
    document.webkitExitFullscreen();
  }
}
function fullscreenChanged(event) {
  const active = document.fullscreenElement || document.webkitFullscreenElement;
  if (!active && dialog.open && event.target === screenPlayer) closeFilm();
}
document.addEventListener('fullscreenchange', fullscreenChanged);
document.addEventListener('webkitfullscreenchange', fullscreenChanged);
film.addEventListener('webkitendfullscreen', closeFilm);
['pointermove','pointerdown','keydown'].forEach(event => screenPlayer.addEventListener(event, showScreenTools));
['play','pause','ended'].forEach(event => film.addEventListener(event, showScreenTools));
screenOptions.addEventListener('toggle', showScreenTools);
function enterFullscreen() {
  if (screenPlayer.requestFullscreen && document.fullscreenEnabled) {
    screenPlayer.requestFullscreen().catch(() => {});
  } else if (screenPlayer.webkitRequestFullscreen && document.webkitFullscreenEnabled) {
    screenPlayer.webkitRequestFullscreen();
  } else if (film.webkitEnterFullscreen && film.readyState >= 1) {
    try { film.webkitEnterFullscreen(); } catch { /* The edge-to-edge player is already visible. */ }
  }
}

const filmError = dialog.querySelector('.film-error');
const mixes = [...dialog.querySelectorAll('[data-mix]')];
let filmMix = 'original';
let pendingSeek = null;
function openAt(seconds, play) {
  if (pendingSeek) film.removeEventListener('loadedmetadata', pendingSeek);
  pendingSeek = () => { film.currentTime = seconds; pendingSeek = null; };
  if (film.readyState >= 1) pendingSeek();
  else film.addEventListener('loadedmetadata', pendingSeek, {once:true});
  if (play) film.play().catch(error => {
    if (dialog.open && error.name !== 'AbortError') filmError.textContent = '영상의 재생 버튼을 눌러 감상을 시작해 주세요.';
  });
}
document.querySelectorAll('[data-film]').forEach(button => button.addEventListener('click', () => {
  closeSong();
  filmError.textContent = '';
  screenOptions.open = false;
  dialog.showModal();
  document.body.classList.add('no-scroll');
  openAt(Number(button.dataset.film), true);
  enterFullscreen();
  showScreenTools();
}));
mixes.forEach(button => button.addEventListener('click', () => {
  if (filmMix === button.dataset.mix) return;
  const play = !film.paused && !film.ended;
  const seconds = film.currentTime;
  filmMix = button.dataset.mix;
  film.src = filmMix === 'original' ? 'media/seoul-night.mp4' : 'media/seoul-night-gugak.mp4';
  film.load();
  mixes.forEach(control => control.setAttribute('aria-pressed', String(control === button)));
  openAt(seconds, play);
}));
film.addEventListener('playing', () => {filmError.textContent = '';});
dialog.querySelector('.screen-close').addEventListener('click', closeFilm);
dialog.addEventListener('cancel', event => { event.preventDefault(); closeFilm(); });
dialog.addEventListener('close', () => {
  film.pause();
  clearTimeout(hideToolsTimer);
  document.body.classList.remove('no-scroll');
});

const backdropFilm = document.querySelector('#hero-video');
const motionToggle = document.querySelector('#motion-toggle');
const timeLabel = document.querySelector('#hero-time');
const progressBar = document.querySelector('.hero-progress i');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let motionEnabled = !motionPreference.matches;
let heroVisible = true;
function syncHeroPlayback() {
  if (motionEnabled && heroVisible && !document.hidden && !document.querySelector('dialog[open]')) {
    backdropFilm.play().catch(() => { /* The play control remains available when autoplay is blocked. */ });
  } else {
    backdropFilm.pause();
  }
}
function updateHeroControl() {
  const paused = backdropFilm.paused;
  motionToggle.setAttribute('aria-label', paused ? '배경 영상 재생' : '배경 영상 일시정지');
  motionToggle.setAttribute('title', motionToggle.getAttribute('aria-label'));
  motionToggle.querySelector('use').setAttribute('href', paused ? '#play' : '#pause');
}
motionToggle.addEventListener('click', () => {
  motionEnabled = backdropFilm.paused;
  syncHeroPlayback();
});
backdropFilm.addEventListener('timeupdate', () => {
  timeLabel.textContent = clock(backdropFilm.currentTime).padStart(5, '0');
  const progress = backdropFilm.duration ? backdropFilm.currentTime / backdropFilm.duration : 0;
  progressBar.style.transform = 'scaleX(' + progress + ')';
});
backdropFilm.addEventListener('play', updateHeroControl);
backdropFilm.addEventListener('pause', updateHeroControl);
motionPreference.addEventListener('change', () => {
  motionEnabled = !motionPreference.matches;
  syncHeroPlayback();
});
new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  syncHeroPlayback();
}).observe(backdropFilm);
new MutationObserver(syncHeroPlayback).observe(dialog, {attributes:true, attributeFilter:['open']});
document.addEventListener('visibilitychange', syncHeroPlayback);
backdropFilm.muted = true;
syncHeroPlayback();
updateHeroControl();

dialog.querySelectorAll('[data-jump]').forEach(button => {
  button.addEventListener('click', () => openAt(Number(button.dataset.jump), true));
});

const landmarkCards = document.querySelectorAll('.landmark-card');
const featuredPlace = document.querySelector('.eyewear-soundscape');
const featuredPhoto = featuredPlace.querySelector('img');
const featuredButton = featuredPlace.querySelector('button');
const revealCards = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      entry.target.classList.add('arrived');
      revealCards.unobserve(entry.target);
    }
  }
}, {threshold: 0.1});

landmarkCards.forEach((article, index) => {
  article.style.setProperty('--entry-delay', (index * 100) + 'ms');
  revealCards.observe(article);
  const card = article.querySelector('.landmark-flip');
  const front = card.querySelector('.card-package');
  const back = card.querySelector('.card-place');
  const listen = article.querySelector('.landmark-listen');
  const trackIndex = tracks.findIndex(track => track.slug === listen.dataset.landmarkListen);
  const place = front.querySelector('strong').textContent;
  let pinned = false;

  function featurePlace() {
    const src = back.querySelector('img').getAttribute('src');
    if (featuredPhoto.getAttribute('src') !== src) {
      featuredPhoto.src = src;
      if (!motionPreference.matches) featuredPhoto.animate([{opacity:.45}, {opacity:1}], {duration:350});
    }
    featuredPlace.querySelector('.soundscape-sight').textContent = '눈앞에는 ' + place + ',';
    featuredPlace.querySelector('.soundscape-sound').textContent = '귓가에는 〈' + tracks[trackIndex].name + '〉.';
    featuredButton.dataset.landmarkListen = listen.dataset.landmarkListen;
    featuredButton.querySelector('span').textContent = tracks[trackIndex].name;
    featuredButton.setAttribute('aria-label', listen.getAttribute('aria-label'));
    updatePlayback();
  }
  listen.addEventListener('click', () => {
    pinned = true;
    showPhoto(true);
    featurePlace();
    toggleTrack(trackIndex, listen);
  });

  function showPhoto(show) {
    card.setAttribute('aria-pressed', String(show));
    front.setAttribute('aria-hidden', String(show));
    back.setAttribute('aria-hidden', String(!show));
  }

  card.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') showPhoto(true);
  });
  card.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') showPhoto(pinned);
  });
  card.addEventListener('click', () => {
    pinned = !pinned;
    showPhoto(pinned);
    if (pinned) featurePlace();
  });
});
featuredButton.addEventListener('click', () => {
  const index = tracks.findIndex(track => track.slug === featuredButton.dataset.landmarkListen);
  toggleTrack(index, featuredButton);
});

function setupAmbientVideo(video, button, label) {
  let enabled = !motionPreference.matches;
  let visible = false;
  function sync() {
    if (enabled && visible && !document.hidden && !dialog.open) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }
  function updateButton() {
    button.setAttribute('aria-label', label + (video.paused ? ' 재생' : ' 일시정지'));
    button.querySelector('use').setAttribute('href', video.paused ? '#play' : '#pause');
  }
  button.addEventListener('click', () => {
    enabled = video.paused;
    sync();
  });
  video.addEventListener('play', updateButton);
  video.addEventListener('pause', updateButton);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(video);
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(dialog, {attributes:true, attributeFilter:['open']});
  motionPreference.addEventListener('change', () => {
    enabled = !motionPreference.matches;
    sync();
  });
}

const walkVideo = document.querySelector('#walk-video');
setupAmbientVideo(walkVideo, document.querySelector('.walk-toggle'), '서울 산책 영상');
const closingFilm = document.querySelector('#closing-film');
const closingFullscreen = document.querySelector('#closing-fullscreen');
setupAmbientVideo(document.querySelector('#closing-video'), document.querySelector('.closing-toggle'), '약과 영상');

function syncClosingFullscreen() {
  const expanded = document.fullscreenElement === closingFilm || closingFilm.classList.contains('closing-expanded');
  closingFullscreen.setAttribute('aria-pressed', String(expanded));
  closingFullscreen.setAttribute('aria-label', expanded ? '전체화면 닫기' : '약과 영상 전체화면');
  closingFullscreen.querySelector('path').setAttribute('d', expanded
    ? 'M4 9h5V4m6 0v5h5M9 20v-5H4m11 5v-5h5'
    : 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5');
}
function setClosingOverlay(open) {
  closingFilm.classList.toggle('closing-expanded', open);
  document.body.classList.toggle('no-scroll', open);
  syncClosingFullscreen();
  if (!open) closingFullscreen.focus({preventScroll:true});
}
closingFullscreen.addEventListener('click', async () => {
  if (closingFilm.classList.contains('closing-expanded')) {
    setClosingOverlay(false);
  } else if (document.fullscreenElement === closingFilm) {
    await document.exitFullscreen();
    syncClosingFullscreen();
  } else if (document.fullscreenEnabled && closingFilm.requestFullscreen) {
    try {
      await closingFilm.requestFullscreen();
      syncClosingFullscreen();
    } catch {
      setClosingOverlay(true);
    }
  } else {
    setClosingOverlay(true);
  }
});
document.addEventListener('fullscreenchange', syncClosingFullscreen);
closingFilm.addEventListener('keydown', event => {
  if (!closingFilm.classList.contains('closing-expanded')) return;
  if (event.key === 'Escape') setClosingOverlay(false);
  if (event.key === 'Tab') {
    event.preventDefault();
    const other = event.target === closingFullscreen ? closingFilm.querySelector('.closing-toggle') : closingFullscreen;
    other.focus();
  }
});
const locationLabel = document.querySelector('#walk-location');
const locationEnglish = document.querySelector('#walk-location-en');
const walkStops = [
  {
    start:0, place:'경복궁 경회루', en:'Gyeonghoeru Pavilion', track:'gate',
    question:'한국의 궁궐 풍경은 어때요?', description:'경복궁 연못에 경회루의 처마가 비쳐요.'
  },
  {
    start:68/24, place:'서울 돌담길', en:'Seoul’s Stone Wall Walk', track:'namsan',
    question:'서울 돌담길 산책은 어때요?', description:'길게 뻗은 돌담을 따라 가로수가 그늘을 드리워요.'
  },
  {
    start:126/24, place:'홍대 거리', en:'Hongdae Street', track:'market',
    question:'오늘은 홍대 거리 어때요?', description:'작은 가게들이 모인 골목이 오가는 사람들로 북적여요.'
  },
  {
    start:176/24, place:'서촌 한옥 골목', en:'Seochon Hanok Alley', track:'bukchon',
    question:'서촌 한옥 골목은 어때요?', description:'좁은 골목을 돌면 낮은 기와지붕과 나무 대문이 나타나요.'
  },
  {
    start:230/24, place:'한강', en:'Hangang River', track:'seouldal',
    question:'해 질 녘 한강은 어때요?', description:'강 너머로 노을이 번지고 다리 위로 불빛이 이어져요.'
  },
  {
    start:296/24, place:'청계천', en:'Cheonggyecheon Stream', track:'namsan',
    question:'밤의 청계천은 어때요?', description:'빌딩 사이로 흐르는 물길 옆에 산책로가 나 있어요.'
  }
];
const walkHud = document.querySelector('.walk-hud');
const walkListen = walkHud.querySelector('#walk-listen');
const walkContext = walkHud.querySelector('.hud-context');
const walkDescription = walkHud.querySelector('.hud-description');
const walkTrackLabel = walkHud.querySelector('.hud-track-label');
const walkRecord = walkHud.querySelector('#walk-record');
const listenText = walkListen.querySelector('span');
const listenIcon = walkListen.querySelector('use');
let currentStop = walkStops[0];
let hudTrack = tracks.findIndex(track => track.slug === currentStop.track);

function updateWalkRecommendation() {
  const playing = songState === 'playing';
  hudTrack = playing ? activeTrack : tracks.findIndex(track => track.slug === currentStop.track);
  const track = tracks[hudTrack];
  const action = playing ? '일시정지' : '듣기';
  if (walkContext.textContent !== currentStop.question) {
    walkContext.textContent = currentStop.question;
    walkDescription.textContent = currentStop.description;
    if (!motionPreference.matches) {
      for (const line of [walkContext, walkDescription]) {
        line.animate([{opacity:.4, transform:'translateY(3px)'}, {opacity:1, transform:'translateY(0)'}], {duration:220, easing:'ease-out'});
      }
    }
  }
  walkTrackLabel.textContent = playing ? '재생 중' : '추천곡';
  walkRecord.textContent = track.name;
  listenText.textContent = action;
  listenIcon.setAttribute('href', playing ? '#pause' : '#play');
  walkListen.setAttribute('aria-label', track.name + ' ' + action);
  walkHud.classList.toggle('is-playing', playing);
}
function updateLocation() {
  let stop = walkStops[0];
  for (const scene of walkStops) {
    if (walkVideo.currentTime < scene.start) break;
    stop = scene;
  }
  if (stop === currentStop) return;
  currentStop = stop;
  locationLabel.textContent = stop.place;
  locationEnglish.textContent = stop.en;
  updateWalkRecommendation();
}
walkListen.addEventListener('click', () => toggleTrack(hudTrack, walkListen));
walkHud.querySelector('.hud-library').addEventListener('click', () => selectTrack(hudTrack));
document.addEventListener('songstatechange', updateWalkRecommendation);
walkVideo.addEventListener('timeupdate', updateLocation);
walkVideo.addEventListener('seeked', updateLocation);
updateWalkRecommendation();

const titleObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const title = entry.target;
    titleObserver.unobserve(title);
    if (motionPreference.matches) continue;
    if (title.hasAttribute('data-reveal')) {
      title.classList.add('copy-arrives');
      continue;
    }
    const phrase = title.textContent;
    const isEnglish = title.lang === 'en';
    const pace = isEnglish ? 25 : 54;
    let delay = isEnglish ? 800 : 55;
    const words = document.createDocumentFragment();
    title.style.setProperty('--type-pace', pace + 'ms');
    if (title.matches('h1,h2')) title.setAttribute('aria-label', phrase);
    for (const token of phrase.split(/(\s+)/)) {
      if (!token.trim()) {
        words.append(token);
        continue;
      }
      const word = document.createElement('span');
      word.className = 'type-word';
      for (const letter of token) {
        const glyph = document.createElement('span');
        glyph.className = 'type-letter';
        glyph.textContent = letter;
        glyph.style.setProperty('--letter-delay', delay + 'ms');
        word.append(glyph);
        delay += pace;
      }
      words.append(word);
    }
    title.replaceChildren(words);
    title.classList.add('typing');
    setTimeout(() => {
      title.classList.remove('typing');
      title.textContent = phrase;
    }, delay + 120);
  }
}, {threshold:.15});
document.querySelectorAll('[data-type], [data-reveal]').forEach(title => titleObserver.observe(title));

const backgroundMusic = document.querySelector('#background-music');
const musicToggle = document.querySelector('#music-toggle');
const creatorPlayer = document.querySelector('#creator-player');
const preferenceKey = 'seoul-yakgwa-background-music';
let musicEnabled = true;
let musicStarted = false;
let pendingMusicPlay = false;

try {
  musicEnabled = localStorage.getItem(preferenceKey) !== 'off';
} catch { /* Local files and private windows can disable storage. */ }
const normalMusicVolume = 0.22;
const backingMusicVolume = 0.12;

function updateMusicButton() {
  const enabled = musicEnabled && musicStarted;
  musicToggle.setAttribute('aria-pressed', String(enabled));
  musicToggle.title = enabled ? '배경음악 끄기' : '배경음악 켜기';
}
function syncBackgroundMusic() {
  const videoPlaying = !creatorPlayer.paused && !creatorPlayer.ended;
  if (!musicEnabled || document.hidden || dialog.open || videoPlaying) {
    backgroundMusic.pause();
    return;
  }
  const trackPlaying = songState === 'playing';
  backgroundMusic.volume = trackPlaying ? backingMusicVolume : normalMusicVolume;
  if (!backgroundMusic.paused || pendingMusicPlay) return;
  pendingMusicPlay = true;
  backgroundMusic.play().then(() => {
    musicStarted = true;
  }).catch(error => {
    if (error.name !== 'AbortError') musicStarted = false;
  }).finally(() => {
    pendingMusicPlay = false;
    updateMusicButton();
  });
}
musicToggle.addEventListener('click', () => {
  musicEnabled = musicToggle.getAttribute('aria-pressed') !== 'true';
  musicStarted = musicEnabled;
  try {
    localStorage.setItem(preferenceKey, musicEnabled ? 'on' : 'off');
  } catch { /* Keep the preference for this visit. */ }
  updateMusicButton();
  syncBackgroundMusic();
});
document.addEventListener('click', event => {
  if (event.isTrusted && backgroundMusic.paused && !musicToggle.contains(event.target)) syncBackgroundMusic();
});
document.addEventListener('songstatechange', syncBackgroundMusic);
for (const event of ['play','pause','ended','error']) creatorPlayer.addEventListener(event, syncBackgroundMusic);
new MutationObserver(syncBackgroundMusic).observe(dialog, {attributes:true, attributeFilter:['open']});
document.addEventListener('visibilitychange', syncBackgroundMusic);
window.addEventListener('pageshow', syncBackgroundMusic);
window.addEventListener('pagehide', () => backgroundMusic.pause());
updateMusicButton();
syncBackgroundMusic();
