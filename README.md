# vexstream-glitch-runner
vexstream-glitch-runner play a fun vexstream-glitch game

Hold Space or tap the playfield to fire. Ammunition reloads automatically
when the magazine is empty. Collect a cyan-blue shield orb to gain a shield that
destroys one obstacle on impact, or a green orb to switch to a different random
special ammo type. Laser ammo uses a depleting energy bar; machine gun ammo has
a larger magazine.
Special ammo reverts to standard ammo after 10 seconds.
Ammo definitions are kept in `ammo-types.js`.
Game state, UI/settings controls, debug actions, and gameplay logic are separated
into `states.js`, `ui.js`, `debug.js`, and `game.js`.
Laser and machine gun fire repeatedly while Space or touch is held; adjust their
`fireInterval` values there to change their fire rates. The laser flashes briefly
for each shot.
Audio, difficulty, and graphics settings are saved in the browser and shared
between the settings screen and pause menu.
Easy difficulty starts with three lives; taking damage grants a brief
invincibility cooldown with a flashing player.
The pause menu's DEBUG panel can grant either collectible type and toggle
invincibility or infinite ammo for the current run.
Any run that uses a debug cheat has its final score and distance reported as
zero. Challenge links and shared score pages therefore contain no valid run
result, and challenge sharing is disabled.
Steer with the arrow keys or A/D, or touch and drag horizontally on the
playfield to use the invisible virtual joystick. Keyboard movement simulates a
steady analog stick and eases between lanes; even a quick tap settles one lane
in the pressed direction. Touch movement responds directly to the joystick
without snapping to your finger and stops as soon as you lift. Touch steering
reaches full speed with a shorter drag on narrow screens.
Special-ammo orbs can spawn while the shield is active; shield orbs do not spawn until the shield is used.
Distance increases as you run. Shooting an obstacle awards points based on its size;
shield destruction does not award points.
Large red blocks appear more often and move slower. When hit, each scatters into four
smaller blocks; the split itself does not award points, but shooting the smaller blocks does.
At the level distance target, obstacle spawning ends, remaining obstacles continue
past the player, and a mothership enters from above.
Starting at level 2, the mothership first releases three black triangle bots.
They move side-to-side and sometimes fly off-screen before returning. They take turns firing straight-ahead single-shot rounds from their own
positions when aligned with the player at a distance, on a reload interval.
The mothership holds its fire until all three bots are destroyed.
Then survive its aimed laser and alternating single-cannon machine-gun fire
while firing at it to finish the level.
Level distance scaling and win thresholds are configured in the `levels` array
in `config.js`. The final level configuration repeats indefinitely, and level
completion and game-over score links include the level reached.
