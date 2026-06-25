import { auth } from './main.js';

const ICONS = {
    PLAY: `<svg height="30" viewBox="0 0 24 24" width="30" style="fill: white"><path d="M7 6v12l10-6z"></path></svg>`,
    PAUSE: `<svg height="30" viewBox="0 0 24 24" width="30" style="fill: white"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"></path></svg>`,
    MUTED: `<svg width="24" height="24" viewBox="0 0 16 16" fill="currentColor"><path d="M6.717 3.55A.5.5 0 0 1 7 4v8a.5.5 0 0 1-.812.39L3.825 10.5H1.5A.5.5 0 0 1 1 10V6a.5.5 0 0 1 .5-.5h2.325l2.363-1.89a.5.5 0 0 1 .529-.06m7.137 2.096a.5.5 0 0 1 0 .708L12.207 8l1.647 1.646a.5.5 0 0 1-.708.708L11.5 8.707l-1.646 1.647a.5.5 0 0 1-.708-.708L10.793 8 9.146 6.354a.5.5 0 1 1 .708-.708L11.5 7.293l1.646-1.647a.5.5 0 0 1 .708 0"/></svg>`,
    LOW: `<svg height="24" viewBox="0 0 16 16" width="24" fill="currentColor"><path d="M9 4a.5.5 0 0 0-.812-.39L5.825 5.5H3.5A.5.5 0 0 0 3 6v4a.5.5 0 0 0 .5.5h2.325l2.363 1.89A.5.5 0 0 0 9 12zm3.025 4a4.5 4.5 0 0 1-1.318 3.182L10 10.475A3.5 3.5 0 0 0 11.025 8 3.5 3.5 0 0 0 10 5.525l.707-.707A4.5 4.5 0 0 1 12.025 8"/></svg>`,
    HIGH: `<svg height="24" viewBox="0 0 16 16" width="24" fill="currentColor"><path d="M11.536 14.01A8.47 8.47 0 0 0 14.026 8a8.47 8.47 0 0 0-2.49-6.01l-.708.707A7.48 7.48 0 0 1 13.025 8c0 2.071-.84 3.946-2.197 5.303z"/>
            <path d="M10.121 12.596A6.48 6.48 0 0 0 12.025 8a6.48 6.48 0 0 0-1.904-4.596l-.707.707A5.48 5.48 0 0 1 11.025 8a5.48 5.48 0 0 1-1.61 3.89z"/>
            <path d="M8.707 11.182A4.5 4.5 0 0 0 10.025 8a4.5 4.5 0 0 0-1.318-3.182L8 5.525A3.5 3.5 0 0 1 9.025 8 3.5 3.5 0 0 1 8 10.475zM6.717 3.55A.5.5 0 0 1 7 4v8a.5.5 0 0 1-.812.39L3.825 10.5H1.5A.5.5 0 0 1 1 10V6a.5.5 0 0 1 .5-.5h2.325l2.363-1.89a.5.5 0 0 1 .529-.06"/></path></svg>`,
    CLOSE: `<svg height="24" viewBox="0 0 24 24" width="24" fill="currentColor">
            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
            </svg>`
};

const UI = {
    player: document.getElementById('music-player'),
    cover: document.getElementById('poza-album'),
    title: document.getElementById('denumire-melodie'),
    info: document.getElementById('album-artist-melodie'),
    progress: document.getElementById('bara-progres'),
    currentT: document.getElementById('timp-curent'),
    totalT: document.getElementById('lungime-melodie'),
    btnPlay: document.getElementById('pauza'),
    volume: document.getElementById('input-volum'),
    volumeIcon: document.getElementById('iconita-volum'),
    queueCont: document.getElementById('queue-container'),
    queueList: document.getElementById('queue-list'),
    floatingBtns: [
        { btn: 'adauga-muzica', dlg: 'upload-muzica' },
        { btn: 'adauga', dlg: 'upload-album' }
    ]
};

const audio = new Audio();
//constanta default pentru resetare player
const defaultState = {
    tracks: [],
    index: 0,
    album: null,
    isPlaying: false
};

let state = {...defaultState};

const formatTime = (s) => {
    if (!s || isNaN(s)) return "0:00";
    return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, '0')}`;
};

const updateFloatingButtons = (isActive) => {
    UI.floatingBtns.forEach(({ btn, dlg }) => {
        const b = document.getElementById(btn);
        const d = document.getElementById(dlg);
        if (b) b.style.bottom = isActive ? '5rem' : '1rem';
        if (d) d.style.bottom = isActive ? '9rem' : '5rem';
    });
};
//schimbare informatii din player
function syncUI() {
    const track = state.tracks[state.index];
    if (!track) return;

    UI.title.innerText = track.title.replace(/\.[^/.]+$/, "");
    UI.info.innerHTML = `${state.album.title} &#8226; ${state.album.artist}`;
    UI.cover.src = state.album.coverURL;
    UI.totalT.innerText = formatTime(track.duration);
    UI.btnPlay.innerHTML = state.isPlaying ? ICONS.PAUSE : ICONS.PLAY;
    
    if (UI.queueCont?.style.display === 'block') renderQueue();
}

