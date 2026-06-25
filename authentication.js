import { auth } from './main.js';
import { GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, updateProfile } from "firebase/auth";
import { closePlayer } from './player.js';
import { showToast } from './toast.js';

auth.languageCode = 'en';
const provider = new GoogleAuthProvider();

const googleLogin = document.getElementById("google-login");
const googleLogout = document.getElementById("google-logout");
const profilePic = document.getElementById("profile-pic");
const profileName = document.getElementById("profile-name");
const editNameBtn = document.getElementById("edit-name-btn");
const sortAlbums = document.getElementById("div-sortare");
const sortAlbumsBtn = document.getElementById("buton-sortare");
const settingsDialog = document.getElementById("dialog-setari");
const usernameInput = document.getElementById("username");
const applyUsername = document.getElementById("aplica-username");

onAuthStateChanged(auth, (user) => {
    if (user) {
        googleLogin.style.display = "none";
        googleLogout.style.display = "inline-block";
        profilePic.style.display = "inline-block";
        editNameBtn.style.display = "flex";
        sortAlbums.classList.add("activ");
        profilePic.src = user.photoURL || 'https://via.placeholder.com/40';
        profileName.textContent = `Hello, ${user.displayName}!` || '';
    } else {
        googleLogout.style.display = "none";
        googleLogin.style.display = "inline-block";
        profilePic.style.display = "none";
        editNameBtn.style.display = "none";
        profileName.textContent = '';
        sortAlbums.classList.remove("activ");
        sortAlbumsBtn.value = 'date-asc';
        closePlayer();
    }
});

editNameBtn.addEventListener('click', () => {
    usernameInput.value = auth.currentUser.displayName;
    settingsDialog.showModal();
});

applyUsername.addEventListener('click', () => {
    const newUsername = usernameInput.value;

    if(!newUsername.trim())
        showToast("Username can't be empty", "info", 5000);
    else if (newUsername === auth.currentUser.displayName)
        showToast("This is already your username", "info", 5000);
    else
        updateProfile(auth.currentUser, {
            displayName: newUsername.trim()
        }).then(() => {
            profileName.textContent = `Hello, ${auth.currentUser.displayName}!`;
            showToast("Username changed succesfully", "success", 5000);
        }).catch((error) => {
            showToast("Something went wrong", "danger", 5000);
            console.error("An error occured while trying to change the username: ", error);
        });
});

document.getElementById("inchide-setari").addEventListener("click", () =>{
    settingsDialog.close();
});

googleLogin.addEventListener('click', function () {
    signInWithPopup(auth, provider)
        .then((result) => {
            const credential = GoogleAuthProvider.credentialFromResult(result);
            const token = credential.accessToken;
        }).catch((error) => {
            const errorCode = error.code;
            const errorMessage = error.message;
        });
});

googleLogout.addEventListener('click', function () {
    signOut(auth).catch((error) => {
        showToast("Something went wrong", "danger", 5000);
        console.error("An error occured while trying to sign you out: ", error);
    });
});