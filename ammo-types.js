const AMMO_TYPES = Object.freeze({
    singleShot: Object.freeze({
        label: "SINGLE SHOT",
        hud: "slots",
        capacity: 6,
        reloadFrames: 90,
        fireInterval: 12,
        projectileSpeed: 14,
        projectileWidth: 5,
        projectileHeight: 14,
        projectileColor: "#fff2a6"
    }),
    laser: Object.freeze({
        label: "LASER",
        hud: "bar",
        capacity: 100,
        reloadFrames: 105,
        fireInterval: 3,
        beamDuration: 0.5,
        projectileSpeed: 19,
        projectileWidth: 4,
        projectileHeight: 28,
        projectileColor: "#72f6ff"
    }),
    machineGun: Object.freeze({
        label: "MACHINE GUN",
        hud: "slots",
        capacity: 48,
        reloadFrames: 105,
        fireInterval: 4,
        projectileSpeed: 16,
        projectileWidth: 3,
        projectileHeight: 11,
        projectileColor: "#ffb347"
    })
});

const DEFAULT_AMMO_TYPE = "singleShot";
