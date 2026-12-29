const scorePageParams = new URLSearchParams(location.search);

function readScoreValue(parameter) {
    const rawValue = scorePageParams.get(parameter);
    if (rawValue === null || rawValue.trim() === "") return null;

    const value = Number(rawValue);
    return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

const sharedScore = readScoreValue("score");
const sharedDistance = readScoreValue("distance");
const hasValidScore = sharedScore !== null;
const hasValidDistance = sharedDistance !== null;
const publicScorePageUrl =
    "https://lucamaytum-ai.github.io/vexstream-glitch-runner/score.html";

document.getElementById("sharedScore").textContent = hasValidScore
    ? sharedScore.toLocaleString()
    : "--";
document.getElementById("sharedDistance").textContent = hasValidDistance
    ? sharedDistance.toLocaleString()
    : "--";

const scorePageMessage = document.getElementById("scorePageMessage");
if (!hasValidScore || !hasValidDistance) {
    scorePageMessage.textContent = "This score link is missing a valid run result.";
} else if (scorePageParams.has("opponent")) {
    scorePageMessage.textContent =
        `${scorePageParams.get("opponent")} challenged you to beat this run.`;
} else {
    scorePageMessage.textContent = "Can you outlast this run?";
}

async function shareScorePage() {
    const scoreText = hasValidScore && hasValidDistance
        ? `I scored ${sharedScore} points and reached ${sharedDistance}m in Vexstream Glitch Runner! Can you beat me?`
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
