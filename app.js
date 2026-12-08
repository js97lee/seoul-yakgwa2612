const tracks = [
  {
    "slug": "namsan",
    "name": "남산, 가야금 한 줄",
    "en": "NAMSAN",
    "record": "가야금 〈아리랑 01〉",
    "shortTitle": "가야금 · 아리랑",
    "duration": 9.6,
    "peaks": [ 79, 37, 48, 47, 37, 34, 58, 46, 32, 34, 24, 52, 43, 42, 38, 34, 31, 44, 42, 100, 81, 63, 54, 50, 42, 71, 41, 31, 29, 45, 48, 53, 57, 43, 43, 41, 49, 70, 88, 52, 38, 33, 64, 42, 55, 38, 82, 56, 44, 52, 54, 56, 48, 44, 43, 40, 60, 57, 45, 43, 40, 38, 60, 59, 44, 39, 35, 68, 42, 45, 43, 40, 34, 54, 51, 29
    ]
  },
  {
    "slug": "market",
    "name": "장터, 장구의 장단",
    "en": "WINTER MARKET",
    "record": "사물장구 〈굿거리 - 유형 1〉",
    "shortTitle": "장구 · 굿거리",
    "duration": 9.0,
    "peaks": [ 99, 56, 45, 100, 54, 41, 33, 25, 28, 58, 52, 47, 63, 33, 26, 25, 22, 65, 91, 53, 40, 32, 24, 85, 83, 52, 40, 32, 26, 90, 72, 49, 38, 31, 26, 92, 65, 49, 95, 63, 48, 38, 30, 26, 42, 54, 52, 63, 48, 30, 27, 24, 24, 91, 69, 90, 47, 36, 50, 62, 43, 48, 71, 50, 38, 78, 85, 68, 67, 47, 33, 25, 20, 16, 14, 12
    ]
  },
  {
    "slug": "gate",
    "name": "광화문, 징의 여운",
    "en": "GWANGHWAMUN",
    "record": "징바라 〈풍류〉",
    "shortTitle": "징 · 풍류",
    "duration": 11.2,
    "peaks": [ 100, 97, 89, 84, 78, 73, 70, 67, 64, 62, 60, 57, 56, 54, 53, 52, 52, 51, 50, 50, 50, 51, 50, 50, 49, 48, 47, 47, 46, 46, 47, 46, 46, 46, 46, 46, 46, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 46, 46, 45, 44, 44, 42, 42, 40, 40, 39, 38, 38, 37, 36, 35, 35, 34, 33, 32, 32, 31, 30, 30, 29, 28, 28, 26, 21, 16
    ]
  },
  {
    "slug": "bukchon",
    "name": "북촌, 대금의 숨결",
    "en": "BUKCHON",
    "record": "대금 〈세령산 010〉",
    "shortTitle": "대금 · 세령산",
    "duration": 11.11,
    "peaks": [ 95, 100, 96, 94, 94, 95, 95, 96, 96, 96, 97, 95, 94, 94, 93, 97, 97, 98, 64, 57, 15, 15, 13, 74, 81, 77, 92, 95, 83, 93, 72, 65, 52, 66, 32, 67, 72, 75, 79, 83, 84, 84, 83, 84, 82, 77, 79, 73, 72, 74, 82, 85, 76, 69, 23, 16, 13, 60, 82, 70, 72, 76, 81, 84, 74, 65, 53, 67, 73, 60, 82, 80, 71, 60, 57, 30
    ]
  },
  {
    "slug": "seouldal",
    "name": "서울달, 해금의 가락",
    "en": "SEOULDAL",
    "record": "해금 〈한강수타령 001〉",
    "shortTitle": "해금 · 한강수타령",
    "duration": 10.65,
    "peaks": [ 67, 98, 100, 83, 78, 70, 58, 52, 58, 68, 72, 59, 59, 68, 84, 94, 94, 83, 71, 79, 69, 56, 58, 53, 75, 83, 78, 55, 33, 32, 54, 38, 35, 38, 30, 22, 23, 54, 62, 57, 45, 57, 65, 58, 50, 37, 73, 78, 77, 39, 37, 57, 49, 39, 46, 79, 83, 90, 48, 51, 69, 77, 68, 58, 45, 45, 48, 49, 54, 61, 73, 61, 37, 22, 15, 12
    ]
  }
];
const audio = document.querySelector('#sound-player');
const toggle = document.querySelector('#audio-toggle');
const seek = document.querySelector('#seek');
const timer = document.querySelector('#timer');
const waveform = document.querySelector('.waveform');
const trackButtons = [...document.querySelectorAll('[data-track]')];
const soundStatus = document.querySelector('#sound-status');
let activeTrack = 0;
let requestedCaption = '';
const landmarkPlayers = [...document.querySelectorAll('[data-landmark-listen]')];

