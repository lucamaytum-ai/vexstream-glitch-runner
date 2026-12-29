const scorePageParams = new URLSearchParams(location.search);

function readScoreValue(parameter, minimum = 0) {
    const rawValue = scorePageParams.get(parameter);
    if (rawValue === null || rawValue.trim() === "") return null;

    const value = Number(rawValue);
    return Number.isSafeInteger(value) && value >= minimum ? value : null;
}

const sharedScore = readScoreValue("score");
const sharedDistance = readScoreValue("distance");
const sharedLevel = readScoreValue("level", 1);
const hasValidScore = sharedScore !== null;
const hasValidDistance = sharedDistance !== null;
const hasValidLevel = sharedLevel !== null;
const publicScorePageUrl =
    "https://lucamaytum-ai.github.io/vexstream-glitch-runner/score.html";

document.getElementById("sharedScore").textContent = hasValidScore
    ? sharedScore.toLocaleString()
    : "--";
document.getElementById("sharedDistance").textContent = hasValidDistance
    ? sharedDistance.toLocaleString()
    : "--";
document.getElementById("sharedLevel").textContent = hasValidLevel
    ? sharedLevel.toLocaleString()
    : "--";

const scorePageMessage = document.getElementById("scorePageMessage");
if (!hasValidScore || !hasValidDistance) {
    scorePageMessage.textContent = "This score link is missing a valid run result.";
} else if (scorePageParams.has("opponent")) {
    scorePageMessage.textContent = hasValidLevel
        ? `${scorePageParams.get("opponent")} reached level ${sharedLevel} and challenged you to beat this run.`
        : `${scorePageParams.get("opponent")} challenged you to beat this run.`;
} else {
    scorePageMessage.textContent = hasValidLevel
        ? `Can you reach level ${sharedLevel}?`
        : "Can you outlast this run?";
}

async function shareScorePage() {
    const levelShareText = hasValidLevel
        ? `, and reached level ${sharedLevel}`
        : "";
    const scoreText = hasValidScore && hasValidDistance
        ? `I scored ${sharedScore} points, reached ${sharedDistance}m${levelShareText} in Vexstream Glitch Runner! Can you beat me?`
        : "Play Vexstream Glitch Runner!";
    const shareUrl = location.hostname === "lucamaytum-ai.github.io"
        ? new URL(location.href)
        : new URL(publicScorePageUrl);
    if (hasValidScore) {
        shareUrl.searchParams.set("score", sharedScore);
    } else {
        shareUrl.searchParams.delete("score");
    }
    if (hasValidDistance) {
        shareUrl.searchParams.set("distance", sharedDistance);
    } else {
        shareUrl.searchParams.delete("distance");
    }
    if (hasValidLevel) {
        shareUrl.searchParams.set("level", sharedLevel);
    } else {
        shareUrl.searchParams.delete("level");
    }
    if (scorePageParams.has("opponent")) {
        shareUrl.searchParams.set("opponent", scorePageParams.get("opponent"));
    }

    const shareData = {
        title: "Vexstream - Glitch Runner",
        text: scoreText,
        url: shareUrl.href
    };

    if (navigator.share) {
        try {
            await navigator.share(shareData);
            return;
        } catch (error) {
            if (error.name === "AbortError") return;
            console.error("Unable to open the native share dialog.", error);
        }
    }

    try {
        const clipboardText = `${scoreText}\n${shareUrl.href}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(clipboardText);
        } else {
            const temporaryInput = document.createElement("textarea");
            temporaryInput.value = clipboardText;
            temporaryInput.setAttribute("readonly", "");
            temporaryInput.style.position = "fixed";
            temporaryInput.style.opacity = "0";
            document.body.appendChild(temporaryInput);
            try {
                temporaryInput.select();
                if (!document.execCommand("copy")) {
                    throw new Error("The browser could not copy the score link.");
                }
            } finally {
                temporaryInput.remove();
            }
        }
        alert("Score page link copied to clipboard.");
    } catch (error) {
        console.error("Unable to copy the score page link.", error);
        alert("Unable to share or copy the score page link. Please try again.");
    }
}

document.getElementById("shareScorePage").addEventListener(
    "click",
    shareScorePage
);
