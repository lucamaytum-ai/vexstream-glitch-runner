const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let W, H;
let running = false;
let paused = false;
let animation;
let score = 0;
let orbCount = 0;
let speed = CONFIG.gameplay.initialSpeed;
let obstacles = [];
let collectibles = [];
let particles = [];
let lastTime = 0;
let spawnTimer = 0;
let orbTimer = 0;

const player = {
    x: 0,
    y: 0,
    size: CONFIG.player.size,
    speed: CONFIG.player.speed,
    velocityX: 0
};

function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    player.y = H - CONFIG.player.bottomOffset;
    if (!player.x) player.x = W / 2;
}

window.addEventListener("resize", resize);
resize();

function showScreen(id) {
    SFX.click();
    document.querySelectorAll(".screen").forEach(s => {
        s.classList.remove("active");
    });

    document.getElementById(id).classList.add("active");

    if (id !== "game") {
        running = false;
        cancelAnimationFrame(animation);
    }
}

function startGame() {
    SFX.start();
    startBackgroundMusic();
    showScreen("game");

    score = 0;
    orbCount = 0;
    obstacles = [];
    collectibles = [];
    particles = [];
    speed = CONFIG.gameplay.initialSpeed;
    spawnTimer = 0;
    orbTimer = 0;
    paused = false;

    player.x = W / 2;
    player.y = H - CONFIG.player.bottomOffset;
    player.velocityX = 0;

    document.getElementById("score").textContent = "0";
    document.getElementById("orbs").textContent = "0";
    document.getElementById("gameOver").classList.remove("show");

    running = true;
    lastTime = performance.now();
    animation = requestAnimationFrame(loop);
}

function togglePause() {
    if (!running) return;

    paused = !paused;
    paused ? (SFX.pause(), backgroundMusic.pause()) : (SFX.resume(), startBackgroundMusic());
    document.getElementById("pauseBtn").textContent =
        paused ? "RESUME" : "PAUSE";

    if (!paused) {
        lastTime = performance.now();
        animation = requestAnimationFrame(loop);
    } else {
        cancelAnimationFrame(animation);
    }
}

function randomX() {
    const margin = CONFIG.spawning.edgeMargin;
    return margin + Math.random() * (W - margin * 2);
}

function spawnObstacle() {
    const size = CONFIG.spawning.obstacleMinSize +
        Math.random() * CONFIG.spawning.obstacleSizeRange;
    const speedRamp = Math.min(
        score / CONFIG.spawning.obstacleSpeedRampScore,
        1
    );
    const speedMultiplier = CONFIG.spawning.obstacleInitialSpeedMultiplier +
        (1 - CONFIG.spawning.obstacleInitialSpeedMultiplier) * speedRamp;

    obstacles.push({
        x: randomX(),
        y: -size,
        size,
        speed: (speed + Math.random() *
            CONFIG.spawning.obstacleExtraSpeedRange) * speedMultiplier
    });
}

function spawnOrb() {
    collectibles.push({
        x: randomX(),
        y: -CONFIG.spawning.orbSize,
        size: CONFIG.spawning.orbSize,
        speed: speed
    });
}


function gameOver() {
    if (!running) return;
    stopBackgroundMusic();
    SFX.hit();
    setTimeout(() => SFX.gameOver(), CONFIG.audio.gameOverDelay);
    running = false;
    cancelAnimationFrame(animation);

    document.getElementById("finalScore").textContent = score;
    document.getElementById("gameOver").classList.add("show");
}

function loop(time) {
    if (!running || paused) return;

    const dt = Math.min(
        (time - lastTime) / CONFIG.gameplay.dtFrameScale,
        CONFIG.gameplay.maxDt
    );
    lastTime = time;

    update(dt);
    draw();

    animation = requestAnimationFrame(loop);
}

function update(dt) {
    const difficulty = document.getElementById("difficulty").value;

    const multiplier = CONFIG.gameplay.difficultyMultipliers[difficulty] ??
        CONFIG.gameplay.difficultyMultipliers.normal;

    const inputDirection = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const targetVelocity = inputDirection * player.speed;
    const reversing = player.velocityX * targetVelocity < 0;
    const rate = inputDirection === 0 || reversing
        ? CONFIG.player.deceleration
        : CONFIG.player.acceleration;
    const velocityDelta = targetVelocity - player.velocityX;
    player.velocityX += Math.sign(velocityDelta) *
        Math.min(Math.abs(velocityDelta), rate * dt);

    player.x += player.velocityX * dt;
    if (player.x < player.size || player.x > W - player.size) {
        player.x = Math.max(player.size, Math.min(W - player.size, player.x));
        player.velocityX = 0;
    }

    // The game gets progressively faster as your score rises.
    speed = (CONFIG.gameplay.baseSpeed +
        score / CONFIG.gameplay.speedScoreFactor) * multiplier;

    spawnTimer += dt;
    orbTimer += dt;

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

    if (orbTimer > CONFIG.spawning.orbSpawnInterval) {
        spawnOrb();
        orbTimer = 0;
    }

    obstacles.forEach(o => {
        o.y += o.speed * dt;

        const hit =
            Math.abs(player.x - (o.x + o.size / 2)) < player.size + o.size / 2 &&
            Math.abs(player.y - (o.y + o.size / 2)) < player.size + o.size / 2;

        if (hit) gameOver();
    });

    collectibles.forEach(o => {
        o.y += o.speed * dt;

        const distance = Math.hypot(player.x - o.x, player.y - o.y);

        if (distance < player.size + o.size) {
            o.collected = true;
            orbCount++;
            SFX.orb();
            score += CONFIG.gameplay.orbScore;
            document.getElementById("orbs").textContent = orbCount;
        }
    });

    obstacles = obstacles.filter(o =>
        o.y < H + CONFIG.collision.obstacleOffscreenMargin
    );
    collectibles = collectibles.filter(o =>
        o.y < H + CONFIG.collision.collectibleOffscreenMargin && !o.collected
    );

    score += CONFIG.gameplay.scorePerFrame * Math.floor(dt);
    document.getElementById("score").textContent = score;
}