function clock(seconds) {
  const whole = Math.floor(seconds || 0);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}
function drawWave() {
  waveform.replaceChildren(...tracks[activeTrack].peaks.map(height => {
    const bar = document.createElement('i');
    bar.style.height = height + '%';
    return bar;
  }));
}
function updateProgress() {
  const duration = audio.duration || tracks[activeTrack].duration;
  const fraction = audio.currentTime / duration;
  seek.value = fraction * 100;
  seek.setAttribute('aria-valuetext', clock(audio.currentTime) + ' / ' + clock(duration));
  timer.textContent = clock(audio.currentTime) + ' / ' + clock(Math.round(duration));
  [...waveform.children].forEach((bar, i) => bar.classList.toggle('past', i < fraction * waveform.children.length));
}
function updatePlayback() {
  const playing = !audio.paused && !audio.ended;
  toggle.querySelector('use').setAttribute('href', playing ? '#pause' : '#play');
  toggle.setAttribute('aria-label', tracks[activeTrack].name + (playing ? ' 일시정지' : ' 재생'));
  trackButtons.forEach((button, i) => {
    const selected = i === activeTrack;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    const action = selected && playing ? '일시정지' : '듣기';
    button.setAttribute('aria-label', tracks[i].name + ' ' + action);
  });
  for (const button of landmarkPlayers) {
    const current = playing && !audio.error && button.dataset.landmarkListen === tracks[activeTrack].slug;
    button.setAttribute('aria-pressed', String(current));
    button.querySelector('use').setAttribute('href', current ? '#pause' : '#play');
    const label = button.getAttribute('aria-label').replace(/ (듣기|일시정지)$/, '');
    button.setAttribute('aria-label', label + (current ? ' 일시정지' : ' 듣기'));
  }
}
function playAudio() {
  soundStatus.textContent = '';
  if (audio.error) audio.load();
  audio.play().catch(error => {
    if (error.name === 'AbortError') return;
    soundStatus.textContent = '소리를 재생할 수 없습니다. 재생 버튼을 다시 눌러 주세요.';
    updateWalkRecommendation();
  });
}
function toggleAudio() {
  if (audio.paused || audio.ended) playAudio();
  else audio.pause();
}
function selectTrack(index) {
  if (index === activeTrack) return;
  activeTrack = index;
  const track = tracks[index];
  document.querySelector('.sound-stage').dataset.cover = track.slug;
  document.querySelector('#scene-en').textContent = track.en;
  document.querySelector('#scene-title').textContent = track.name;
  audio.src = 'media/' + track.slug + '.mp3';
  drawWave();
  updateProgress();
  updatePlayback();
}
function toggleTrack(index, caption = '') {
  requestedCaption = (index === activeTrack && !audio.paused && !audio.ended) ? '' : caption;
  if (index === activeTrack) { toggleAudio(); return; }
  selectTrack(index);
  playAudio();
}
trackButtons.forEach((button, index) => button.addEventListener('click', () => toggleTrack(index)));
toggle.addEventListener('click', toggleAudio);
seek.addEventListener('input', () => {
  if (Number.isFinite(audio.duration)) audio.currentTime = audio.duration * Number(seek.value) / 100;
});
['play','pause','ended','error'].forEach(evt => audio.addEventListener(evt, updatePlayback));
['loadedmetadata','timeupdate','ended'].forEach(evt => audio.addEventListener(evt, updateProgress));
drawWave();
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
  audio.pause();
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
  const sound = listen.dataset.soundCaption;
  let pinned = false;

  function featurePlace() {
    const src = back.querySelector('img').getAttribute('src');
    if (featuredPhoto.getAttribute('src') !== src) {
      featuredPhoto.src = src;
      if (!motionPreference.matches) featuredPhoto.animate([{opacity:.45}, {opacity:1}], {duration:350});
    }
    featuredPlace.querySelector('.soundscape-sight').textContent = '눈앞에는 ' + place + ',';
    featuredPlace.querySelector('.soundscape-sound').textContent = '귓가에는 ' + sound + '.';
    featuredButton.dataset.landmarkListen = listen.dataset.landmarkListen;
    featuredButton.querySelector('span').textContent = tracks[trackIndex].shortTitle;
    featuredButton.setAttribute('aria-label', listen.getAttribute('aria-label'));
    updatePlayback();
  }
  listen.addEventListener('click', () => {
    pinned = true;
    showPhoto(true);
    featurePlace();
    toggleTrack(trackIndex, place + ', ' + sound);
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
  const listen = document.querySelector('.landmark-listen[data-landmark-listen="' + featuredButton.dataset.landmarkListen + '"]');
  listen.click();
});

