function getScorePageUrl() {
    const url = new URL("score.html", location.href);
    const cheatedRun = typeof debugCheatsUsed !== "undefined" && debugCheatsUsed;
    url.searchParams.set(
        "score",
        cheatedRun ? "0" : document.getElementById("finalScore").textContent.trim()
    );
    url.searchParams.set(
        "distance",
        cheatedRun ? "0" : document.getElementById("finalDistance").textContent.trim()
    );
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
