let invincibilityEnabled = false;
let infiniteAmmoEnabled = false;
let debugCheatsUsed = false;

function openDebugPanel() {
    if (settingsReturnScreen !== "game" || gameState !== GAME_STATE.PAUSE) return;

    document.getElementById("debugInvincibility").checked =
        invincibilityEnabled;
    document.getElementById("debugInfiniteAmmo").checked =
        infiniteAmmoEnabled;
    document.getElementById("pauseMenuPanel").hidden = true;
    document.getElementById("debugPanel").hidden = false;
}

function closeDebugPanel() {
    document.getElementById("debugPanel").hidden = true;
    document.getElementById("pauseMenuPanel").hidden = false;
}

function setDebugInvincibility(enabled) {
    if (enabled) {
        debugCheatsUsed = true;
    }
    invincibilityEnabled = enabled;
}

function setDebugInfiniteAmmo(enabled) {
    if (enabled) {
        debugCheatsUsed = true;
    }
    infiniteAmmoEnabled = enabled;
    if (enabled) {
        ammoCount = ammoType.capacity;
        reloadTimer = 0;
        updateAmmoDisplay();
    }
}

function debugGrantCollectible(type) {
    if (settingsReturnScreen !== "game" || gameState !== GAME_STATE.PAUSE) return;

    debugCheatsUsed = true;
    collectCollectible(type);
    document.getElementById("score").textContent = score;
}

function debugSkipToBoss() {
    if (settingsReturnScreen !== "game" || gameState !== GAME_STATE.PAUSE) return;

    debugCheatsUsed = true;
    const level = CONFIG.levels[currentLevel - 1];
    distance = level.winDistance;
    document.getElementById("distance").textContent = Math.floor(distance);

    pauseReturnState = GAME_STATE.GAME;
    closeSettings();
    startBossEncounter();
}
