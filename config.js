const CONFIG = Object.freeze({
    player: {
        size: 22,
        bottomOffset: 110
    },
    gameplay: {
        laneCount: 5,
        initialSpeed: 4,
        baseSpeed: 4.8,
        speedScoreFactor: 650,
        dtFrameScale: 16.67,
        maxDt: 2,
        distancePerFrame: 1,
        orbScore: 100,
        specialAmmoDuration: 600,
        easyLives: 3,
        easyHitInvincibilityFrames: 90,
        difficultyMultipliers: {
            easy: 0.85,
            normal: 1.25,
            hard: 1.75,
            nightmare: 2.2
        }
    },
    levels: [
        {
            distanceScale: 1,
            winDistance: 2000
        },
        {
            distanceScale: 1,
            winDistance: 2000
        }
    ],
    spawning: {
        obstacleMinSize: 29,
        obstacleSizeRange: 30,
        splitObstacleChance: 0.3,
        splitObstacleSize: 72,
        splitObstacleSpeedMultiplier: 0.6,
        splitAnimationFrames: 12,
        obstacleExtraSpeedRange: 3.2,
        obstacleInitialSpeedMultiplier: 0.65,
        obstacleSpeedRampScore: 5000,
        orbSize: 10,
        orbSpawnInterval: 300,
        spawnIntervalBase: 90,
        spawnIntervalMinimum: 24,
        spawnIntervalScoreFactor: 50
    },
    boss: {
        widthInPlayerSizes: 30,
        heightRatio: 1,
        botCount: 3,
        botSizeInPlayerSizes: 0.9,
        botSpeed: 3.2,
        botTargetHeight: 0.52,
        botAimToleranceInPlayerSizes: 1,
        botMinFiringDistanceInPlayerSizes: 4,
        botMovementTargetFrames: [90, 180],
        botOffscreenChance: 0.3,
        enterSpeed: 0.8,
        movementTargetFrames: [90, 160],
        movementSpeed: 0.018,
        movementVerticalRange: [-0.4, -0.15],
        health: 36,
        shieldHealth: 36,
        laserChargeFrames: 45,
        laserActiveFrames: 42,
        reloadFrames: 65,
        cannonPhaseFrames: 120,
        cannonFireWindow: [30, 80],
        laserAmmoType: "laser",
        cannonAmmoType: "machineGun",
        deathFrames: 90,
        deathExplosionIntervalFrames: 12,
        retreatSpeed: 7.5,
        showCurrentState: false,
        showHealthBar: true
    },
    collision: {
        obstacleOffscreenMargin: 60,
        collectibleOffscreenMargin: 40
    },
    colors: {
        background: "#050505",
        glowStart: "#25050b",
        glowEnd: "#030303",
        glitch: "rgba(255,0,30,.10)",
        shadowColor: "#ff001e",
        playerColor: "#ff263b",
        obstacleColor: "#a90019",
        splitObstacleColor: "#e00024",
        obstacleInner: "#090909",
        orbColor: "#55ff68",
        shieldOrbColor: "#00d9ff",
        orbInner: "#ffffff",
        projectileColor: "#fff2a6",
        bossHull: "#080809",
        bossPanel: "#171719",
        bossHighlight: "#303034",
        bossLaser: "#72f6ff",
        bossShield: "#ace1ff",
        bossProjectile: "#ff6a1a"
    },
    rendering: {
        playerShadowBlur: 25,
        obstacleShadowBlur: 15,
        obstacleInnerInset: 5,
        orbShadowBlur: 20,
        orbInnerRadius: 4,
        glowInnerRadius: 20,
        glitchLineCount: 12,
        glitchLineSpacing: 100,
        glitchLineSpeed: 0.04,
        glitchLineHeight: 2
    },
    audio: {
        gameOverDelay: 180
    }
});

function getLevelConfig(levelNumber) {
    if (!Number.isSafeInteger(levelNumber) || levelNumber < 1) {
        throw new Error(`Unknown level: ${levelNumber}`);
    }

    return CONFIG.levels[Math.min(levelNumber - 1, CONFIG.levels.length - 1)];
}

const GameConfig = CONFIG;
const Colors = CONFIG.colors;
const IsDebug = true;
const DebugStates = false;
