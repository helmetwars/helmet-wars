# Art style

**Official visual standard (owner, 2026-11-27):** the current Scrapyard map's art direction, palette and shapes. All future characters, helmets, weapons, items and maps follow it.

**Characters (owner's sheet V1):** a floating helmet with slanted glowing eyes holding its weapon in two black gloves. No body. 1.4 m wide, 1.3 m tall, hovering about 0.25 m. Classes: Striker (orange), Titan (dark grey, grille), Phantom (purple hood), Volt (blue), Jet (white, red cross), Overlord (gold crown, map pickup only). Every helmet shares one hitbox. This replaces the earlier universal-body plan.

**Scrapyard references are in `references/maps/`** (overview sheet, views and props, asset close-ups). They are the target for environment art. The character sheet was shared in chat and is not saved in `references/` yet.

Environment notes from the references: saturated blue, red, teal and orange containers; yellow crane, rails and crates; orange posts on warm grey walls; dark roofs; warm lamps; bright blue sky with soft clouds and distant blue mountains; warm light with violet-blue shade; cyan marks jump pads.

## Look

Stylized cartoon 3D: chunky silhouettes, simple geometry, slightly exaggerated proportions; environment objects have square edges with a very small chamfer (owner, 2026-11-27) while characters stay soft and rounded; clean painted surfaces, clearly separated materials, bright environments with readable combat areas. No photorealism, texture noise or decorative clutter. Original designs only.

## Palette

| Role | Hex |
| --- | --- |
| Orange | `#FF7924` |
| Charcoal | `#292D35` |
| Off-white | `#F4F3ED` |
| Steel gray | `#78828E` |
| Cyan | `#24CEDD` |

Secondary colours are allowed for cosmetics, teams and maps. Not everything is orange. In Scrapyard, containers rotate through six tints and cyan marks things you can use (jump pads).

## Materials

`shared/constants/materials.json` is the single library, read by both Blender (`tools/blender/hw_lib.py`) and Three.js (`client/src/game/core/materials.ts`). Use only its `HW_*` names; the validator rejects others. Families: painted metal, dark metal, rubber, plastic, glass, visor, fabric, wood, concrete, sandstone, emissive.

Flat colours, no textures so far. The game halves metalness because it has no environment map yet.

## Scale and orientation

- 1 unit = 1 metre. Y up in glTF and Three.js; Z up in Blender.
- Asset front faces +Z in glTF (-Y in Blender).
- Environment origin: centre of the footprint on the ground. Long axis along X.
- Character: 1.60 m tall with helmet, 1.35 m eye height. Doorways at least 3 m wide, 2.8 m high.

## Character proportions

| Part | Standard |
| --- | --- |
| Body without helmet | 1.50 m to head stub, at most 0.80 m wide |
| Head socket (helmet origin) | 1.25 m above the feet |
| Helmet envelope | 0.70 W x 0.72 D x 0.62 H m; protrusions to 0.85 m wide |
| Competitive hitbox | `HITBOX` in shared config, identical for everyone |

## Modules (Scrapyard)

Nominal sizes are in `SIZE` in `shared/game-config/maps/scrapyard.ts` and enforced by the validator. Placements may scale a module to its collision box. Containers and drums use `HW_PaintTint`, which each placement recolours.

A model may not look solid where there is no collision, or open where there is. Railings stop players but not shots.

## Detail

Scrapyard models carry a detail pass: bolts, seams, brackets, vents, hazard stripes and hardware. Keep it large enough to read at play distance and keep it inside the collision size. No background buildings: only sky, clouds, hills and mountains beyond the walls.

## Geometry and quality bar

Bevel 0.01–0.04 m with one segment; smooth shading split at 40 degrees. Triangle targets: helmet 500–2,000; body 2,000–6,000; first-person weapon 1,500–5,000; third-person 500–1,500; small prop 100–1,000; large prop 500–3,000. Every asset gets a preview from the one studio setup in `hw_lib.py`, is reviewed next to related assets, and must load in the game.
