let keys = {};

function moveLeft() {
    if (!keys.left) SFX.move();
    keys.left = true;
}

function moveRight() {
    if (!keys.right) SFX.move();
    keys.right = true;
}

function stopLeft() {
    keys.left = false;
}

function stopRight() {
    keys.right = false;
}

function bindControl(id, down, up) {
    const button = document.getElementById(id);

    button.addEventListener("pointerdown", e => {
        e.preventDefault();
        down();
    });

    button.addEventListener("pointerup", up);
    button.addEventListener("pointerleave", up);
    button.addEventListener("pointercancel", up);
}

bindControl("leftBtn", moveLeft, stopLeft);
bindControl("rightBtn", moveRight, stopRight);

// Give the sound toggle a small confirmation when sounds are enabled.
document.getElementById("sound").addEventListener("change", () => {
    if (document.getElementById("sound").checked) {
        tone(660, 0.12, "sine", 0.04, 990);
        if (running && !paused) startBackgroundMusic();
    } else {
        stopBackgroundMusic();
    }
});

window.addEventListener("keydown", e => {
    if (["ArrowLeft", "ArrowRight", " "].includes(e.key) || e.code === "Space") {
        e.preventDefault();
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
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a")
        keys.left = false;

    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d")
        keys.right = false;
});

document.getElementById("gameCanvas").addEventListener("pointerdown", () => {
    fire();
});
