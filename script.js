import { auth, db, storage } from './main.js';
import { collection, addDoc, query, where, getDocs, doc, deleteDoc, serverTimestamp, orderBy } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { onAuthStateChanged } from "firebase/auth";
import imageCompression from 'browser-image-compression';
import { showToast } from './toast.js';

const sortButton = document.getElementById('buton-sortare');
const uploadButton = document.getElementById('adauga');
const dialogUpload = document.getElementById('upload-album');
const submitButton = document.getElementById('submit-album-btn');
const forum = document.getElementById('forum-album');
const container = document.getElementById('grid-albume');
const metadata = { cacheControl: 'public,max-age=31536000' };

let isDialogOpen = false;
let cacheAlbums = [];

const toggleUploadDialog = (forceClose = false) => {
    //daca dialogul este deja deschis
    if (forceClose || isDialogOpen) {
        //inchidem dialogul, resetam continutul forumului,
        //setam valoare booleana ca false si stergem clasa activ
        //a butonului de upload
        dialogUpload.close();
        forum.reset();
        isDialogOpen = false;
        uploadButton.classList.remove('activ');
    //daca dialogul era inchis
    } else {
        //daca utilizatorul nu este autentificat
        //nu permitem deschiderea dialogului
        if (!auth.currentUser)
            return showToast("You must be signed in!", "danger", 5000);
        //altfel afisam dialogul, ii dam clasa activ
        //si setam valoarea booleana ca true pentru ca
        //data urmatoare cand apasam pe dialog sa se inchida
        dialogUpload.show();
        isDialogOpen = true;
        uploadButton.classList.add('activ');
    }
};

uploadButton.addEventListener('click', () => toggleUploadDialog());

submitButton.addEventListener('click', async (e) => {
    //nu lasam butonul sa actioneze ca un submit generic
    e.preventDefault();
    const title = document.getElementById('titlu-album').value;
    const artist = document.getElementById('artist-album').value;
    const file = document.getElementById('cover-album').files[0];
    
    if (!title || !artist)
        return showToast("Title and Artist cannot be empty!", "info", 5000);

    try {
        //sursa coperta daca utilizatorul nu incarca imagine
        let coverURL = '/assets/default_cover.png';
        if (file) {
            //compresam imaginea incarcata si o salvam in cloud
            //si linkul in baza de date
            const compressed = await compressImage(file);
            const storageRef = ref(storage, `users/${auth.currentUser.uid}/covers/${Date.now()}_${compressed.name}`);
            const snapshot = await uploadBytes(storageRef, compressed, metadata);
            coverURL = await getDownloadURL(snapshot.ref);
        }

        const albumData = {
            title,
            artist,
            coverURL,
            userID: [auth.currentUser.uid],
            albumLength: 0,
            createdAt: serverTimestamp(),
            melodii: []
        };

        const docRef = await addDoc(collection(db, "albums"), albumData);
        const newAlbum = { ...albumData, id: docRef.id, createdAt: { seconds: Math.floor(Date.now() / 1000) } };
        //adaugam albumul in vector pentru sortare, il afisam pe ecran
        //sortam albumele afisate si informam utilizatorul ca a fost
        //adaugat cu succes
        cacheAlbums.push(newAlbum);
        renderAlbum(newAlbum, docRef.id);
        toggleUploadDialog(true);
        sortAlbumGrid();
        showToast("Album added successfully", "success", 3000);
    } catch (error) {
        console.error(error);
        showToast("Something went wrong", "danger", 5000);
    }
});

function renderAlbum(album, docId) {
    //creem element div cu clasa specifica si ii dam id-ul
    const albumDiv = document.createElement('div');
    albumDiv.classList.add('album-element');
    albumDiv.dataset.id = docId;
    //in div folosim un template cu informatiile incarcate
    albumDiv.innerHTML = `
        <img src="${album.coverURL}" alt="" class="album-cover">
        <div class="album-informatii">
            <span class="album-titlu">${album.title}</span>
            <span class="album-artist">${album.artist}</span>
        </div>
        <img src="/assets/album_settings.png" class="album-optiuni">
    `;
    //daca apasam pe album in URL va aparea id-ul acestuia
    albumDiv.addEventListener('click', () => {
        window.location.hash = `#album=${albumDiv.dataset.id}`;
    });

    albumDiv.querySelector('.album-optiuni').addEventListener('click', (e) => {
        //la click pe iconita pentru optiuni nu lasam clickul
        //sa deschida pagina de album
        e.stopPropagation();
        document.querySelectorAll('.album-menu').forEach(m => m.remove());
        //deschidem meniul pentru stergerea albumului
        const menu = document.createElement('div');
        menu.classList.add('album-menu');
        menu.innerHTML = `<button class="btn-sterge">Delete Album</button>`;

        menu.querySelector('.btn-sterge').addEventListener('click', async (ev) => {
            ev.stopPropagation();
            try {
                await deleteDoc(doc(db, "albums", docId));
                if (album.coverURL !== '/assets/default_cover.png') {
                    await deleteObject(ref(storage, album.coverURL));
                }
                cacheAlbums = cacheAlbums.filter(a => a.id !== docId);
                albumDiv.remove();
            } catch (err) {
                showToast("Delete failed", "danger", 5000);
            }
        });
        albumDiv.appendChild(menu);
    });
    //adaugam albumul la gridul initial
    container.appendChild(albumDiv);
}

sortButton.onchange = sortAlbumGrid;

function sortAlbumGrid() {
    const method = sortButton.value;
    container.innerHTML = '';

    const sorters = {
        'date-asc': (a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0),
        'date-desc': (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0),
        'name-asc': (a, b) => a.title.localeCompare(b.title),
        'name-desc': (a, b) => b.title.localeCompare(a.title)
    };

    cacheAlbums.sort(sorters[method]).forEach(album => renderAlbum(album, album.id));
};

onAuthStateChanged(auth, async (user) => {
    container.innerHTML = '';
    cacheAlbums = [];
    //iteram prin albume in db pentru a le afisa in grid
    if (user) {
        try {
            const q = query(collection(db, "albums"), where("userID", "array-contains", user.uid), orderBy("createdAt", "asc"));
            const snapshot = await getDocs(q);
            snapshot.forEach(doc => {
                const data = { ...doc.data(), id: doc.id };
                cacheAlbums.push(data);
                renderAlbum(data, doc.id);
            });
        } catch (error) {
            console.error(error);
        }
    } else {
        toggleUploadDialog(true);
    }
});

async function compressImage(file) {
    const options = { maxSizeMB: 0.2, maxWidthOrHeight: 500, useWebWorker: true };
    try {
        return await imageCompression(file, options);
    } catch {
        return file;
    }
}
//inchide meniuri la click pe pagina
document.addEventListener('click', () => {
    document.querySelectorAll('.album-menu').forEach(m => m.remove());
});