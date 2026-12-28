
function drawBackground() {
    ctx.fillStyle = "#050505";
    ctx.fillRect(0, 0, W, H);

    // Red atmospheric glow
    const glow = ctx.createRadialGradient(
        W / 2, H / 2, 20,
        W / 2, H / 2, H
    );

    glow.addColorStop(0, "#25050b");
    glow.addColorStop(1, "#030303");

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    if (document.getElementById("effects").checked &&
        document.getElementById("quality").value === "high") {

        for (let i = 0; i < 12; i++) {
            const y = (performance.now() * .04 + i * 100) % H;
            ctx.fillStyle = "rgba(255,0,30,.10)";
            ctx.fillRect(0, y, W, 2);
        }
    }
}

function drawPlayer() {
    ctx.shadowBlur = 25;
    ctx.shadowColor = "#ff001e";
    ctx.fillStyle = "#ff263b";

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
        ctx.shadowColor = "#ff001e";
        ctx.fillStyle = "#a90019";
        ctx.fillRect(o.x, o.y, o.size, o.size);

        ctx.fillStyle = "#090909";
        ctx.fillRect(o.x + 5, o.y + 5, o.size - 10, o.size - 10);
        ctx.shadowBlur = 0;
    });
}

function drawOrbs() {
    collectibles.forEach(o => {
        ctx.shadowBlur = 20;
        ctx.shadowColor = "#ff263b";
        ctx.fillStyle = "#ff263b";

        ctx.beginPath();
        ctx.arc(o.x, o.y, o.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#090909";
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