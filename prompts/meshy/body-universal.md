# Universal character body

| Field | Value |
| --- | --- |
| Asset ID | `body-universal` |
| Gameplay purpose | The one body every player shares. Rigged, animated and fitted with modular armour in Blender. |
| Shape and silhouette | Short chunky stylized humanoid fighter in a relaxed A-pose. Compact torso, short sturdy legs, two arms, gloved hands, chunky boots, clean armour surfaces, small expressive proportions. Smooth rounded head stub that sits fully inside a helmet. NO helmet, NO weapon, NO backpack, no permanent accessories. |
| Materials | Painted armour plates, fabric undersuit, rubber gloves and boot soles, each clearly separated so they can be recoloured. |
| Colour palette | Off-white #F4F3ED plates, charcoal #292D35 undersuit, orange #FF7924 small accents. |
| Dimensions | Height 1.50 m to the top of the head stub (1.60 m once helmeted). Width at most 0.80 m. |
| Attachment points | Standard humanoid layout for rigging: clear neck/head socket at 1.25 m, chest, shoulders, hands, boots and upper back unobstructed. |
| Orientation | Upright, Y-up GLB, front of the object facing +Z. |
| Optimization | Target 2,000-6,000 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane. |
| Reference image | references/characters/body-universal.png (not yet provided: attach Helmet Wars reference art before generating) |
| Output file | `assets/source/meshy/hw_body_universal_meshy.glb` |

## Prompt

```text
Original 3D game asset for Helmet Wars, a stylized competitive multiplayer browser FPS. Chunky cartoon proportions, simplified geometry, softly beveled edges, clean painted materials, bold recognizable silhouette, minimal surface noise, consistent stylized art direction, lightweight game-ready model. No photorealism, no excessive detail, no background, no text, no unrelated objects. Generate one isolated reusable asset matching the provided Helmet Wars reference artwork. Subject: Universal character body. Short chunky stylized humanoid fighter in a relaxed A-pose. Compact torso, short sturdy legs, two arms, gloved hands, chunky boots, clean armour surfaces, small expressive proportions. Smooth rounded head stub that sits fully inside a helmet. NO helmet, NO weapon, NO backpack, no permanent accessories. Materials: Painted armour plates, fabric undersuit, rubber gloves and boot soles, each clearly separated so they can be recoloured. Colours: Off-white #F4F3ED plates, charcoal #292D35 undersuit, orange #FF7924 small accents. Height 1.50 m to the top of the head stub (1.60 m once helmeted). Width at most 0.80 m. Upright, Y-up GLB, front of the object facing +Z. Target 2,000-6,000 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane.
```

Meshy limits prompt length in some modes. If the field truncates, paste the text up to "Subject:" plus the subject, shape and colour sentences, and set the polygon target in the UI.
