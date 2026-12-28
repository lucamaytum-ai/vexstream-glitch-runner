// VEXSTREAM SOUND SYSTEM — generated with Web Audio (no sound files needed)
let audioContext = null;
let masterGain = null;
let audioVolume = 0.7;
const sfxSamples = {
    singleShot: new Audio("assets/sounds/single-shot.ogg"),
    laser: new Audio("assets/sounds/laser.ogg"),
    machineGun: new Audio("assets/sounds/machine-gun.ogg"),
    obstacleDestroy: new Audio("assets/sounds/obstacle-destroy.ogg"),
    impact: new Audio("assets/sounds/impact.ogg")
};

Object.values(sfxSamples).forEach(sample => {
    sample.preload = "auto";
});

function playSample(sample, level = 1) {
    if (!document.getElementById("sound").checked) return;

    const playback = sample.cloneNode();
    playback.volume = Math.max(0, Math.min(1, audioVolume * level));
    playback.play().catch(() => {});
}

function setSfxVolume(value) {
    audioVolume = Math.max(0, Math.min(100, Number(value))) / 100;
    if (masterGain && audioContext) {
        masterGain.gain.setTargetAtTime(audioVolume, audioContext.currentTime, 0.01);
    }
}

function getAudioContext() {
    if (!document.getElementById("sound").checked) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!audioContext) {
        audioContext = new AudioCtx();
        masterGain = audioContext.createGain();
        masterGain.gain.value = audioVolume;
        masterGain.connect(audioContext.destination);
    }
    if (audioContext.state === "suspended") {
        audioContext.resume().catch(() => {});
    }
    return audioContext;
}

function tone(frequency, duration, type = "sine", volume = 0.07, endFrequency = null) {
    const audio = getAudioContext();
    if (!audio) return;

    const scheduleTone = () => {
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        const now = audio.currentTime;

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, now);
        if (endFrequency !== null) {
            oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration);
        }

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        oscillator.connect(gain);
        gain.connect(masterGain);
        oscillator.start(now);
        oscillator.stop(now + duration + 0.02);
    };

    if (audio.state === "running") {
        scheduleTone();
    } else {
        audio.resume().then(scheduleTone).catch(() => {});
    }
}

function noiseBurst(duration = 0.12, volume = 0.045, filterFrequency = 900) {
    const audio = getAudioContext();
    if (!audio) return;

    const scheduleNoise = () => {
        const length = Math.max(1, Math.floor(audio.sampleRate * duration));
        const buffer = audio.createBuffer(1, length, audio.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / length);
        }

        const source = audio.createBufferSource();
        const filter = audio.createBiquadFilter();
        const gain = audio.createGain();
        filter.type = "lowpass";
        filter.frequency.value = filterFrequency;
        gain.gain.value = volume;
        source.buffer = buffer;
        source.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        source.start();
    };

    if (audio.state === "running") {
        scheduleNoise();
    } else {
        audio.resume().then(scheduleNoise).catch(() => {});
    }
}

const SFX = {
    preview() {
        tone(660, 0.12, "sine", 0.04, 990);
    },
    click() {
        tone(520, 0.055, "square", 0.025, 760);
    },
    start() {
        tone(220, 0.12, "sawtooth", 0.045, 440);
        setTimeout(() => tone(440, 0.16, "triangle", 0.05, 880), 90);
        setTimeout(() => tone(880, 0.22, "sine", 0.04, 1320), 180);
    },
    orb() {
        tone(740, 0.09, "sine", 0.055, 1100);
        setTimeout(() => tone(1100, 0.12, "sine", 0.04, 1480), 55);
    },
    move() {
        tone(180, 0.035, "square", 0.012, 130);
    },
    pause() {
        tone(420, 0.09, "triangle", 0.04, 260);
    },
    resume() {
        tone(260, 0.08, "triangle", 0.04, 520);
    },
    weapon(typeId) {
        if (typeId === "laser") {
            playSample(sfxSamples.laser, 0.95);
        } else if (typeId === "machineGun") {
            playSample(sfxSamples.machineGun, 1);
        } else {
            playSample(sfxSamples.singleShot, 1);
        }
    },
    obstacleDestroy() {
        playSample(sfxSamples.obstacleDestroy, 1);
    },
    hit() {
        playSample(sfxSamples.impact, 1);
    },
    gameOver() {
        tone(330, 0.22, "sawtooth", 0.05, 220);
        setTimeout(() => tone(220, 0.28, "sawtooth", 0.05, 110), 170);
        setTimeout(() => tone(110, 0.45, "triangle", 0.06, 55), 390);
    }
};
