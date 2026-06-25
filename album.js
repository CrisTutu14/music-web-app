import { auth, db, storage } from './main.js';
import { doc, getDoc, updateDoc, arrayUnion, increment } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { showToast } from './toast.js';

const playIcon = `
<svg width="50" height="50" viewBox="0 0 16 16" id="play-button">
  <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M6.79 5.093A.5.5 0 0 0 6 5.5v5a.5.5 0 0 0 .79.407l3.5-2.5a.5.5 0 0 0 0-.814z"/>
</svg>
`;

const backBtn = document.getElementById('buton-inapoi');
const uploadMusicBtn = document.getElementById('adauga-muzica');
const dialogMusicUpload = document.getElementById('upload-muzica');
const submitMusicBtn = document.getElementById('submit-music-btn');

const metadata = { cacheControl: 'public,max-age=31536000' };
let currentAlbumId = null;
let albumRef = null;
let status = false;

window.loadAlbum = async function (id) {
    currentAlbumId = id;
    albumRef = doc(db, "albums", currentAlbumId);
    await loadAlbumData();
};

async function loadAlbumData() {
    if (!albumRef) return;
    const albumSnap = await getDoc(albumRef);

    if (albumSnap.exists()) {
        const albumData = albumSnap.data();
        renderHeader(albumData);
        renderTracks(albumData.melodii, albumData);
    } else {
        showToast("Something went wrong", "danger", 5000);
    }
}

function makeEditable(element, initialValue, docRef, getUpdatePayload, onSuccess) {
    element.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            element.blur();
        }
    });

    element.addEventListener('blur', async () => {
        const newValue = element.innerText.trim();
        if (newValue !== "" && newValue !== initialValue) {
            try {
                await updateDoc(docRef, getUpdatePayload(newValue));
                if (onSuccess) onSuccess(newValue);
            } catch (error) {
                element.innerText = initialValue;
                showToast("Something went wrong", "danger", 5000);
            }
        } else {
            element.innerText = initialValue;
        }
    });
}

function renderHeader(data) {
    const container = document.getElementById('informatii-album');
    container.innerHTML = `
        <img src="${data.coverURL}" alt="" id="album-cover">
        <div id="album-titlu" contenteditable="true" spellcheck="false">${data.title}</div>
        <div id="album-artist" contenteditable="true" spellcheck="false">${data.artist}</div>
        <div id="melodii-info">${data.melodii.length} tracks &#8226; ${formatAlbumDuration(data.albumLength || 0)}</div>
        <div class="play-button-div">${playIcon}</div>
    `;
    //functii pentru salvarea continutului modificat
    makeEditable(
        document.getElementById('album-titlu'),
        data.title,
        albumRef,
        (val) => ({ title: val }),
        (val) => {
            data.title = val;
            const gridTitlu = document.querySelector(`.album-element[data-id="${currentAlbumId}"] .album-titlu`);
            if (gridTitlu) gridTitlu.innerText = val;
        }
    );

    makeEditable(
        document.getElementById('album-artist'),
        data.artist,
        albumRef,
        (val) => ({ artist: val }),
        (val) => {
            data.artist = val;
            const gridArtist = document.querySelector(`.album-element[data-id="${currentAlbumId}"] .album-artist`);
            if (gridArtist) gridArtist.innerText = val;
        }
    );
}

function renderTracks(tracks, albumData) {
    const container = document.getElementById('melodii');
    container.innerHTML = '';

    if (!tracks || tracks.length === 0) {
        container.innerHTML = '<p style="color: gray; margin-top: 1rem;">You have not added any songs to this album</p>';
        return;
    }
    //ordonarea melodiilor in functie de nr de ordine din db
    tracks.sort((a, b) => a.order - b.order);
    //la click pe butonul play mare, music player-ul va
    //incepe de la prima melodie a albumului
    document.getElementById('play-button').addEventListener('click', () => {
        window.playMusic(tracks, 0, albumData);
    });
    //functie pentru reordonare
    container.ondragover = (e) => {
        e.preventDefault();
        const afterElement = getDragAfterElement(container, e.clientY);
        const draggable = document.querySelector('.dragging');
        if (draggable) {
            afterElement == null ? container.appendChild(draggable) : container.insertBefore(draggable, afterElement);
        }
    };

    tracks.forEach(track => {
        const trackDiv = document.createElement('div');
        trackDiv.classList.add('melodie');
        trackDiv.setAttribute('draggable', 'true');

        trackDiv.innerHTML = `
            <div class="nr-melodie">${track.order}</div>
            <div class="buton-play"><img src="/assets/play.svg"></div>
            <div class="titlu-melodie-container">
                <span class="titlu-melodie" contenteditable="true" spellcheck="false">${track.title}</span>
            </div>
            <div class="timp-melodie">${formatTrackDuration(track.duration)}</div>
            <img src="/assets/album_settings.png" class="melodie-optiuni"> 
        `;

        const titluElement = trackDiv.querySelector('.titlu-melodie');
        //functie pentru editarea titlului
        makeEditable(titluElement, track.title, albumRef, (newTitle) => {
            const updated = [...tracks];
            const idx = updated.findIndex(t => t.order === track.order);
            updated[idx] = { ...updated[idx], title: newTitle };
            return { melodii: updated };
        }, () => window.loadAlbum(currentAlbumId));

        let isDragging = false;
        //functie pentru redarea muzicii incepand de la melodia apasata
        trackDiv.addEventListener('click', (e) => {
            //nu pornim muzica daca apasam pe optiuni sau pe titlu
            if (e.target.closest('.melodie-optiuni') || e.target.classList.contains('titlu-melodie') || isDragging) return;
            if (typeof window.playMusic === 'function') {
                window.playMusic(tracks, tracks.indexOf(track), albumData);
            }
        });
        //functii pentru reordonarea melodiilor drag and drop
        trackDiv.addEventListener('dragstart', (e) => {
            isDragging = true;
            trackDiv.classList.add('dragging');
            if (e.dataTransfer) {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', track.order);
            }
        });

        trackDiv.addEventListener('dragend', async () => {
            trackDiv.classList.remove('dragging');
            setTimeout(() => isDragging = false, 50);

            const newElements = [...container.querySelectorAll('.melodie')];
            const newIndex = newElements.indexOf(trackDiv);
            const oldIndex = tracks.indexOf(track);

            if (oldIndex !== newIndex && newIndex !== -1) {
                const reordered = [...tracks];
                const [removed] = reordered.splice(oldIndex, 1);
                reordered.splice(newIndex, 0, removed);
                const updated = reordered.map((t, i) => ({ ...t, order: i + 1 }));
                await updateDoc(albumRef, { melodii: updated });
                window.loadAlbum(currentAlbumId);
            }
        });
        //meniu pentru stergerea melodiilor
        const optiuniBtn = trackDiv.querySelector('.melodie-optiuni');
        optiuniBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            document.querySelectorAll('.album-menu').forEach(m => m.remove());

            const menu = document.createElement('div');
            menu.classList.add('album-menu');
            menu.innerHTML = `<button class="btn-sterge">Delete Track</button>`;

            menu.querySelector('.btn-sterge').addEventListener('click', async (event) => {
                event.stopPropagation();
                try {
                    const updated = tracks.filter(t => t.url !== track.url).map((t, i) => ({ ...t, order: i + 1 }));
                    await updateDoc(albumRef, {
                        melodii: updated,
                        albumLength: increment(-(track.duration || 0))
                    });
                    await deleteObject(ref(storage, track.url));
                    window.loadAlbum(currentAlbumId);
                } catch (error) {
                    showToast("Something went wrong", "danger", 5000);
                }
            });
            trackDiv.appendChild(menu);
        });

        container.appendChild(trackDiv);
    });
}

