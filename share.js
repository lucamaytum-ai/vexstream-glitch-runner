function getScorePageUrl() {
    const url = new URL("score.html", location.href);
    url.searchParams.set(
        "score",
        document.getElementById("finalScore").textContent.trim()
    );
    url.searchParams.set(
        "distance",
        document.getElementById("finalDistance").textContent.trim()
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
