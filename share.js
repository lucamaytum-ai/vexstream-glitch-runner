async function shareScore() {
    const score = document.getElementById("finalScore").textContent;
    const distance = document.getElementById("finalDistance").textContent;
    const text = `I scored ${score} points and reached ${distance}m in Vexstream Glitch Runner! Can you beat me?`;
    const shareData = {
        title: "Vexstream - Glitch Runner",
        text
    };

    if (location.protocol !== "file:") {
        shareData.url = location.href;
    }

    if (navigator.share) {
        try {
            await navigator.share(shareData);
            return;
        } catch (error) {
            if (error.name === "AbortError") return;
            console.error("Unable to open the native share dialog.", error);
        }
    }

    const clipboardText = shareData.url
        ? `${text}\n${shareData.url}`
        : text;

    try {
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
                    throw new Error("The browser could not copy the score.");
                }
            } finally {
                temporaryInput.remove();
            }
        }

        alert("Score copied to clipboard. Share it with your friends!");
    } catch (error) {
        console.error("Unable to copy the score for sharing.", error);
        alert("Unable to share or copy the score. Please try again.");
    }
}

function challengeFriend() {
    const score = document.getElementById("finalScore").textContent;
    const distance = document.getElementById("finalDistance").textContent;
    const url = `${location.origin}/challenge?score=${score}&distance=${distance}&opponent=${encodeURIComponent(document.title)}`;
    window.location.href = url;
}
