const SETTINGS_STORAGE_KEY = "vexstream-glitch-runner-settings";

function areGlitchTransitionsEnabled() {
    const effects = document.getElementById("effects");
    return !effects || effects.checked;
}

function applyGlitchTransitionSetting() {
    document.body.classList.toggle(
        "glitch-transitions-disabled",
        !areGlitchTransitionsEnabled()
    );

    if (!areGlitchTransitionsEnabled()) {
        document.querySelectorAll(".glitch-in, .glitch-out").forEach(element => {
            element.classList.remove("glitch-in", "glitch-out");
        });
    }
}

function readSavedSettings() {
    try {
        const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
        return saved === null ? null : JSON.parse(saved);
    } catch (error) {
        console.error("Unable to load saved settings.", error);
        return null;
    }
}

function saveSettings() {
    const settings = {
        sound: document.getElementById("sound").checked,
        sfxVolume: Number(document.getElementById("sfxVolume").value),
        music: document.getElementById("music").checked,
        musicVolume: Number(document.getElementById("musicVolume").value),
        difficulty: document.getElementById("difficulty").value,
        quality: document.getElementById("quality").value,
        effects: document.getElementById("effects").checked
    };

    try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch (error) {
        console.error("Unable to save settings.", error);
    }
}

function restoreSettings() {
    const saved = readSavedSettings();
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return;

    if (typeof saved.sound === "boolean") {
        document.getElementById("sound").checked = saved.sound;
    }
    if (typeof saved.music === "boolean") {
        document.getElementById("music").checked = saved.music;
    }
    if (typeof saved.effects === "boolean") {
        document.getElementById("effects").checked = saved.effects;
    }

    ["sfxVolume", "musicVolume"].forEach(id => {
        const value = Number(saved[id]);
        if (Number.isFinite(value) && value >= 0 && value <= 100) {
            document.getElementById(id).value = value;
        }
    });

    if (["easy", "normal", "hard", "nightmare"].includes(saved.difficulty)) {
        document.getElementById("difficulty").value = saved.difficulty;
    }
    if (["low", "high"].includes(saved.quality)) {
        document.getElementById("quality").value = saved.quality;
    }
}

restoreSettings();
applyGlitchTransitionSetting();
setSfxVolume(document.getElementById("sfxVolume").value);
setMusicVolume(document.getElementById("musicVolume").value);

["sound", "music", "difficulty", "quality", "effects"].forEach(id => {
    document.getElementById(id).addEventListener("change", () => {
        saveSettings();
        if (id === "effects") applyGlitchTransitionSetting();
    });
});
["sfxVolume", "musicVolume"].forEach(id => {
    document.getElementById(id).addEventListener("input", saveSettings);
});
