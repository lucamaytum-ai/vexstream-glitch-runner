let keys = {};
let activeTouchPointerId = null;
let touchJoystickOriginX = 0;
let touchTargetX = 0;
let touchDirection = 0;
let touchMovementStopped = false;
const TOUCH_JOYSTICK_MIN_RADIUS = 36;
const TOUCH_JOYSTICK_MAX_RADIUS = 60;

for (const eventName of ["contextmenu", "selectstart", "dragstart", "copy"]) {
    document.addEventListener(eventName, event => event.preventDefault());
}

window.addEventListener("gesturestart", event => event.preventDefault(), {
    passive: false
});

// Give the sound toggle a small confirmation when sounds are enabled.
document.getElementById("sound").addEventListener("change", () => {
    if (document.getElementById("sound").checked) {
        tone(660, 0.12, "sine", 0.04, 990);
    }
});

document.getElementById("sfxVolume").addEventListener("input", event => {
    setSfxVolume(event.target.value);
    SFX.preview();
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
    previewBackgroundMusic();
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

function updateTouchJoystick(e) {
    const displacement = e.clientX - touchJoystickOriginX;
    touchTargetX = e.clientX;
    const radius = Math.max(
        TOUCH_JOYSTICK_MIN_RADIUS,
        Math.min(TOUCH_JOYSTICK_MAX_RADIUS, window.innerWidth * 0.14)
    );
    touchDirection = Math.max(
        -1,
        Math.min(1, displacement / radius)
    );
}

gameCanvas.addEventListener("pointerdown", e => {
    getAudioContext();
    if (e.pointerType === "touch" && activeTouchPointerId === null) {
        activeTouchPointerId = e.pointerId;
        touchJoystickOriginX = e.clientX;
        touchTargetX = e.clientX;
        touchDirection = 0;
        touchMovementStopped = false;
        gameCanvas.setPointerCapture(e.pointerId);
    }

    fire();
});

gameCanvas.addEventListener("pointermove", e => {
    if (e.pointerId === activeTouchPointerId) {
        updateTouchJoystick(e);
    }
});

function stopTouchMovement(e) {
    if (e.pointerId === activeTouchPointerId) {
        activeTouchPointerId = null;
        touchDirection = 0;
        touchMovementStopped = true;
    }
}

gameCanvas.addEventListener("pointerup", stopTouchMovement);
gameCanvas.addEventListener("pointercancel", stopTouchMovement);