if (backBtn) {
    backBtn.addEventListener('click', () => {
        window.location.hash = '';
    });
}

if (uploadMusicBtn) {
    uploadMusicBtn.addEventListener('click', () => {
        if (!status) {
            if (dialogMusicUpload) dialogMusicUpload.show();
            status = true;
        } else {
            if (dialogMusicUpload) dialogMusicUpload.close();
            status = false;
            document.getElementById('forum-muzica')?.reset();
        }
        uploadMusicBtn.classList.toggle('activ');
    });
}

if (submitMusicBtn) {
    submitMusicBtn.addEventListener('click', async () => {
        const musicFiles = document.getElementById('muzica').files;
        if (musicFiles.length === 0) {
            showToast("Please choose at least one song!", "info", 5000);
            return;
        }

        try {
            const albumSnap = await getDoc(albumRef);
            let currentTrackCount = albumSnap.exists() ? (albumSnap.data().melodii?.length || 0) : 0;

            const uploadPromises = Array.from(musicFiles).map(async (track, index) => {
                const duration = await getAudioDuration(track);
                const trackRef = ref(storage, `users/${auth.currentUser.uid}/albums/${currentAlbumId}/${track.name}`);
                const snapshot = await uploadBytes(trackRef, track, metadata);
                const url = await getDownloadURL(snapshot.ref);

                return {
                    title: track.name,
                    url: url,
                    duration: duration,
                    order: currentTrackCount + index + 1
                };
            });

            const trackList = await Promise.all(uploadPromises);
            await updateAlbum(currentAlbumId, trackList);
            showToast("Succesfully added new tracks!", "success", 3000);
        } catch (error) {
            console.error(error);
        }
    });
}

async function updateAlbum(id, newTracks) {
    const totalNewDuration = newTracks.reduce((sum, track) => sum + (track.duration || 0), 0);
    await updateDoc(albumRef, {
        melodii: arrayUnion(...newTracks),
        albumLength: increment(totalNewDuration)
    });
    if (dialogMusicUpload) dialogMusicUpload.close();
    status = false;
    document.getElementById('forum-muzica')?.reset();
    uploadMusicBtn?.classList.remove('activ');
    window.loadAlbum(id);
}

function getAudioDuration(file) {
    return new Promise((resolve) => {
        const objectURL = URL.createObjectURL(file);
        const audio = new Audio(objectURL);
        audio.addEventListener('loadedmetadata', () => {
            URL.revokeObjectURL(objectURL);
            resolve(audio.duration);
        });
        audio.addEventListener('error', () => {
            URL.revokeObjectURL(objectURL);
            resolve(0);
        });
    });
}

function formatAlbumDuration(seconds) {
    if (!seconds) return "0 m";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    let result = [];
    if (h > 0) result.push(`${h} h`);
    if (m > 0) result.push(`${m} m`);
    if (s > 0 || result.length === 0) result.push(`${s} s`);
    return result.join(' ');
}

function formatTrackDuration(seconds) {
    if (!seconds) return "0:00";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const formattedS = s.toString().padStart(2, '0');
    return h > 0 ? `${h}:${m.toString().padStart(2, '0')}:${formattedS}` : `${m}:${formattedS}`;
}

document.addEventListener('click', () => {
    document.querySelectorAll('.album-menu').forEach(m => m.remove());
});

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.melodie:not(.dragging)')];
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}