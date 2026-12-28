const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let W, H;
let running = false;
let paused = false;
let animation;
let score = 0;
let orbCount = 0;
let speed = 4;
let obstacles = [];
let collectibles = [];
let particles = [];
let lastTime = 0;
let spawnTimer = 0;
let orbTimer = 0;
let keys = {};

const player = {
    x: 0,
    y: 0,
    size: 22,
    speed: 6
};

function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    player.y = H - 110;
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
    speed = 4;
    spawnTimer = 0;
    orbTimer = 0;
    paused = false;

    player.x = W / 2;
    player.y = H - 110;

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
    if (["ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
    }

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

function randomX() {
    return 30 + Math.random() * (W - 60);
}

function spawnObstacle() {
    const size = 29 + Math.random() * 30;

    obstacles.push({
        x: randomX(),
        y: -size,
        size,
        speed: speed + Math.random() * 3.2
    });
}

function spawnOrb() {
    collectibles.push({
        x: randomX(),
        y: -20,
        size: 10,
        speed: speed
    });
}


function gameOver() {
    if (!running) return;
    stopBackgroundMusic();
    SFX.hit();
    setTimeout(() => SFX.gameOver(), 180);
    running = false;
    cancelAnimationFrame(animation);

    document.getElementById("finalScore").textContent = score;
    document.getElementById("gameOver").classList.add("show");
}

function loop(time) {
    if (!running || paused) return;

    const dt = Math.min((time - lastTime) / 16.67, 2);
    lastTime = time;

    update(dt);
    draw();

    animation = requestAnimationFrame(loop);
}

function update(dt) {
    const difficulty = document.getElementById("difficulty").value;

    let multiplier = difficulty === "easy" ? .85 :
                     difficulty === "hard" ? 1.75 :
                     difficulty === "nightmare" ? 2.2 : 1.25;

    if (keys.left) player.x -= player.speed * dt;
    if (keys.right) player.x += player.speed * dt;

    player.x = Math.max(player.size, Math.min(W - player.size, player.x));

    // The game gets progressively faster as your score rises.
    speed = (4.8 + score / 650) * multiplier;

    spawnTimer += dt;
    orbTimer += dt;

    // Obstacles arrive more frequently, especially at higher scores.
    const spawnInterval = Math.max(13, 48 - score / 115);
    if (spawnTimer > spawnInterval / multiplier) {
        spawnObstacle();
        spawnTimer = 0;
    }

    if (orbTimer > 85) {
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
            score += 100;
            document.getElementById("orbs").textContent = orbCount;
        }
    });

    obstacles = obstacles.filter(o => o.y < H + 60);
    collectibles = collectibles.filter(o => o.y < H + 40 && !o.collected);

    score += Math.floor(dt);
    document.getElementById("score").textContent = score;
}

