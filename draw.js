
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
        ctx.fillStyle = Colors.obstacleColor;
        ctx.fillRect(o.x, o.y, o.size, o.size);

        ctx.fillStyle = Colors.obstacleInner;
        const inset = CONFIG.rendering.obstacleInnerInset;
        ctx.fillRect(o.x + inset, o.y + inset, o.size - inset * 2, o.size - inset * 2);
        ctx.shadowBlur = 0;
    });
}

function drawOrbs() {
    collectibles.forEach(o => {
        ctx.shadowBlur = CONFIG.rendering.orbShadowBlur;
        ctx.shadowColor = Colors.orbColor;
        ctx.fillStyle = Colors.orbColor;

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
    ctx.fillStyle = Colors.projectileColor;
    ctx.shadowBlur = 12;
    ctx.shadowColor = Colors.projectileColor;
    projectiles.forEach(projectile => {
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

function draw() {
    drawBackground();
    drawOrbs();
    drawObstacles();
    drawProjectiles();
    drawParticles();
    drawPlayer();
}