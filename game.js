const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let W, H;
let animation;
const GAME_STATE = Object.freeze({
    MENU: "MENU",
    GAME: "GAME",
    BOSS: "BOSS",
    PAUSE: "PAUSE",
    DEATH: "DEATH",
    WIN: "WIN"
});
const GAME_STATE_TRANSITIONS = {
    MENU: ["GAME"],
    GAME: ["BOSS", "DEATH", "MENU", "PAUSE", "WIN"],
    BOSS: ["GAME", "DEATH", "MENU", "PAUSE", "WIN"],
    PAUSE: ["GAME", "BOSS", "MENU"],
    DEATH: ["GAME", "MENU"],
    WIN: ["GAME", "MENU"]
};
const BOSS_SUBSTATE = Object.freeze({
    ENTER: "ENTER",
    LASER: "LASER",
    RELOAD: "RELOAD",
    CANNON: "CANNON",
    DEATH: "DEATH"
});
const BOSS_SUBSTATE_TRANSITIONS = {
    ENTER: ["LASER", "DEATH"],
    LASER: ["RELOAD", "DEATH"],
    RELOAD: ["CANNON", "DEATH"],
    CANNON: ["LASER", "DEATH"],
    DEATH: []
};
const BOSS_STATE = BOSS_SUBSTATE;
let gameState = GAME_STATE.MENU;
let bossSubState = BOSS_SUBSTATE.ENTER;
let bossState = BOSS_SUBSTATE.ENTER;
let pauseReturnState = GAME_STATE.GAME;
let score = 0;
let distance = 0;
let shieldActive = false;
let invincibilityEnabled = false;
let infiniteAmmoEnabled = false;
let debugCheatsUsed = false;
let speed = CONFIG.gameplay.initialSpeed;
let obstacles = [];
let collectibles = [];
let projectiles = [];
let particles = [];
let scorePopups = [];
let lastTime = 0;
let spawnTimer = 0;
let orbTimer = 0;
let ammoTypeId = DEFAULT_AMMO_TYPE;
let ammoType = AMMO_TYPES[ammoTypeId];
let ammoCount = ammoType.capacity;
let reloadTimer = 0;
let fireCooldown = 0;
let laserBeamTimer = 0;
let specialAmmoTimer = 0;
let deathFragments = [];
let deathAnimationActive = false;
let deathAnimationElapsed = 0;
let deathAnimationLastTime = 0;
let playerDead = false;
let keyboardMovementActive = false;
let keyboardMovementStartLane = 0;
let keyboardLastDirection = 0;

const DEATH_ANIMATION_DURATION = 700;
const DEATH_FRAGMENT_SIZE = 5;
const KEYBOARD_LANES_PER_FRAME = 0.1;

const player = {
    x: 0,
    y: 0,
    size: CONFIG.player.size,
    lane: Math.floor(CONFIG.gameplay.laneCount / 2)
};

function laneX(lane) {
    return W * (lane + 0.5) / CONFIG.gameplay.laneCount;
}

function randomLane() {
    return Math.floor(Math.random() * CONFIG.gameplay.laneCount);
}

function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    player.y = H - CONFIG.player.bottomOffset;
    if (!player.x) player.x = laneX(player.lane);
    obstacles.forEach(obstacle => {
        obstacle.x = laneX(obstacle.lane) - obstacle.size / 2;
    });
    collectibles.forEach(orb => {
        orb.x = laneX(orb.lane);
    });
}

window.addEventListener("resize", resize);
resize();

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

function transitionToState(nextState) {
    if (!Object.values(GAME_STATE).includes(nextState)) {
        throw new Error(`Unknown game state: ${nextState}`);
    }
    if (nextState === gameState) return;
    if (!GAME_STATE_TRANSITIONS[gameState].includes(nextState)) {
        throw new Error(`Invalid game state transition: ${gameState} -> ${nextState}`);
    }

    gameState = nextState;
    if (nextState === GAME_STATE.BOSS) {
        bossSubState = BOSS_SUBSTATE.ENTER;
        bossState = BOSS_SUBSTATE.ENTER;
    }
}

