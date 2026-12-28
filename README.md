# vexstream-glitch-runner
vexstream-glitch-runner play a fun vexstream-glitch game

Press Space or tap the playfield to fire. Ammunition reloads automatically
when the magazine is empty. Ammo definitions are kept in `ammo-types.js`.
Collect a rare blue orb for score and a shield that destroys one obstacle on impact.
Additional orbs won't spawn while the shield is active.
Distance increases as you run. Shooting an obstacle awards points based on its size;
shield destruction does not award points.
Large red blocks appear more often and move slower. When hit, each scatters into four
smaller blocks; the split itself does not award points, but shooting the smaller blocks does.
