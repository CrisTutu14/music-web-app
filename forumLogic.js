const platform = document.getElementById("customer-platform");
const mobileOS = document.getElementById("operating-system-mobile");
const desktopOS = document.getElementById("operating-system-desktop");
const browser = document.getElementById("browser");
const browserInput = document.getElementById("other-browser");
const imageFiles = document.getElementById("image-upload");
const imagesDesc = document.getElementById("upload-desc");

let message = "Uploaded files: ";

platform.onchange = (e) => {
    const platformVal = e.target.value;

    if (platformVal === "desktop") {
        mobileOS.style.display = "none";
        desktopOS.style.display = "block";
        desktopOS.removeAttribute("disabled");
        mobileOS.disabled = "true";
    }

    if (platformVal === "mobile") {
        mobileOS.style.display = "block";
        desktopOS.style.display = "none";
        desktopOS.disabled = "true";
        mobileOS.removeAttribute("disabled");
    }
};

browser.onchange = (e) => {
    const browserVal = e.target.value;

    if(browserVal === "other"){
        browserInput.style.display = "block";
        browserInput.removeAttribute("disabled");
    }
    else {
        browserInput.style.display = "none";
        browserInput.disabled = "true";
    }
};

imageFiles.onchange = () => {
    const images = imageFiles.files;
    for (const file of images){
        message += `${file.name}, `;
    }
    imagesDesc.innerText = message.slice(0, -2);
}

window.addEventListener('pageshow', (event) => {
    const form = document.querySelector('.support-forum');
    if (form) {
        form.reset();
        
        document.getElementById("operating-system-mobile").style.display = "none";
        document.getElementById("operating-system-desktop").style.display = "none";
        document.getElementById("other-browser").style.display = "none";
        document.getElementById("upload-desc").innerText = "Upload images relevant to your problem (optional)";
    }
});