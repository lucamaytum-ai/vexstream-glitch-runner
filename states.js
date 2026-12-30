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
    BOTS: "BOTS",
    LASER: "LASER",
    RELOAD: "RELOAD",
    CANNON: "CANNON",
    DEATH: "DEATH",
    RETREAT: "RETREAT"
});
const BOSS_SUBSTATE_TRANSITIONS = {
    ENTER: ["BOTS", "LASER", "DEATH"],
    BOTS: ["LASER", "DEATH"],
    LASER: ["RELOAD", "DEATH"],
    RELOAD: ["CANNON", "DEATH"],
    CANNON: ["LASER", "DEATH"],
    DEATH: ["RETREAT"],
    RETREAT: []
};
const BOSS_STATE = BOSS_SUBSTATE;
let gameState = GAME_STATE.MENU;
let bossSubState = BOSS_SUBSTATE.ENTER;
let bossState = BOSS_SUBSTATE.ENTER;
let pauseReturnState = GAME_STATE.GAME;
let score = 0;
let distance = 0;
let levelStartDistance = 0;
let currentLevel = 1;
let shieldActive = false;
let playerLives = 0;
let playerInvincibilityTimer = 0;
let speed = CONFIG.gameplay.initialSpeed;
let obstacles = [];
let collectibles = [];
let projectiles = [];
let boss = null;
let bossBots = [];
let bossProjectiles = [];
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
    if (boss) {
        boss.width = Math.min(
            player.size * CONFIG.boss.widthInPlayerSizes,
            W * 0.88
        );
        boss.height = boss.width * CONFIG.boss.heightRatio;
        boss.x = (W - boss.width) / 2;
        boss.targetX = boss.x;
        boss.targetY = -boss.height * 0.4;
        boss.movementTargetY = boss.targetY;
    }
    bossBots.forEach(bot => {
        bot.x = boss.x + boss.width *
            (bot.slot + 1) / (CONFIG.boss.botCount + 1);
        bot.targetX = bot.x;
        bot.targetY = H * CONFIG.boss.botTargetHeight;
    });
}

window.addEventListener("resize", resize);
resize();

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
