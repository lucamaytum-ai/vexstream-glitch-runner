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
            typeId => typeId !== DEFAULT_AMMO_TYPE &&
                typeId !== ammoTypeId
        );
        if (availableTypes.length > 0) {
            setAmmoType(availableTypes[
                Math.floor(Math.random() * availableTypes.length)
            ]);
        }
    } else {
        throw new Error(`Unknown collectible type: ${type}`);
    }

    SFX.orb();
    score += CONFIG.gameplay.orbScore;
}

function updateLivesDisplay() {
    const easyMode = document.getElementById("difficulty").value === "easy";
    document.getElementById("livesHud").hidden = !easyMode;
    document.getElementById("lives").textContent = playerLives;
}

function damagePlayer() {
    if (invincibilityEnabled || playerInvincibilityTimer > 0) return;
    if (shieldActive) {
        shieldActive = false;
        return;
    }

    if (document.getElementById("difficulty").value !== "easy") {
        gameOver();
        return;
    }

    playerLives--;
    updateLivesDisplay();
    if (playerLives <= 0) {
        gameOver();
        return;
    }

    playerInvincibilityTimer = CONFIG.gameplay.easyHitInvincibilityFrames;
}

function fire() {
    if ((gameState !== GAME_STATE.GAME && gameState !== GAME_STATE.BOSS) ||
        ammoCount === 0 || reloadTimer > 0) return;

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
        if (gameState === GAME_STATE.BOSS &&
            boss && bossSubState !== BOSS_SUBSTATE.ENTER &&
            player.x + ammoType.projectileWidth / 2 > boss.x &&
            player.x - ammoType.projectileWidth / 2 < boss.x + boss.width &&
            boss.y + boss.height > 0) {
            hitBoss(player.x, boss.y + boss.height * 0.8);
        }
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

function startBossEncounter() {
    if (gameState !== GAME_STATE.GAME) return;

    collectibles = [];
    bossBots = [];
    bossProjectiles = [];
    const width = Math.min(
        player.size * CONFIG.boss.widthInPlayerSizes,
        W * 0.88
    );
    const height = width * CONFIG.boss.heightRatio;
    boss = {
        x: 0,
        y: -height,
        width,
        height,
        targetY: -height * 0.4,
        health: CONFIG.boss.health,
        maxHealth: CONFIG.boss.health,
        shieldHealth: CONFIG.boss.shieldHealth,
        maxShieldHealth: CONFIG.boss.shieldHealth,
        shieldFlashTimer: 0,
        phaseTimer: 0,
        movementTimer: 0,
        laserBeamTimer: 0,
        targetX: (W - width) / 2,
        movementTargetY: -height * 0.4,
        nextMoveFrame: 0,
        nextCannonSide: -1,
        laserTargetX: player.x,
        nextDeathExplosionFrame: 0
    };
    boss.x = (W - boss.width) / 2;
    boss.nextMoveFrame = CONFIG.boss.movementTargetFrames[0];
    transitionToState(GAME_STATE.BOSS);
}

function spawnBossCannonShots() {
    const ammoType = AMMO_TYPES[CONFIG.boss.cannonAmmoType];
    const cannonOffset = boss.width * 0.075;

    SFX.weapon(CONFIG.boss.cannonAmmoType);
    bossProjectiles.push({
        x: boss.x + boss.width / 2 + boss.nextCannonSide * cannonOffset,
        y: boss.y + boss.height * 0.94,
        speed: ammoType.projectileSpeed,
        width: ammoType.projectileWidth,
        height: ammoType.projectileHeight,
        color: ammoType.projectileColor
    });
    boss.nextCannonSide *= -1;
}

function spawnBossBots() {
    const botSize = player.size * CONFIG.boss.botSizeInPlayerSizes;
    bossBots = Array.from({ length: CONFIG.boss.botCount }, (_, slot) => ({
        x: boss.x + boss.width * (slot + 1) /
            (CONFIG.boss.botCount + 1),
        y: Math.min(
            boss.y + boss.height * 0.82,
            H * CONFIG.boss.botTargetHeight
        ),
        targetY: H * CONFIG.boss.botTargetHeight,
        targetX: boss.x + boss.width * (slot + 1) /
            (CONFIG.boss.botCount + 1),
        size: botSize,
        slot,
        movementTimer: 0,
        nextMoveFrame: CONFIG.boss.botMovementTargetFrames[0],
        targetOffscreen: false,
        alive: true
    }));
    boss.botFireCursor = 0;
    boss.botReloadTimer = AMMO_TYPES.singleShot.reloadFrames;
}

function fireBossBotShot() {
    let bot;
    for (let offset = 0; offset < bossBots.length; offset++) {
        const index = (boss.botFireCursor + offset) % bossBots.length;
        const candidate = bossBots[index];
        const distanceToPlayer = player.y - (candidate.y + candidate.size);
        const visible = candidate.x + candidate.size > 0 &&
            candidate.x - candidate.size < W &&
            candidate.y + candidate.size > 0 &&
            candidate.y - candidate.size < H;
        const aligned = Math.abs(candidate.x - player.x) <=
            player.size * CONFIG.boss.botAimToleranceInPlayerSizes;
        const farEnough = distanceToPlayer >=
            player.size * CONFIG.boss.botMinFiringDistanceInPlayerSizes;
        if (candidate.alive && visible && aligned && farEnough) {
            bot = bossBots[index];
            boss.botFireCursor = (index + 1) % bossBots.length;
            break;
        }
    }
    if (!bot) return;

    const ammoType = AMMO_TYPES.singleShot;
    const originY = bot.y + bot.size;
    SFX.weapon("singleShot");
    bossProjectiles.push({
        x: bot.x,
        y: originY,
        speed: ammoType.projectileSpeed,
        velocityX: 0,
        velocityY: ammoType.projectileSpeed,
        width: ammoType.projectileWidth,
        height: ammoType.projectileHeight,
        color: ammoType.projectileColor
    });
    boss.botReloadTimer = ammoType.reloadFrames;
}

function moveBossBot(bot, dt) {
    bot.movementTimer += dt;
    const offscreen = bot.x < -bot.size || bot.x > W + bot.size ||
        bot.y < -bot.size || bot.y > H + bot.size;
    if (bot.targetOffscreen && offscreen) {
        bot.targetOffscreen = false;
        bot.nextMoveFrame = bot.movementTimer;
    }

    if (!bot.targetOffscreen && bot.movementTimer >= bot.nextMoveFrame) {
        const [minimum, maximum] = CONFIG.boss.botMovementTargetFrames;
        const visibleTargetY = Math.max(
            bot.size,
            Math.min(H - bot.size, player.y - bot.size * 3)
        );
        if (offscreen) {
            bot.targetX = bot.size + Math.random() *
                Math.max(0, W - bot.size * 2);
            bot.targetY = bot.size + Math.random() *
                Math.max(0, visibleTargetY - bot.size);
            bot.targetOffscreen = false;
        } else if (Math.random() < CONFIG.boss.botOffscreenChance) {
            const exitSide = Math.floor(Math.random() * 4);
            bot.targetX = bot.x;
            bot.targetY = bot.y;
            if (exitSide === 0) bot.targetX = -bot.size * 2;
            if (exitSide === 1) bot.targetX = W + bot.size * 2;
            if (exitSide === 2) bot.targetY = -bot.size * 2;
            if (exitSide === 3) bot.targetY = H + bot.size * 2;
            bot.targetOffscreen = true;
        } else {
            bot.targetX = bot.size + Math.random() *
                Math.max(0, W - bot.size * 2);
            bot.targetY = bot.size + Math.random() *
                Math.max(0, visibleTargetY - bot.size);
        }
        bot.nextMoveFrame = bot.movementTimer +
            minimum + Math.random() * (maximum - minimum);
    }

    const deltaX = bot.targetX - bot.x;
    const deltaY = bot.targetY - bot.y;
    const distance = Math.hypot(deltaX, deltaY);
    if (distance > 0) {
        const movement = Math.min(1, CONFIG.boss.botSpeed * dt / distance);
        bot.x += deltaX * movement;
        bot.y += deltaY * movement;
    }
}

function updateBoss(dt) {
    if (!boss) return;
    boss.phaseTimer += dt;
    boss.movementTimer += dt;
    boss.shieldFlashTimer = Math.max(0, boss.shieldFlashTimer - dt);
    if (boss.movementTimer >= boss.nextMoveFrame) {
        const [minimum, maximum] = CONFIG.boss.movementTargetFrames;
        const verticalRange = CONFIG.boss.movementVerticalRange;
        boss.targetX = Math.random() * Math.max(0, W - boss.width);
        boss.movementTargetY = boss.height * (
            verticalRange[0] +
            Math.random() * (verticalRange[1] - verticalRange[0])
        );
        boss.nextMoveFrame = boss.movementTimer +
            minimum + Math.random() * (maximum - minimum);
    }
    boss.x += (boss.targetX - boss.x) *
        (1 - Math.pow(1 - CONFIG.boss.movementSpeed, dt));
    if (bossSubState !== BOSS_SUBSTATE.ENTER) {
        if (bossSubState !== BOSS_SUBSTATE.DEATH &&
            bossSubState !== BOSS_SUBSTATE.RETREAT) {
            boss.y += (boss.movementTargetY - boss.y) *
                (1 - Math.pow(1 - CONFIG.boss.movementSpeed, dt));
        }
    }
    boss.laserBeamTimer = Math.max(0, boss.laserBeamTimer - dt);

    if (bossSubState === BOSS_SUBSTATE.ENTER) {
        boss.y = Math.min(
            boss.targetY,
            boss.y + CONFIG.boss.enterSpeed * dt
        );
        if (boss.y >= boss.targetY) {
            boss.phaseTimer = 0;
            if (currentLevel >= 2) {
                spawnBossBots();
                transitionToBossSubState(BOSS_SUBSTATE.BOTS);
            } else {
                boss.nextLaserShotFrame = CONFIG.boss.laserChargeFrames;
                boss.laserTargetX = player.x;
                transitionToBossSubState(BOSS_SUBSTATE.LASER);
            }
        }
    } else if (bossSubState === BOSS_SUBSTATE.BOTS) {
        bossBots.forEach(bot => {
            moveBossBot(bot, dt);
        });
        if (bossBots.every(bot => !bot.alive)) {
            bossBots = [];
            boss.phaseTimer = 0;
            boss.nextLaserShotFrame = CONFIG.boss.laserChargeFrames;
            boss.laserTargetX = player.x;
            transitionToBossSubState(BOSS_SUBSTATE.LASER);
        } else {
            boss.botReloadTimer = Math.max(0, boss.botReloadTimer - dt);
            if (boss.botReloadTimer === 0) fireBossBotShot();
        }
    } else if (bossSubState === BOSS_SUBSTATE.LASER) {
        if (boss.phaseTimer >=
            CONFIG.boss.laserChargeFrames + CONFIG.boss.laserActiveFrames) {
            boss.phaseTimer = 0;
            transitionToBossSubState(BOSS_SUBSTATE.RELOAD);
        }
    } else if (bossSubState === BOSS_SUBSTATE.RELOAD) {
        if (boss.phaseTimer >= CONFIG.boss.reloadFrames) {
            boss.phaseTimer = 0;
            boss.nextCannonShotFrame = CONFIG.boss.cannonFireWindow[0];
            transitionToBossSubState(BOSS_SUBSTATE.CANNON);
        }
    } else if (bossSubState === BOSS_SUBSTATE.CANNON) {
        if (boss.phaseTimer >= boss.nextCannonShotFrame &&
            boss.phaseTimer < CONFIG.boss.cannonFireWindow[1]) {
            spawnBossCannonShots();
            boss.nextCannonShotFrame +=
                AMMO_TYPES[CONFIG.boss.cannonAmmoType].fireInterval;
        }
        if (boss.phaseTimer >= CONFIG.boss.cannonPhaseFrames) {
            boss.phaseTimer = 0;
            boss.nextLaserShotFrame = CONFIG.boss.laserChargeFrames;
            boss.laserTargetX = player.x;
            transitionToBossSubState(BOSS_SUBSTATE.LASER);
        }
    } else if (bossSubState === BOSS_SUBSTATE.DEATH) {
        if (boss.phaseTimer >= boss.nextDeathExplosionFrame) {
            spawnBossExplosion(
                boss.x + Math.random() * boss.width,
                boss.y + Math.random() * boss.height
            );
            boss.nextDeathExplosionFrame +=
                CONFIG.boss.deathExplosionIntervalFrames;
        }
        if (boss.phaseTimer >= CONFIG.boss.deathFrames) {
            boss.phaseTimer = 0;
            transitionToBossSubState(BOSS_SUBSTATE.RETREAT);
        }
    } else if (bossSubState === BOSS_SUBSTATE.RETREAT) {
        boss.y -= CONFIG.boss.retreatSpeed * dt;
        if (boss.y + boss.height < 0) {
            advanceToNextLevel();
            return;
        }
    }

    const laserIsActive = bossSubState === BOSS_SUBSTATE.LASER &&
        boss.phaseTimer >= CONFIG.boss.laserChargeFrames;
    const laserAmmoType = AMMO_TYPES[CONFIG.boss.laserAmmoType];
    if (laserIsActive &&
        boss.phaseTimer >= boss.nextLaserShotFrame) {
        SFX.weapon(CONFIG.boss.laserAmmoType);
        boss.laserBeamTimer = laserAmmoType.beamDuration;
        boss.nextLaserShotFrame += laserAmmoType.fireInterval;
        if (boss.laserTargetX + laserAmmoType.projectileWidth / 2 >
                player.x - player.size &&
            boss.laserTargetX - laserAmmoType.projectileWidth / 2 <
                player.x + player.size &&
            !invincibilityEnabled &&
            playerInvincibilityTimer === 0) {
            damagePlayer();
            if (gameState === GAME_STATE.DEATH) return;
        }
    }

    bossProjectiles.forEach(projectile => {
        projectile.x += (projectile.velocityX || 0) * dt;
        projectile.y += projectile.velocityY === undefined
            ? projectile.speed * dt
            : projectile.velocityY * dt;
        const hit = projectile.x + projectile.width / 2 >
                player.x - player.size &&
            projectile.x - projectile.width / 2 <
                player.x + player.size &&
            projectile.y < player.y + player.size &&
            projectile.y + projectile.height > player.y - player.size;
        if (hit && !invincibilityEnabled &&
            playerInvincibilityTimer === 0) {
            damagePlayer();
            projectile.hit = true;
        }
    });
    bossProjectiles = bossProjectiles.filter(projectile =>
        !projectile.hit &&
        projectile.x + projectile.width > 0 &&
        projectile.x - projectile.width < W &&
        projectile.y < H + projectile.height &&
        projectile.y + projectile.height > 0
    );
}

function hitBoss(impactX, impactY) {
    if (!boss || bossSubState === BOSS_SUBSTATE.ENTER ||
        bossSubState === BOSS_SUBSTATE.DEATH ||
        bossSubState === BOSS_SUBSTATE.RETREAT) return;

    if (boss.shieldHealth > 0) {
        boss.shieldHealth = Math.max(0, boss.shieldHealth - 1);
        boss.shieldFlashTimer = 8;
        return;
    }

    boss.health = Math.max(0, boss.health - 1);
    spawnBossExplosion(impactX, impactY);
    if (boss.health === 0) {
        boss.phaseTimer = 0;
        bossProjectiles = [];
        transitionToBossSubState(BOSS_SUBSTATE.DEATH);
    }
}

function spawnBossExplosion(impactX, impactY) {
    const centerX = Math.max(boss.x, Math.min(boss.x + boss.width, impactX));
    const centerY = Math.max(boss.y, Math.min(boss.y + boss.height, impactY));
    const particleCount = 7;

    for (let i = 0; i < particleCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const particleSpeed = 1 + Math.random() * 2.5;
        const life = 7 + Math.random() * 6;

        particles.push({
            x: centerX,
            y: centerY,
            velocityX: Math.cos(angle) * particleSpeed,
            velocityY: Math.sin(angle) * particleSpeed,
            size: 1 + Math.random() * 2,
            life,
            maxLife: life,
            color: Math.random() < 0.5
                ? Colors.bossLaser
                : Colors.playerColor
        });
    }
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
        const centerX = obstacle.x + pieceSize;
        const centerY = obstacle.y + obstacle.size / 2;
        for (let i = 0; i < 4; i++) {
            const column = i % 2;
            const row = Math.floor(i / 2);
            const startX = centerX - pieceSize / 2;
            const startY = centerY - pieceSize / 2;
            obstacles.push({
                x: startX,
                y: startY,
                size: pieceSize,
                lane: obstacle.lane,
                speed: obstacle.speed,
                splitAnimation: {
                    startX,
                    startY,
                    targetX: obstacle.x + column * pieceSize,
                    targetY: obstacle.y + row * pieceSize,
                    elapsed: 0
                }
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

function advanceToNextLevel() {
    if (gameState !== GAME_STATE.BOSS) return;

    currentLevel++;
    levelStartDistance = distance;
    boss = null;
    bossBots = [];
    bossProjectiles = [];
    obstacles = [];
    collectibles = [];
    projectiles = [];
    spawnTimer = 0;
    orbTimer = 0;
    transitionToState(GAME_STATE.GAME);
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
    if (gameState !== GAME_STATE.GAME && gameState !== GAME_STATE.BOSS) return;

    const dt = Math.min(
        (time - lastTime) / CONFIG.gameplay.dtFrameScale,
        CONFIG.gameplay.maxDt
    );
    lastTime = time;

    update(dt);
    draw();

    if (gameState === GAME_STATE.GAME || gameState === GAME_STATE.BOSS) {
        animation = requestAnimationFrame(loop);
    }
}

function update(dt) {
    const difficulty = document.getElementById("difficulty").value;

    const multiplier = CONFIG.gameplay.difficultyMultipliers[difficulty] ??
        CONFIG.gameplay.difficultyMultipliers.normal;
    playerInvincibilityTimer = Math.max(0, playerInvincibilityTimer - dt);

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

    if (gameState === GAME_STATE.GAME) {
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
    }

    obstacles.forEach(o => {
        if (o.splitAnimation) {
            const splitAnimation = o.splitAnimation;
            splitAnimation.elapsed = Math.min(
                splitAnimation.elapsed + dt,
                CONFIG.spawning.splitAnimationFrames
            );
            const progress = splitAnimation.elapsed /
                CONFIG.spawning.splitAnimationFrames;
            const easedProgress = progress * progress * (3 - 2 * progress);
            o.x = splitAnimation.startX +
                (splitAnimation.targetX - splitAnimation.startX) * easedProgress;
            o.y = splitAnimation.startY +
                o.speed * splitAnimation.elapsed +
                (splitAnimation.targetY - splitAnimation.startY) * easedProgress;
            if (progress === 1) delete o.splitAnimation;
        } else {
            o.y += o.speed * dt;
        }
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
        } else if (gameState === GAME_STATE.BOSS &&
            bossSubState === BOSS_SUBSTATE.BOTS) {
            const struckBot = bossBots.find(bot =>
                bot.alive &&
                projectile.x + projectile.width / 2 > bot.x - bot.size &&
                projectile.x - projectile.width / 2 < bot.x + bot.size &&
                projectile.y < bot.y + bot.size &&
                projectile.y + projectile.height > bot.y - bot.size
            );
            if (struckBot) {
                struckBot.alive = false;
                SFX.obstacleDestroy();
                spawnBossExplosion(projectile.x, projectile.y);
                projectile.hit = true;
            } else if (boss &&
                projectile.x + projectile.width / 2 > boss.x &&
                projectile.x - projectile.width / 2 < boss.x + boss.width &&
                projectile.y < boss.y + boss.height &&
                projectile.y + projectile.height > boss.y) {
                hitBoss(projectile.x, projectile.y);
                projectile.hit = true;
            }
        } else if (gameState === GAME_STATE.BOSS &&
            boss && bossSubState !== BOSS_SUBSTATE.ENTER &&
            projectile.x + projectile.width / 2 > boss.x &&
            projectile.x - projectile.width / 2 < boss.x + boss.width &&
            projectile.y < boss.y + boss.height &&
            projectile.y + projectile.height > boss.y) {
            hitBoss(projectile.x, projectile.y);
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
            if (!invincibilityEnabled && playerInvincibilityTimer === 0) {
                const hadShield = shieldActive;
                damagePlayer();
                if (hadShield) hitObstacle(o, false);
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

    if (gameState === GAME_STATE.BOSS) updateBoss(dt);

    const level = getLevelConfig(currentLevel);
    if (gameState === GAME_STATE.GAME) {
        distance += CONFIG.gameplay.distancePerFrame * level.distanceScale * dt;
    }
    document.getElementById("score").textContent = score;
    document.getElementById("distance").textContent = Math.floor(distance);
    if (gameState === GAME_STATE.GAME &&
        distance - levelStartDistance >= level.winDistance) {
        distance = levelStartDistance + level.winDistance;
        startBossEncounter();
    }
}
