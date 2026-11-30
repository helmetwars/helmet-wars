# Helmet Wars — project rules

Browser multiplayer FPS. Tagline: Fight. Steal. Evolve. Read `DEVELOPMENT.md` for current status and `ART_STYLE.md` before making any asset.

## Stack

TypeScript, Vite, React (menus and HUD), Three.js (rendering), Vitest. Online: Node.js and WebSockets (`ws`). Planned: Supabase/PostgreSQL. Hosting: Vercel (client), a persistent host such as Railway (server). Tools: Blender 5.3 with Blender MCP for procedural assets, Meshy for the 32 base models.

## Commands

```bash
npm run dev              # client at http://localhost:5173
npm run check            # type-check and tests
npm run online           # build and run the game server (docs/ONLINE.md)
npm run build            # production build
npm run nav              # regenerate bot navigation after a map change
npm run blueprint        # Scrapyard blueprint and sightline report
npm run prompts          # regenerate Meshy prompts
npm run assets:validate  # check GLBs and rewrite ASSET_MANIFEST.json
npm run screenshots      # map renders into docs/screenshots (dev server running)
```

## Layout

- `shared/` simulation, game config, maps, materials. Pure TypeScript, no DOM or Three.js.
- `client/` rendering, input, UI. `server/` runs online rooms (Node and `ws`).
- `assets/` source and production assets. `assets/source/meshy/` holds untouched originals.
- `tools/` Blender, asset, validation and map scripts. `prompts/meshy/` generated prompts.

## Architecture rules

- The shared simulation is authoritative. A client sends `InputCommand` only: never positions, damage, hits, XP, currency or ownership. One exception, owner-approved 2026-11-30: a finished bot or offline match may send its kills, deaths and win to the leaderboard (`client/src/game/core/leaderboard.ts`). These numbers are capped and can be faked; only online results are checked by the server. Nothing else may be sent this way.
- Fixed 60 Hz tick (`TICK_DT`). Rendering interpolates between ticks.
- Collision comes from map data, never from art meshes. Changing a model must not change gameplay.
- Every gameplay value lives in `shared/game-config/`.
- All players share one hitbox. Cosmetics never change it. Nothing sold may affect combat.
- Maps are modular data plus reusable assets. Never one merged, uneditable model.

## Working rules

1. Do not call anything finished unless it exists and was tested. Say what was not tested.
2. Never invent files, credentials or completed Meshy assets.
3. No paid credits, paid infrastructure or live payments without the owner's approval.
4. No downloaded asset packs and no copied characters, maps, interface, branding or audio.
5. Characters are floating helmets with a held weapon and no body (owner's character sheet V1, 2026-11-27). Every helmet shares one hitbox.
6. Never overwrite original source models.
7. Do not change the art direction silently.
8. Mark placeholders as placeholders (manifest and code comments).
9. Update `DEVELOPMENT.md` and the manifest with each milestone; run `npm run check` before calling it done.
10. Meshy owns the 32 base models in `tools/asset-processing/meshy-assets.mjs`. Replace one with a Blender model only when the owner asks (done for the Trooper helmet).

## Opponents

Keep the bots (owner, 2026-11-27: "dont remove them", replacing an earlier request the same day to remove them). They fill matches until online multiplayer exists.

## Needs owner approval

Spending credits or money, publishing or deploying, accounts and payments, art direction changes, replacing a Meshy model, balance changes that affect fairness.