function transitionToBossSubState(nextState) {
    if (!Object.values(BOSS_SUBSTATE).includes(nextState)) {
        throw new Error(`Unknown boss sub-state: ${nextState}`);
    }
    if (nextState === bossSubState) return;
    if (!BOSS_SUBSTATE_TRANSITIONS[bossSubState].includes(nextState)) {
        throw new Error(
            `Invalid boss sub-state transition: ${bossSubState} -> ${nextState}`
        );
    }

    bossSubState = nextState;
    bossState = nextState;
}

function playGlitchIn(element) {
    element.classList.remove("glitch-in");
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

function settingsBack() {
    stopMusicPreview();
    if (settingsReturnScreen === "game") {
        stopBackgroundMusic();
        showScreen("menu");
        return;
    }

    showScreen("menu");
}

function startGame() {
    stopMusicPreview();
    SFX.start();
    startBackgroundMusic();
    showScreen("game");
    transitionToState(GAME_STATE.GAME);
    bossSubState = BOSS_SUBSTATE.ENTER;
    bossState = BOSS_SUBSTATE.ENTER;
    document.getElementById("pauseBtn").textContent = "PAUSE";

    score = 0;
    distance = 0;
    shieldActive = false;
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

    lastTime = performance.now();
    animation = requestAnimationFrame(loop);
}

function updateAmmoDisplay() {
    const slots = document.getElementById("ammoSlots");
    const hud = document.getElementById("ammoHud");
    const label = document.getElementById("ammoType");
    const bar = document.getElementById("ammoBarFill");
    const isBar = ammoType.hud === "bar";

    hud.classList.toggle("laser", isBar);
    label.textContent = ammoType.label;
    if (slots.childElementCount !== ammoType.capacity) {
        slots.replaceChildren();
        for (let i = 0; i < ammoType.capacity; i++) {
            slots.appendChild(document.createElement("span")).className = "ammo-round";
        }
    }

    Array.from(slots.children).forEach((slot, index) => {
        slot.classList.toggle("loaded", index < ammoCount);
    });
    slots.classList.toggle("reloading", reloadTimer > 0);
    bar.style.width = `${(ammoCount / ammoType.capacity) * 100}%`;
    bar.parentElement.setAttribute("aria-valuenow", ammoCount);
    bar.parentElement.classList.toggle("reloading", reloadTimer > 0);
}

function setAmmoType(typeId) {
    ammoTypeId = typeId;
    ammoType = AMMO_TYPES[ammoTypeId];
    ammoCount = ammoType.capacity;
    reloadTimer = 0;
    fireCooldown = 0;
    laserBeamTimer = 0;
    specialAmmoTimer = typeId === DEFAULT_AMMO_TYPE
        ? 0
        : CONFIG.gameplay.specialAmmoDuration;
    updateAmmoDisplay();
}

function collectCollectible(type) {
    if (type === "shield") {
        if (!shieldActive) shieldActive = true;
    } else if (type === "specialAmmo") {
        const availableTypes = Object.keys(AMMO_TYPES).filter(
            typeId => typeId !== ammoTypeId
        );
        setAmmoType(availableTypes[
            Math.floor(Math.random() * availableTypes.length)
        ]);
    } else {
        throw new Error(`Unknown collectible type: ${type}`);
    }

    SFX.orb();
    score += CONFIG.gameplay.orbScore;
}

function fire() {
    if (gameState !== GAME_STATE.GAME || ammoCount === 0 || reloadTimer > 0) return;

    SFX.weapon(ammoTypeId);

    if (ammoTypeId === "laser") {
        laserBeamTimer = ammoType.beamDuration;
        obstacles.filter(o =>
            !o.destroyed &&
            player.x + ammoType.projectileWidth / 2 > o.x &&
            player.x - ammoType.projectileWidth / 2 < o.x + o.size &&
            o.y + o.size > 0 &&
            o.y < player.y - player.size
        ).forEach(o => hitObstacle(o, true));
    } else {
        projectiles.push({
            x: player.x,
            y: player.y - player.size,
            speed: ammoType.projectileSpeed,
            width: ammoType.projectileWidth,
            height: ammoType.projectileHeight,
            color: ammoType.projectileColor
        });
    }

    if (!infiniteAmmoEnabled) ammoCount--;
    fireCooldown = ammoType.fireInterval;

    if (!infiniteAmmoEnabled && ammoCount === 0) {
        reloadTimer = ammoType.reloadFrames;
    }
    updateAmmoDisplay();
}

function togglePause() {
    if (gameState !== GAME_STATE.GAME &&
        gameState !== GAME_STATE.BOSS &&
        gameState !== GAME_STATE.PAUSE) return;

    if (gameState === GAME_STATE.PAUSE) {
        closeSettings();
        return;
    }

    openSettings("game");
}

function spawnObstacle() {
    const lane = randomLane();
    const splitsOnHit = Math.random() < CONFIG.spawning.splitObstacleChance;
    const size = splitsOnHit
        ? CONFIG.spawning.splitObstacleSize
        : CONFIG.spawning.obstacleMinSize +
            Math.random() * CONFIG.spawning.obstacleSizeRange;
    const speedRamp = Math.min(
        score / CONFIG.spawning.obstacleSpeedRampScore,
        1
    );
    const speedMultiplier = CONFIG.spawning.obstacleInitialSpeedMultiplier +
        (1 - CONFIG.spawning.obstacleInitialSpeedMultiplier) * speedRamp;

    obstacles.push({
        x: laneX(lane) - size / 2,
        y: -size,
        size,
        lane,
        splitsOnHit,
        speed: (speed + Math.random() *
            CONFIG.spawning.obstacleExtraSpeedRange) * speedMultiplier *
            (splitsOnHit ? CONFIG.spawning.splitObstacleSpeedMultiplier : 1)
    });
}

function spawnOrb() {
    const lane = randomLane();
    collectibles.push({
        x: laneX(lane),
        y: -CONFIG.spawning.orbSize,
        size: CONFIG.spawning.orbSize,
        speed: speed,
        lane,
        type: !shieldActive && Math.random() < 0.5
            ? "shield"
            : "specialAmmo"
    });
}

function spawnObstacleExplosion(obstacle) {
    const centerX = obstacle.x + obstacle.size / 2;
    const centerY = obstacle.y + obstacle.size / 2;
    const particleCount = 18;

    for (let i = 0; i < particleCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const particleSpeed = 2 + Math.random() * 5;
        const life = 18 + Math.random() * 16;

        particles.push({
            x: centerX,
            y: centerY,
            velocityX: Math.cos(angle) * particleSpeed,
            velocityY: Math.sin(angle) * particleSpeed,
            size: 2 + Math.random() * 3,
            life,
            maxLife: life,
            color: Math.random() < 0.25
                ? Colors.projectileColor
                : Colors.obstacleColor
        });
    }
}

function hitObstacle(obstacle, awardPoints) {
    if (obstacle.destroyed) return;

    obstacle.destroyed = true;
    SFX.obstacleDestroy();
    spawnObstacleExplosion(obstacle);
    if (obstacle.splitsOnHit) {
        const pieceSize = obstacle.size / 2;
        const centerY = obstacle.y + obstacle.size / 2;
        for (let i = 0; i < 4; i++) {
            const lane = randomLane();
            obstacles.push({
                x: laneX(lane) - pieceSize / 2,
                y: centerY + (Math.random() - 0.5) * obstacle.size,
                size: pieceSize,
                lane,
                speed: obstacle.speed
            });
        }
        return;
    }

    if (awardPoints) {
        const points = Math.round(obstacle.size);
        score += points;
        scorePopups.push({
            x: obstacle.x + obstacle.size / 2,
            y: obstacle.y + obstacle.size / 2,
            value: points,
            life: 45,
            maxLife: 45
        });
    }
}

function gameOver() {
    if (gameState !== GAME_STATE.GAME && gameState !== GAME_STATE.BOSS) return;
    keys.fire = false;
    keys.touchFire = false;

    stopBackgroundMusic();
    SFX.hit();
    setTimeout(() => SFX.gameOver(), CONFIG.audio.gameOverDelay);
    if (gameState === GAME_STATE.BOSS) {
        transitionToBossSubState(BOSS_SUBSTATE.DEATH);
    }
    transitionToState(GAME_STATE.DEATH);
    cancelAnimationFrame(animation);

    playerDead = true;
    deathAnimationElapsed = 0;
    deathAnimationLastTime = performance.now();
    deathFragments = [];
    for (let y = -player.size; y < player.size; y += DEATH_FRAGMENT_SIZE) {
        const halfWidth = ((y + player.size) / (player.size * 2)) * player.size;
        for (let x = -halfWidth; x <= halfWidth; x += DEATH_FRAGMENT_SIZE) {
            const centerX = x + DEATH_FRAGMENT_SIZE / 2;
            const centerY = y + DEATH_FRAGMENT_SIZE / 2;
            const directionX = centerX / player.size;
            const directionY = (centerY + player.size / 2) / player.size;
            deathFragments.push({
                x: player.x + centerX,
                y: player.y + centerY,
                velocityX: directionX * (1.5 + Math.random() * 3) +
                    (Math.random() - 0.5) * 2,
                velocityY: directionY * (1.5 + Math.random() * 3) - 1,
                size: DEATH_FRAGMENT_SIZE - 1,
                color: Math.random() < 0.18
                    ? Colors.orbColor
                    : Colors.playerColor
            });
        }
    }

    const finalScore = debugCheatsUsed ? 0 : score;
    const finalDistance = debugCheatsUsed ? 0 : Math.floor(distance);
    document.getElementById("finalScore").textContent = finalScore;
    // Display final distance
    document.getElementById("finalDistance").textContent = finalDistance;
    // Enable challenge button if beat friend
    let friendScore = 0;
    try {
        friendScore = parseInt(localStorage.getItem("friendScore")) || 0;
    } catch (error) {
        console.error("Unable to read the challenge score from local storage.", error);
    }

    if (!debugCheatsUsed && finalScore > friendScore) {
        document.getElementById("challengeBtn").disabled = false;
        document.getElementById("challengeBtn").textContent = "CHALLENGE";
    } else {
        document.getElementById("challengeBtn").disabled = true;
        document.getElementById("challengeBtn").textContent =
            debugCheatsUsed ? "CHEATS USED" : "YOU LOST";
    }

    deathAnimationActive = true;
    animation = requestAnimationFrame(deathAnimationLoop);
}

function deathAnimationLoop(time) {
    if (gameState !== GAME_STATE.DEATH || !deathAnimationActive) return;

    const dt = Math.min(
        (time - deathAnimationLastTime) / CONFIG.gameplay.dtFrameScale,
        CONFIG.gameplay.maxDt
    );
    deathAnimationElapsed += time - deathAnimationLastTime;
    deathAnimationLastTime = time;

    deathFragments.forEach(fragment => {
        fragment.x += fragment.velocityX * dt;
        fragment.y += fragment.velocityY * dt;
        fragment.velocityY += 0.12 * dt;
    });

    draw();
    if (deathAnimationElapsed >= DEATH_ANIMATION_DURATION) {
        deathAnimationActive = false;
        const gameOverScreen = document.getElementById("gameOver");
        gameOverScreen.classList.add("show");
        playGlitchIn(gameOverScreen);
        return;
    }

    animation = requestAnimationFrame(deathAnimationLoop);
}

function loop(time) {
    if (gameState !== GAME_STATE.GAME) return;

    const dt = Math.min(
        (time - lastTime) / CONFIG.gameplay.dtFrameScale,
        CONFIG.gameplay.maxDt
    );
    lastTime = time;

    update(dt);
    draw();

    if (gameState === GAME_STATE.GAME) animation = requestAnimationFrame(loop);
}

function update(dt) {
    const difficulty = document.getElementById("difficulty").value;

    const multiplier = CONFIG.gameplay.difficultyMultipliers[difficulty] ??
        CONFIG.gameplay.difficultyMultipliers.normal;

    if (specialAmmoTimer > 0) {
        specialAmmoTimer = Math.max(0, specialAmmoTimer - dt);
        if (specialAmmoTimer === 0) setAmmoType(DEFAULT_AMMO_TYPE);
    }

    if (touchLaneReleased) {
        player.lane = Math.round(player.lane);
        touchLaneReleased = false;
    }

    const keyboardDirection = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (keyboardDirection) {
        if (!keyboardMovementActive) {
            keyboardMovementStartLane = Math.round(player.lane);
        }
        player.lane = Math.max(
            0,
            Math.min(
                CONFIG.gameplay.laneCount - 1,
                player.lane + keyboardDirection * KEYBOARD_LANES_PER_FRAME * dt
            )
        );
        keyboardLastDirection = keyboardDirection;
        keyboardMovementActive = true;
    } else if (activeTouchPointerId !== null) {
        const laneWidth = W / CONFIG.gameplay.laneCount;
        player.lane = Math.max(
            0,
            Math.min(
                CONFIG.gameplay.laneCount - 1,
                touchLaneOrigin + (touchTargetX - touchJoystickOriginX) / laneWidth
            )
        );
        keyboardMovementActive = false;
    } else {
        if (keyboardMovementActive) {
            let settledLane = Math.round(player.lane);
            if (settledLane === keyboardMovementStartLane &&
                player.lane !== keyboardMovementStartLane) {
                settledLane = keyboardMovementStartLane + keyboardLastDirection;
            }
            player.lane = Math.max(
                0,
                Math.min(CONFIG.gameplay.laneCount - 1, settledLane)
            );
        }
        keyboardMovementActive = false;
    }
    const laneTargetX = laneX(player.lane);
    player.x += (laneTargetX - player.x) * (1 - Math.pow(0.35, dt));

    // The game gets progressively faster as your score rises.
    speed = (CONFIG.gameplay.baseSpeed +
        score / CONFIG.gameplay.speedScoreFactor) * multiplier;

    if (reloadTimer > 0) {
        reloadTimer = Math.max(0, reloadTimer - dt);
        if (reloadTimer === 0) ammoCount = ammoType.capacity;
        updateAmmoDisplay();
    }

    fireCooldown = Math.max(0, fireCooldown - dt);
    laserBeamTimer = Math.max(0, laserBeamTimer - dt);
    if (ammoTypeId !== "singleShot" &&
        (keys.fire || keys.touchFire) &&
        fireCooldown === 0 && reloadTimer === 0) {
        fire();
    }

    spawnTimer += dt;
    // Obstacles arrive more frequently, especially at higher scores.
    const spawnInterval = Math.max(
        CONFIG.spawning.spawnIntervalMinimum,
        CONFIG.spawning.spawnIntervalBase -
            score / CONFIG.spawning.spawnIntervalScoreFactor
    );
    if (spawnTimer > spawnInterval / multiplier) {
        spawnObstacle();
        spawnTimer = 0;
    }

    orbTimer += dt;
    if (orbTimer > CONFIG.spawning.orbSpawnInterval) {
        spawnOrb();
        orbTimer = 0;
    }

    obstacles.forEach(o => {
        o.y += o.speed * dt;
    });

    projectiles.forEach(projectile => {
        projectile.y -= projectile.speed * dt;
        const struckObstacle = obstacles.find(o =>
            !o.destroyed &&
            projectile.x + projectile.width / 2 > o.x &&
            projectile.x - projectile.width / 2 < o.x + o.size &&
            projectile.y < o.y + o.size &&
            projectile.y + projectile.height > o.y
        );
        if (struckObstacle) {
            hitObstacle(struckObstacle, true);
            projectile.hit = true;
        }
    });

    obstacles = obstacles.filter(o => !o.destroyed);
    projectiles = projectiles.filter(p => !p.hit && p.y + p.height > 0);

    particles.forEach(particle => {
        particle.x += particle.velocityX * dt;
        particle.y += particle.velocityY * dt;
        particle.life -= dt;
    });
    particles = particles.filter(particle => particle.life > 0);

    scorePopups.forEach(popup => {
        popup.y -= 1.2 * dt;
        popup.life -= dt;
    });
    scorePopups = scorePopups.filter(popup => popup.life > 0);

    obstacles.forEach(o => {
        const hit =
            Math.abs(player.x - (o.x + o.size / 2)) < player.size + o.size / 2 &&
            Math.abs(player.y - (o.y + o.size / 2)) < player.size + o.size / 2;

        if (hit && !o.destroyed) {
            if (!invincibilityEnabled) {
                if (shieldActive) {
                    shieldActive = false;
                    hitObstacle(o, false);
                } else {
                    gameOver();
                }
            }
        }
    });

    collectibles.forEach(o => {
        o.y += o.speed * dt;

        const distance = Math.hypot(player.x - o.x, player.y - o.y);

        if (distance < player.size + o.size) {
            o.collected = true;
            orbTimer = 0;

            collectCollectible(o.type);
        }
    });

    obstacles = obstacles.filter(o =>
        !o.destroyed &&
        o.y < H + CONFIG.collision.obstacleOffscreenMargin
    );
    collectibles = collectibles.filter(o =>
        o.y < H + CONFIG.collision.collectibleOffscreenMargin &&
        !o.collected
    );

    distance += CONFIG.gameplay.distancePerFrame * dt;
    document.getElementById("score").textContent = score;
    document.getElementById("distance").textContent = Math.floor(distance);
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

