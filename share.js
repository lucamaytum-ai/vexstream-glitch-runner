function getScorePageUrl() {
    const url = new URL("score.html", location.href);
    const cheatedRun = typeof debugCheatsUsed !== "undefined" && debugCheatsUsed;
    const isLevelComplete = gameState === GAME_STATE.WIN;
    url.searchParams.set(
        "score",
        cheatedRun
            ? "0"
            : document.getElementById(
                isLevelComplete ? "score" : "finalScore"
            ).textContent.trim()
    );
    url.searchParams.set(
        "distance",
        cheatedRun
            ? "0"
            : document.getElementById(
                isLevelComplete ? "distance" : "finalDistance"
            ).textContent.trim()
    );
    if (cheatedRun) {
        url.searchParams.delete("level");
    } else {
        url.searchParams.set("level", currentLevel);
    }
    return url.href;
}

function shareScore() {
    location.href = getScorePageUrl();
}

function challengeFriend() {
    const url = new URL(getScorePageUrl());
    url.searchParams.set("opponent", document.title);
    location.href = url.href;
}
