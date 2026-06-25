import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

function handleRouting() {
    const homeView = document.getElementById('home-view');
    const albumView = document.getElementById('album-view');
    const hash = window.location.hash;
    //daca apas pe album, url-ul se va schimba si astfel pagina principala 
    //va fi ascunsa, iar pagina albumului va fi incarcata dupa id-ul din url
    if (hash.startsWith('#album=')) {
        const albumId = hash.substring('#album='.length);
        homeView.style.display = 'none';
        albumView.style.display = 'block';
        window.loadAlbum(albumId);
    } else {
        homeView.style.display = 'block';
        albumView.style.display = 'none';
    }
}

window.addEventListener('hashchange', handleRouting);
document.addEventListener('DOMContentLoaded', handleRouting);