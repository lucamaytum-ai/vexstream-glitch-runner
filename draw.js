
function drawBackground() {
    ctx.fillStyle = Colors.background;
    ctx.fillRect(0, 0, W, H);

    // Red atmospheric glow
    const glow = ctx.createRadialGradient(
        W / 2, H / 2, CONFIG.rendering.glowInnerRadius,
        W / 2, H / 2, H
    );

    glow.addColorStop(0, Colors.glowStart);
    glow.addColorStop(1, Colors.glowEnd);

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    if (document.getElementById("quality").value === "high") {

        for (let i = 0; i < CONFIG.rendering.glitchLineCount; i++) {
            const y = (performance.now() * CONFIG.rendering.glitchLineSpeed +
                i * CONFIG.rendering.glitchLineSpacing) % H;
            ctx.fillStyle = Colors.glitch;
            ctx.fillRect(0, y, W, CONFIG.rendering.glitchLineHeight);
        }
    }
}

function drawPlayer() {
    if (playerDead) {
        if (deathAnimationActive) {
            const alpha = 1 - deathAnimationElapsed / DEATH_ANIMATION_DURATION;
            ctx.save();
            ctx.globalAlpha = Math.max(0, alpha);
            ctx.shadowBlur = 6;
            deathFragments.forEach(fragment => {
                ctx.fillStyle = fragment.color;
                ctx.shadowColor = fragment.color;
                const glitchOffset = Math.random() < 0.12
                    ? (Math.random() - 0.5) * 6
                    : 0;
                ctx.fillRect(
                    fragment.x + glitchOffset,
                    fragment.y,
                    fragment.size,
                    fragment.size
                );
            });
            ctx.restore();
        }
        return;
    }

    ctx.save();
    if (playerInvincibilityTimer > 0 &&
        Math.floor(playerInvincibilityTimer / 6) % 2 === 0) {
        ctx.globalAlpha = 0.2;
    }

    if (shieldActive) {
        ctx.save();
        ctx.fillStyle = "rgba(0, 204, 255, 0.12)";
        ctx.strokeStyle = Colors.shieldOrbColor;
        ctx.lineWidth = 3;
        ctx.shadowBlur = CONFIG.rendering.orbShadowBlur;
        ctx.shadowColor = Colors.shieldOrbColor;
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.size * 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    ctx.shadowBlur = CONFIG.rendering.playerShadowBlur;
    ctx.shadowColor = Colors.shadowColor;
    ctx.fillStyle = Colors.playerColor;

    ctx.beginPath();
    ctx.moveTo(player.x, player.y - player.size);
    ctx.lineTo(player.x - player.size, player.y + player.size);
    ctx.lineTo(player.x + player.size, player.y + player.size);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.restore();
}

function drawObstacles() {
    obstacles.forEach(o => {
        ctx.shadowBlur = CONFIG.rendering.obstacleShadowBlur;
        ctx.shadowColor = Colors.shadowColor;
        ctx.fillStyle = o.splitsOnHit
            ? Colors.splitObstacleColor
            : Colors.obstacleColor;
        ctx.fillRect(o.x, o.y, o.size, o.size);

        ctx.fillStyle = Colors.obstacleInner;
        const inset = CONFIG.rendering.obstacleInnerInset;
        ctx.fillRect(o.x + inset, o.y + inset, o.size - inset * 2, o.size - inset * 2);
        ctx.shadowBlur = 0;
    });
}

function drawBoss() {
    if (!boss) return;

    const laserCharging = bossSubState === BOSS_SUBSTATE.LASER &&
        boss.phaseTimer < CONFIG.boss.laserChargeFrames;
    const laserFiring = bossSubState === BOSS_SUBSTATE.LASER &&
        boss.laserBeamTimer > 0;
    const laserAmmoType = AMMO_TYPES[CONFIG.boss.laserAmmoType];
    if (laserCharging || laserFiring) {
        ctx.strokeStyle = laserAmmoType.projectileColor;
        ctx.globalAlpha = laserFiring ? 1 : 0.35;
        ctx.lineWidth = laserAmmoType.projectileWidth;
        ctx.lineCap = "butt";
        ctx.shadowBlur = laserFiring ? 12 : 0;
        ctx.shadowColor = laserAmmoType.projectileColor;
        ctx.beginPath();
        ctx.moveTo(boss.laserTargetX, boss.y + boss.height * 0.85);
        ctx.lineTo(boss.laserTargetX, H);
        ctx.stroke();
        ctx.globalAlpha = 1;
    }

    bossProjectiles.forEach(projectile => {
        drawAmmoProjectile(projectile);
    });

    const x = boss.x;
    const y = boss.y;
    const width = boss.width;
    const height = boss.height;
    ctx.shadowBlur = 24;
    ctx.shadowColor = "#ff001e";
    ctx.fillStyle = Colors.bossHull;
    ctx.fillRect(x + width * 0.17, y + height * 0.23, width * 0.66, height * 0.62);
    ctx.fillRect(x + width * 0.31, y + height * 0.08, width * 0.38, height * 0.25);
    ctx.fillRect(x + width * 0.04, y + height * 0.36, width * 0.24, height * 0.34);
    ctx.fillRect(x + width * 0.72, y + height * 0.36, width * 0.24, height * 0.34);
    ctx.fillRect(x + width * 0.1, y + height * 0.68, width * 0.32, height * 0.16);
    ctx.fillRect(x + width * 0.58, y + height * 0.68, width * 0.32, height * 0.16);

    ctx.shadowBlur = 0;
    ctx.fillStyle = Colors.bossPanel;
    ctx.fillRect(x + width * 0.25, y + height * 0.3, width * 0.5, height * 0.36);
    ctx.fillRect(x + width * 0.42, y + height * 0.04, width * 0.16, height * 0.38);
    ctx.fillRect(x + width * 0.08, y + height * 0.42, width * 0.18, height * 0.12);
    ctx.fillRect(x + width * 0.74, y + height * 0.42, width * 0.18, height * 0.12);
    ctx.fillStyle = Colors.bossHighlight;
    ctx.fillRect(x + width * 0.32, y + height * 0.44, width * 0.36, height * 0.06);

    const cannonWidth = width * 0.07;
    const cannonHeight = height * 0.32;
    [-1, 1].forEach(side => {
        const cannonX = x + width / 2 + side * width * 0.075 - cannonWidth / 2;
        ctx.fillStyle = Colors.bossHull;
        ctx.fillRect(cannonX, y + height * 0.62, cannonWidth, cannonHeight);
        ctx.fillStyle = Colors.bossHighlight;
        ctx.fillRect(
            cannonX + cannonWidth * 0.28,
            y + height * 0.7,
            cannonWidth * 0.44,
            cannonHeight * 0.55
        );
    });

    if (CONFIG.boss.showHealthBar &&
        bossSubState !== BOSS_SUBSTATE.ENTER) {
        const shieldX = x + width / 2;
        const shieldY = y + height / 2;
        const shieldRadiusX = width * 0.55;
        const shieldRadiusY = height * 0.55;
        const shieldStart = -Math.PI / 2;
        const shieldActive = boss.shieldHealth > 0;
        const healthPercent = shieldActive
            ? boss.shieldHealth / boss.maxShieldHealth
            : boss.health / boss.maxHealth;
        const shieldEnd = shieldStart + Math.PI * 2 * healthPercent;

        ctx.save();
        if (shieldActive) {
            ctx.lineWidth = 5;
            ctx.lineCap = "round";
            ctx.strokeStyle = boss.shieldFlashTimer > 0
                ? Colors.playerColor
                : Colors.bossShield;
            ctx.globalAlpha = 0.2;
            ctx.beginPath();
            ctx.ellipse(
                shieldX,
                shieldY,
                shieldRadiusX,
                shieldRadiusY,
                0,
                0,
                Math.PI * 2
            );
            ctx.stroke();

            ctx.globalAlpha = 1;
            ctx.shadowColor = ctx.strokeStyle;
            ctx.shadowBlur = boss.shieldFlashTimer > 0 ? 24 : 18;
            ctx.beginPath();
            ctx.ellipse(
                shieldX,
                shieldY,
                shieldRadiusX,
                shieldRadiusY,
                0,
                shieldStart,
                shieldEnd
            );
            ctx.stroke();
        } else {
            const hullBarWidth = width * 0.42;
            const hullBarHeight = 8;
            const hullBarX = shieldX - hullBarWidth / 2;
            const hullBarY = y + height * 0.9;
            ctx.globalAlpha = 1;
            ctx.fillStyle = "rgba(255,255,255,.2)";
            ctx.fillRect(hullBarX, hullBarY, hullBarWidth, hullBarHeight);
            ctx.fillStyle = Colors.bossLaser;
            ctx.shadowColor = Colors.bossLaser;
            ctx.shadowBlur = 12;
            ctx.fillRect(
                hullBarX,
                hullBarY,
                hullBarWidth * healthPercent,
                hullBarHeight
            );
        }
        ctx.restore();
    }
    
    if(CONFIG.boss.showCurrentState) {
        ctx.fillStyle = "#d8d8d8";
        ctx.font = "bold 11px Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`MOTHERSHIP // ${bossState}`, W / 2, y + height + 20);
    }
    
}

function drawBossBots() {
    if (bossSubState !== BOSS_SUBSTATE.BOTS) return;

    bossBots.forEach(bot => {
        if (!bot.alive) return;
        ctx.save();
        ctx.fillStyle = "#050505";
        ctx.strokeStyle = Colors.playerColor;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 12;
        ctx.shadowColor = Colors.playerColor;
        ctx.beginPath();
        ctx.moveTo(bot.x - bot.size, bot.y - bot.size);
        ctx.lineTo(bot.x + bot.size, bot.y - bot.size);
        ctx.lineTo(bot.x, bot.y + bot.size);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    });
}



function drawOrbs() {
    collectibles.forEach(o => {
        const orbColor = o.type === "shield"
            ? Colors.shieldOrbColor
            : Colors.orbColor;

        ctx.shadowBlur = CONFIG.rendering.orbShadowBlur;
        ctx.shadowColor = orbColor;
        ctx.fillStyle = orbColor;

        ctx.beginPath();
        ctx.arc(o.x, o.y, o.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = Colors.orbInner;
        ctx.beginPath();
        ctx.arc(o.x, o.y, CONFIG.rendering.orbInnerRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
    });
}

function drawProjectiles() {
    if (ammoTypeId === "laser" &&
        laserBeamTimer > 0 &&
        (ammoCount > 0 || laserBeamTimer > 0) &&
        (reloadTimer === 0 || laserBeamTimer > 0)) {
        ctx.strokeStyle = ammoType.projectileColor;
        ctx.lineWidth = ammoType.projectileWidth;
        ctx.lineCap = "butt";
        ctx.shadowBlur = 12;
        ctx.shadowColor = ammoType.projectileColor;
        ctx.beginPath();
        ctx.moveTo(player.x, 0);
        ctx.lineTo(player.x, player.y - player.size);
        ctx.stroke();
    }

    projectiles.forEach(projectile => {
        drawAmmoProjectile(projectile);
    });
    ctx.shadowBlur = 0;
}

function drawAmmoProjectile(projectile) {
    ctx.fillStyle = projectile.color;
    ctx.shadowBlur = 12;
    ctx.shadowColor = projectile.color;
    ctx.fillRect(
        projectile.x - projectile.width / 2,
        projectile.y,
        projectile.width,
        projectile.height
    );
}

function drawParticles() {
    particles.forEach(particle => {
        ctx.globalAlpha = particle.life / particle.maxLife;
        ctx.fillStyle = particle.color;
        ctx.shadowColor = particle.color;
        ctx.shadowBlur = 8;
        ctx.fillRect(
            particle.x - particle.size / 2,
            particle.y - particle.size / 2,
            particle.size,
            particle.size
        );
    });
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
}

function drawScorePopups() {
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = "bold 18px Arial, sans-serif";

    scorePopups.forEach(popup => {
        ctx.globalAlpha = popup.life / popup.maxLife;
        ctx.fillStyle = Colors.orbColor;
        ctx.shadowColor = Colors.orbColor;
        ctx.shadowBlur = 12;
        ctx.fillText(`+${popup.value}`, popup.x, popup.y);
    });

    ctx.restore();
}

function draw() {
    drawBackground();
    drawOrbs();
    drawObstacles();
    drawBoss();
    drawBossBots();
    drawProjectiles();
    drawParticles();
    drawScorePopups();
    drawPlayer();
}