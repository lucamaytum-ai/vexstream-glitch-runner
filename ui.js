function showScreen(id) {
    SFX.click();
    document.querySelectorAll(".screen").forEach(s => {
        s.classList.remove("active", "glitch-in");
    });

    const screen = document.getElementById(id);
    screen.classList.add("active");
    playGlitchIn(screen);

    if (id !== "game") {
        deathAnimationActive = false;
        cancelAnimationFrame(animation);
    }

    if (id === "menu") transitionToState(GAME_STATE.MENU);
}

function playGlitchIn(element) {
    element.classList.remove("glitch-in");
    if (!areGlitchTransitionsEnabled()) return;
    void element.offsetWidth;
    element.classList.add("glitch-in");
}

let settingsReturnScreen = "menu";

function openSettings(returnScreen) {
    settingsReturnScreen = returnScreen;
    const settings = document.getElementById("settings");
    const isPauseMenu = returnScreen === "game";

    document.getElementById("settingsTitle").textContent =
        isPauseMenu ? "PAUSED" : "SETTINGS";
    document.getElementById("settingsResume").hidden = !isPauseMenu;
    document.getElementById("settingsBack").textContent =
        isPauseMenu ? "MAIN MENU" : "BACK";
    settings.classList.toggle("pause-overlay", isPauseMenu);
    document.getElementById("pauseMenuPanel").hidden = false;
    document.getElementById("debugPanel").hidden = true;
    document.getElementById("debugOpenButton").hidden = !isPauseMenu;

    if (isPauseMenu) {
        pauseReturnState = gameState;
        transitionToState(GAME_STATE.PAUSE);
        cancelAnimationFrame(animation);
        backgroundMusic.pause();
        SFX.pause();
        document.getElementById("pauseBtn").textContent = "RESUME";
        settings.classList.add("active");
        playGlitchIn(settings);
        return;
    }

    showScreen("settings");
}

function closeSettings() {
    if (settingsReturnScreen !== "game") {
        showScreen("menu");
        return;
    }

    stopMusicPreview();
    document.getElementById("settings").classList.remove(
        "active",
        "pause-overlay",
        "glitch-in"
    );
    playGlitchIn(document.getElementById("game"));
    transitionToState(pauseReturnState);
    SFX.resume();
    document.getElementById("pauseBtn").textContent = "PAUSE";
    startBackgroundMusic();
    lastTime = performance.now();
    animation = requestAnimationFrame(loop);
}

function settingsBack() {
    stopMusicPreview();
    if (settingsReturnScreen === "game") {
        stopBackgroundMusic();
        showScreen("menu");
        return;
    }

    showScreen("menu");
}

function startGame(levelNumber = 1) {
    getLevelConfig(levelNumber);

    stopMusicPreview();
    SFX.start();
    startBackgroundMusic();
    showScreen("game");
    transitionToState(GAME_STATE.GAME);
    bossSubState = BOSS_SUBSTATE.ENTER;
    bossState = BOSS_SUBSTATE.ENTER;
    boss = null;
    bossBots = [];
    bossProjectiles = [];
    document.getElementById("pauseBtn").textContent = "PAUSE";

    score = 0;
    distance = 0;
    levelStartDistance = 0;
    currentLevel = levelNumber;
    shieldActive = false;
    playerLives = document.getElementById("difficulty").value === "easy"
        ? CONFIG.gameplay.easyLives
        : 0;
    playerInvincibilityTimer = 0;
    updateLivesDisplay();
    invincibilityEnabled = false;
    infiniteAmmoEnabled = false;
    debugCheatsUsed = false;
    document.getElementById("debugInvincibility").checked = false;
    document.getElementById("debugInfiniteAmmo").checked = false;
    obstacles = [];
    collectibles = [];
    projectiles = [];
    particles = [];
    scorePopups = [];
    setAmmoType(DEFAULT_AMMO_TYPE);
    fireCooldown = 0;
    keys.fire = false;
    keys.touchFire = false;
    speed = CONFIG.gameplay.initialSpeed;
    spawnTimer = 0;
    orbTimer = 0;
    deathAnimationActive = false;
    deathFragments = [];
    playerDead = false;

    player.lane = Math.floor(CONFIG.gameplay.laneCount / 2);
    player.x = laneX(player.lane);
    player.y = H - CONFIG.player.bottomOffset;
    keyboardMovementActive = false;
    keyboardMovementStartLane = player.lane;
    keyboardLastDirection = 0;

    document.getElementById("score").textContent = "0";
    document.getElementById("distance").textContent = "0";
    document.getElementById("gameOver").classList.remove("show", "glitch-in");
    document.getElementById("levelWin").classList.remove("show", "glitch-in");

    lastTime = performance.now();
    animation = requestAnimationFrame(loop);
}

function startNextLevel() {
    startGame(currentLevel + 1);
}

function startLoadingSequence() {
    const loadingScreen = document.getElementById("loading");
    const progressBar = document.getElementById("loadingProgress");
    const progressFill = document.getElementById("loadingProgressFill");
    const percentageLabel = document.getElementById("loadingPercentage");
    const statusLabel = document.getElementById("loadingStatus");
    const startTime = performance.now();
    const duration = 2400;

    function updateProgress(time) {
        const progress = Math.min((time - startTime) / duration, 1);
        const percentage = Math.round(progress * 100);

        progressFill.style.width = `${percentage}%`;
        progressBar.setAttribute("aria-valuenow", percentage);
        percentageLabel.textContent = `${percentage}%`;
        if (percentage === 100) {
            statusLabel.textContent = "PAYLOAD VERIFIED // OPENING MAIN MENU...";
        } else if (percentage < 20) {
            statusLabel.textContent = "CONNECTING TO PAYLOAD SERVER...";
        } else if (percentage < 65) {
            statusLabel.textContent = "DOWNLOADING EXECUTABLE...";
        } else {
            statusLabel.textContent = "VERIFYING BROWSER PAYLOAD...";
        }

        if (progress < 1) {
            requestAnimationFrame(updateProgress);
            return;
        }

        if (!areGlitchTransitionsEnabled()) {
            loadingScreen.classList.remove("active", "glitch-out");
            const menuScreen = document.getElementById("menu");
            menuScreen.classList.add("active");
            return;
        }

        loadingScreen.addEventListener("animationend", function onGlitchEnd(event) {
            if (event.animationName !== "loading-glitch-out") return;
            loadingScreen.removeEventListener("animationend", onGlitchEnd);
            loadingScreen.classList.remove("active", "glitch-out");
            const menuScreen = document.getElementById("menu");
            menuScreen.classList.add("active");
            playGlitchIn(menuScreen);
        });
        loadingScreen.classList.add("glitch-out");
    }

    requestAnimationFrame(updateProgress);
}

startLoadingSequence();