function setupAmbientVideo(video, button, label) {
  let enabled = !motionPreference.matches;
  let visible = false;
  function sync() {
    const entering = video.id === 'walk-video' && document.documentElement.classList.contains('eyewear-enter');
    if (enabled && visible && !entering && !document.hidden && !dialog.open) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }
  function updateButton() {
    button.setAttribute('aria-label', label + (video.paused ? ' 재생' : ' 일시정지'));
    button.querySelector('use').setAttribute('href', video.paused ? '#play' : '#pause');
  }
  if (video.id === 'walk-video' && document.documentElement.classList.contains('eyewear-enter')) {
    const intro = new MutationObserver(() => {
      if (!document.documentElement.classList.contains('eyewear-enter')) { intro.disconnect(); sync(); }
    });
    intro.observe(document.documentElement, {attributes:true, attributeFilter:['class']});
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
  {start:0, place:'경복궁 경회루', en:'Gyeonghoeru Pavilion', context:'경회루, 물결에 남은 울림', track:'gate'},
  {start:68/24, place:'서울 돌담길', en:'Seoul’s Stone Wall Walk', context:'돌담 따라 한 줄, 한 걸음', track:'namsan'},
  {start:126/24, place:'홍대 거리', en:'Hongdae Street', context:'홍대 골목, 발끝으로 듣는 장단', track:'market'},
  {start:176/24, place:'서촌 한옥 골목', en:'Seochon Hanok Alley', context:'서촌 처마 밑, 바람 한 소절', track:'bukchon'},
  {start:230/24, place:'한강', en:'Hangang River', context:'한강 노을에 길게 머문 선율', track:'seouldal'},
  {start:296/24, place:'청계천', en:'Cheonggyecheon Stream', context:'청계천 물소리를 닮은 가락', track:'namsan'}
];
const walkHud = document.querySelector('.walk-hud');
const walkListen = walkHud.querySelector('#walk-listen');
const walkContext = walkHud.querySelector('.hud-context');
const walkRecord = walkHud.querySelector('#walk-record');
const listenText = walkListen.querySelector('span');
const listenIcon = walkListen.querySelector('use');
let currentStop = walkStops[0];
let listeningStop = currentStop;
let hudTrack = tracks.findIndex(track => track.slug === currentStop.track);

function updateWalkRecommendation() {
  const playing = !audio.paused && !audio.ended && !audio.error;
  hudTrack = playing ? activeTrack : tracks.findIndex(track => track.slug === currentStop.track);
  const track = tracks[hudTrack];
  const retry = hudTrack === activeTrack && soundStatus.textContent !== '';
  const action = playing ? '일시정지' : retry ? '다시 듣기' : '듣기';
  const caption = playing ? listeningStop.context : currentStop.context;
  if (walkContext.textContent !== caption || walkRecord.textContent !== track.shortTitle) {
    walkContext.textContent = caption;
    walkRecord.textContent = track.shortTitle;
    if (!motionPreference.matches) {
      for (const line of [walkContext, walkRecord]) {
        line.animate([{opacity:.4, transform:'translateY(3px)'}, {opacity:1, transform:'translateY(0)'}], {duration:220, easing:'ease-out'});
      }
    }
  }
  listenText.textContent = action;
  listenIcon.setAttribute('href', playing ? '#pause' : '#play');
  walkListen.setAttribute('aria-label', track.record + ' ' + action);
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
walkListen.addEventListener('click', () => toggleTrack(hudTrack));
walkHud.querySelector('.hud-library').addEventListener('click', () => selectTrack(hudTrack));
audio.addEventListener('play', () => {
  const slug = tracks[activeTrack].slug;
  const stop = currentStop.track === slug ? currentStop : walkStops.find(stop => stop.track === slug) || currentStop;
  listeningStop = requestedCaption ? {context:requestedCaption} : stop;
  requestedCaption = '';
  updateWalkRecommendation();
});
for (const event of ['pause','ended','error']) audio.addEventListener(event, updateWalkRecommendation);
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
  const trackPlaying = !audio.paused && !audio.ended && !audio.error;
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
for (const player of [audio, creatorPlayer]) {
  for (const event of ['play','pause','ended','error']) player.addEventListener(event, syncBackgroundMusic);
}
new MutationObserver(syncBackgroundMusic).observe(dialog, {attributes:true, attributeFilter:['open']});
document.addEventListener('visibilitychange', syncBackgroundMusic);
window.addEventListener('pageshow', syncBackgroundMusic);
window.addEventListener('pagehide', () => backgroundMusic.pause());
updateMusicButton();
syncBackgroundMusic();
