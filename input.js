let keys = {};
let activeTouchPointerId = null;

// Give the sound toggle a small confirmation when sounds are enabled.
document.getElementById("sound").addEventListener("change", () => {
    if (document.getElementById("sound").checked) {
        tone(660, 0.12, "sine", 0.04, 990);
    }
});

document.getElementById("sfxVolume").addEventListener("input", event => {
    setSfxVolume(event.target.value);
});

document.getElementById("music").addEventListener("change", event => {
    if (event.target.checked) {
        if (running && !paused) startBackgroundMusic();
    } else {
        stopBackgroundMusic();
    }
});

document.getElementById("musicVolume").addEventListener("input", event => {
    setMusicVolume(event.target.value);
});

window.addEventListener("keydown", e => {
    getAudioContext();
    if (["ArrowLeft", "ArrowRight", " "].includes(e.key) || e.code === "Space") {
        e.preventDefault();
    }

    if (e.code === "Space") {
        keys.fire = true;
    }

    if (e.code === "Space" && !e.repeat)
        fire();

    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a")
        keys.left = true;

    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d")
        keys.right = true;

    if (e.key === "Escape" && running)
        togglePause();
});

window.addEventListener("keyup", e => {
    if (e.code === "Space") {
        keys.fire = false;
    }

    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a")
        keys.left = false;

    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d")
        keys.right = false;
});

const gameCanvas = document.getElementById("gameCanvas");

function movePlayerToTouch(e) {
    player.x = Math.max(player.size, Math.min(W - player.size, e.clientX));
    player.velocityX = 0;
}

gameCanvas.addEventListener("pointerdown", e => {
    getAudioContext();
    if (e.pointerType === "touch") {
        activeTouchPointerId = e.pointerId;
        gameCanvas.setPointerCapture(e.pointerId);
        movePlayerToTouch(e);
    }

    fire();
});

gameCanvas.addEventListener("pointermove", e => {
    if (e.pointerId === activeTouchPointerId) {
        movePlayerToTouch(e);
    }
});

function stopTouchMovement(e) {
    if (e.pointerId === activeTouchPointerId) {
        activeTouchPointerId = null;
    }
}

gameCanvas.addEventListener("pointerup", stopTouchMovement);
gameCanvas.addEventListener("pointercancel", stopTouchMovement);
