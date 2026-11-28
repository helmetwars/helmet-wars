# Trooper helmet

> A Blender-made Trooper helmet already exists (requested explicitly): assets/characters/helmets/hw_helmet_trooper.glb. Generate this only if you want a Meshy replacement.

| Field | Value |
| --- | --- |
| Asset ID | `helmet-trooper` |
| Gameplay purpose | Interchangeable head cosmetic and gameplay-archetype marker. The main way players are told apart. |
| Shape and silhouette | Rounded tactical military helmet with a stylized open face area, thick brim, side ear guards and a low top ridge. Isolated helmet only: no body, no neck, no human head or face. Face/visor area left clean and fairly flat so expressions can be drawn on it. |
| Materials | Painted metal shell, rubber trim, dark glass visor. |
| Colour palette | Olive #6E7F4E shell, charcoal #292D35 trim, orange #FF7924 stripe. |
| Dimensions | Envelope 0.70 W x 0.72 D x 0.62 H m. Decorative protrusions may reach 0.85 m wide at most. |
| Attachment points | Origin at the head socket (centre of the head volume, 1.25 m above the character feet). Helmet spans about -0.30 to +0.35 m vertically around it. Open underside. |
| Orientation | Upright, Y-up GLB, front of the object facing +Z. |
| Optimization | Target 500-2,000 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane. |
| Reference image | references/characters/helmet-trooper.png (not yet provided: attach Helmet Wars reference art before generating) |
| Output file | `assets/source/meshy/hw_helmet_trooper_meshy.glb` |

## Prompt

```text
Original 3D game asset for Helmet Wars, a stylized competitive multiplayer browser FPS. Chunky cartoon proportions, simplified geometry, softly beveled edges, clean painted materials, bold recognizable silhouette, minimal surface noise, consistent stylized art direction, lightweight game-ready model. No photorealism, no excessive detail, no background, no text, no unrelated objects. Generate one isolated reusable asset matching the provided Helmet Wars reference artwork. Subject: Trooper helmet. Rounded tactical military helmet with a stylized open face area, thick brim, side ear guards and a low top ridge. Isolated helmet only: no body, no neck, no human head or face. Face/visor area left clean and fairly flat so expressions can be drawn on it. Materials: Painted metal shell, rubber trim, dark glass visor. Colours: Olive #6E7F4E shell, charcoal #292D35 trim, orange #FF7924 stripe. Envelope 0.70 W x 0.72 D x 0.62 H m. Decorative protrusions may reach 0.85 m wide at most. Upright, Y-up GLB, front of the object facing +Z. Target 500-2,000 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane.
```

Meshy limits prompt length in some modes. If the field truncates, paste the text up to "Subject:" plus the subject, shape and colour sentences, and set the polygon target in the UI.
