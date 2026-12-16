# SOLARA, Village of the Sun

A single-player, third-person fantasy sandbox for desktop WebGL2 browsers. The world spans about 3.38 km across. The central city measures 1.12 km across and the opening branch is 164 m above the water.

![The lookout at golden hour](screenshots/menu.jpg)

## Launch

Install Node.js 22 with npm. On Windows double-click **PLAY.bat**. It installs missing dependencies and opens the Vite server in your default browser. Alternatively run `npm install` and `npm run dev`, then open the local address Vite prints. Click **Enter World** to enable mouse look and audio. If mouse capture is blocked, click the canvas again or drag to look.

## First flight

Hold Space for a second and release, then hold G. Aim between the towers and use Ctrl to dive toward the market ring. Hold Shift to run over the waterways. The eastern grasslands beyond the Veil are good for giant battles. Look northwest from a mountain for the floating sanctuary. Practice against the idols on the two east–west roads near the Heartroot.

## Controls

| Input | Action |
| --- | --- |
| WASD, mouse, wheel | Move, orbit, zoom |
| Shift, Ctrl, C | Sprint, slide or dive, dodge |
| Space | Tap to jump up to three times. Hold on the ground and release for a super jump |
| V, G | Hold V against a wall or trunk to climb. Hold G in the air to glide |
| Left, right, middle mouse | Chain light attacks, heavy strike, toggle lock-on |
| F | Block, tap just before impact to parry, or roar while mounted |
| 1 | Hold and release Solar Vortex |
| 2 | Summon Echo Legion or press again to dismiss only the clones |
| 3 | Thunderstep in the movement direction |
| 4 | Skyfall Palm, including from the air |
| 5 | Hold and release Sunlance |
| Q, E | Toggle Astral Sovereign or summon and ride Amaru |
| R | Hold and release a ranged attack, the Sovereign's Eclipse or Amaru's solar blast |
| T | Dismiss all summons |
| H, P, Esc | Toggle HUD, photo mode, pause |
| Photo mode | WASD and mouse fly and look, Shift accelerates, Space rises, Ctrl descends, wheel adjusts field of view, H toggles the player, P returns |

Pause to adjust Sandbox or Settings, return to the Heartroot shrine or leave the session. Settings persist locally. Reloading starts a fresh sandbox.

## Performance

Use hardware acceleration. On an integrated GPU, try quality 1, resolution 0.8, shadows 1 and vegetation 0.65. Quality 0 further reduces pixel count and detail range. The default 2 uses the highest quality. Shadow quality 0 disables the directional shadow map.

The production smoke test samples 100 animation frames in each of two short scenes. These samples measure browser frame callbacks, not sustained GPU throughput. Software-rendered WebGL was extremely slow in testing.

## Production

Run `npm run build` then `npm run preview`. Deploy the project root using Vercel's Vite preset. The build outputs static files to `dist`. No backend, environment variables or external runtime assets are required.

## Verification

With the dev server on port 5173, run `npx playwright install chromium` once if needed, then `npm test` and `npm run gallery`. The latter captures [17 views](screenshots/) with scripted camera placements and player actions. The development-only `?test` mode steps the simulation without pointer lock. With the production preview on port 4173 run `npm run smoke` to exercise the normal menu, game, photo and pause flows. The test scripts accept a URL environment variable for other ports. Use the query flag on the development URL.

## Scope and credits

The models, animation, scenery, shaders, interfaces, music and sound effects are generated locally from original code. Rendering uses [Three.js](public/licenses/three.txt) under MIT. [Cinzel](public/licenses/cinzel.txt), [Cormorant Garamond](public/licenses/cormorant-garamond.txt) and [Outfit](public/licenses/outfit.txt) are bundled through Fontsource under the SIL Open Font License. License texts ship in the production build.

This is a stylized procedural game. Movement uses stepped surfaces and simplified obstacle bounds. Small props, foliage and moving trains are decorative. Large bodies and the camera can clip in tight spaces. Civilian routines, creature behavior and audio are lightweight simulations. Camp crystals and training idols recover after destruction. The optional combined Celestial Union form is omitted.

