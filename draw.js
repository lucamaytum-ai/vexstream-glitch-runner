
function drawBackground() {
    ctx.fillStyle = Colors.background;
    ctx.fillRect(0, 0, W, H);

    // Red atmospheric glow
    const glow = ctx.createRadialGradient(
        W / 2, H / 2, 20,
        W / 2, H / 2, H
    );

    glow.addColorStop(0, Colors.glowStart);
    glow.addColorStop(1, Colors.glowEnd);

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    if (document.getElementById("effects").checked &&
        document.getElementById("quality").value === "high") {

        for (let i = 0; i < 12; i++) {
            const y = (performance.now() * .04 + i * 100) % H;
            ctx.fillStyle = Colors.glitch;
            ctx.fillRect(0, y, W, 2);
        }
    }
}

function drawPlayer() {
    ctx.shadowBlur = 25;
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
        ctx.shadowBlur = 15;
        ctx.shadowColor = Colors.shadowColor;
        ctx.fillStyle = Colors.obstacleColor;
        ctx.fillRect(o.x, o.y, o.size, o.size);

        ctx.fillStyle = Colors.obstacleInner;
        ctx.fillRect(o.x + 5, o.y + 5, o.size - 10, o.size - 10);
        ctx.shadowBlur = 0;
    });
}

function drawOrbs() {
    collectibles.forEach(o => {
        ctx.shadowBlur = 20;
        ctx.shadowColor = Colors.orbColor;
        ctx.fillStyle = Colors.orbColor;

        ctx.beginPath();
        ctx.arc(o.x, o.y, o.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = Colors.orbInner;
        ctx.beginPath();
        ctx.arc(o.x, o.y, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
    });
}

function draw() {
    drawBackground();
    drawOrbs();
    drawObstacles();
    drawPlayer();
}