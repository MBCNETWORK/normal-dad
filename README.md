# Normal Dad (3D endless runner)

Protect the kid. Stay based. A Subway Surfers style 3-lane runner built from Matthew's "Normal Dad" design (shared Grok chat, Dec 12, 2026).
Runs in desktop browsers and iPhone Safari, installs as a PWA, and is ready to wrap for iOS with Capacitor.

## Play / develop
```bash
npm install
npm run dev        # http://localhost:5173 (also on your LAN for iPhone testing: --host)
npm run build      # outputs dist/
npm run preview    # serve the production build
```

## Controls
- Swipe left/right, Arrow keys or A/D: change lanes
- Swipe up, tap, Up, W or Space: jump (over low barricades)
- Swipe down, Down or S: slide/roll (under overhead signs); in the air it fast-drops
- Esc/P or the II button: pause

## Rules (from the original design)
- 11 hazards: XXX Phone, Modern Art, Pills, Corrupted Cartoon, Degenerate Rap, Empty Frame, Participation Trophy, Self-Checkout, Vape Influencer, Gold Chain, Lottery Cash. They show up as jump barricades, slide-under signs, tall character cut-outs (change lanes) and train adverts.
- Grace power-ups: Rosary Shield (absorbs a hit, stacks to 3), Coffee Speed (faster, 2x coins), Library Force Field, Confession Grace (invincible + coin magnet).
- 3 hits and it's game over. The ending text depends on the hazard that hit you most.
- Reach 2000 m and "The Kid Turned Out Right".
- High score saved in localStorage (`normalDadHigh`).

## Deploy to GitHub Pages
Push to `main` in a repo with Settings > Pages > Source set to **GitHub Actions**. `.github/workflows/deploy.yml` builds with `BASE_PATH=/<repo>/`.
To change the base path manually: `BASE_PATH=/my-path/ npm run build` (the default is `./`, which works anywhere).

## iOS
See CAPACITOR_NOTES.md (build with `BASE_PATH=/`, `npx cap add ios`, `npx cap sync ios`).

## Tech
Vite + Three.js r187 (WebGL2). Procedural 3D dad, trains, town and church. All textures are generated at load time except the 16 sprites. All audio is synthesized with Web Audio: a chant-techno track (a 128 BPM four-on-the-floor beat plus a formant-filtered Gregorian "ah" choir in D dorian) and sound effects, unlocked on the first tap for iOS. DPR is capped at 2 with dynamic resolution, there is one shadow light, and coins use an InstancedMesh.