window.playMusic = function(tracks, index, albumInfo) {
    //playerul primeste un array cu melodiile din album
    //si melodie de la care va incepe
    state.tracks = [...tracks];
    state.index = index;
    state.album = albumInfo;
    //afisam playerul pe ecran si mutam butoanele de upload
    //pentru a nu fi ascunse
    UI.player.style.display = 'flex';
    updateFloatingButtons(true);
    
    document.body.classList.add("with-player");

    loadTrack();
};

function loadTrack() {
    //incarcam melodia din queue
    const track = state.tracks[state.index];
    audio.src = track.url;
    audio.volume = UI.volume.value / 100;
    
    audio.play().then(() => {
        state.isPlaying = true;
        //actualizam informatiile din player
        syncUI();
    }).catch(console.error);
}

function changeTrack(direction) {
    const newIndex = state.index + direction;
    if (newIndex >= 0 && newIndex < state.tracks.length) {
        state.index = newIndex;
        loadTrack();
    } else if (direction === 1) {
        state.isPlaying = false;
        audio.pause();
        audio.currentTime = 0;
        syncUI();
    }
}

UI.btnPlay.onclick = () => {
    if (!audio.src) return;
    state.isPlaying ? audio.pause() : audio.play();
    state.isPlaying = !state.isPlaying;
    syncUI();
};

document.getElementById('melodie-urmatoare').onclick = () => changeTrack(1);
//daca au trecut 3 secunde, reincepem melodia, altfel
//trecem la cea precedenta
document.getElementById('melodie-precedenta').onclick = () => {
    audio.currentTime > 3 ? (audio.currentTime = 0) : changeTrack(-1);
};

audio.ontimeupdate = () => {
    if (!audio.duration) return;
    UI.progress.value = (audio.currentTime / audio.duration) * 100;
    UI.currentT.innerText = formatTime(audio.currentTime);
};

audio.onended = () => changeTrack(1);

UI.progress.oninput = (e) => {
    audio.currentTime = (e.target.value / 100) * audio.duration;
};

UI.volume.oninput = (e) => {
    audio.volume = e.target.value / 100;
    updateVolume();
};

function updateVolume() {
    if (audio.volume == 0)
        UI.volumeIcon.innerHTML = ICONS.MUTED;
    else if (audio.volume <= 0.5)
        UI.volumeIcon.innerHTML = ICONS.LOW;
    else UI.volumeIcon.innerHTML = ICONS.HIGH;
}

let lastVolume;

UI.volumeIcon.addEventListener('click', () => {
    if (audio.volume > 0){
        lastVolume = audio.volume;
        audio.volume = 0;
        UI.volume.value = 0;
    }
    else {
        audio.volume = lastVolume;
        UI.volume.value = audio.volume * 100;
    }

    updateVolume();
})

document.getElementById('inchide-player').onclick = () => {
    closePlayer();
};

export function closePlayer() {
    audio.pause();
    state = {...defaultState};
    UI.player.style.display = 'none';
    if (UI.queueCont) UI.queueCont.style.display = 'none';
    updateFloatingButtons(false);
    document.body.classList.remove("with-player");
}

function renderQueue() {
    UI.queueList.innerHTML = state.tracks.map((t, i) => `
        <div class="queue-item ${i === state.index ? 'active-track' : ''}" data-idx="${i}">
            <span class="queue-track-title">${t.title.replace(/\.[^/.]+$/, "")}</span>
            <button class="queue-remove-btn">${ICONS.CLOSE}</button>
        </div>
    `).join('');

    UI.queueList.querySelectorAll('.queue-item').forEach(item => {
        const idx = parseInt(item.dataset.idx);
        item.onclick = (e) => {
            if (e.target.classList.contains('queue-remove-btn')) {
                e.stopPropagation();
                removeFromQueue(idx);
            } else {
                state.index = idx;
                loadTrack();
            }
        };
    });
}

function removeFromQueue(idx) {
    state.tracks.splice(idx, 1);
    if (state.tracks.length === 0) return document.getElementById('inchide-player').click();
    
    if (idx < state.index) state.index--;
    else if (idx === state.index) loadTrack();
    
    renderQueue();
}

document.getElementById('arata-queue').onclick = () => {
    const isHidden = UI.queueCont.style.display === 'none' || !UI.queueCont.style.display;
    UI.queueCont.style.display = isHidden ? 'block' : 'none';
    if (isHidden) renderQueue();
};