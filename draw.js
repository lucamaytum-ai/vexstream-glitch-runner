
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

    if (document.getElementById("effects").checked &&
        document.getElementById("quality").value === "high") {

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
        (keys.fire || laserBeamTimer > 0) &&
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
        ctx.fillStyle = projectile.color;
        ctx.shadowBlur = 12;
        ctx.shadowColor = projectile.color;
        ctx.fillRect(
            projectile.x - projectile.width / 2,
            projectile.y,
            projectile.width,
            projectile.height
        );
    });
    ctx.shadowBlur = 0;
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
    drawProjectiles();
    drawParticles();
    drawScorePopups();
    drawPlayer();
}