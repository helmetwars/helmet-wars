# Scrap machinery

| Field | Value |
| --- | --- |
| Asset ID | `scrapyard-machinery` |
| Gameplay purpose | Large silhouette prop behind or beside combat routes. |
| Shape and silhouette | Scrap compactor/shredder with a hopper, two big rollers and chunky hydraulic arms, readable and uncluttered. |
| Materials | Painted metal, dark metal, rubber hoses. |
| Colour palette | Rust orange #B5602F, steel, charcoal. |
| Dimensions | 3.5 L x 2.2 W x 2.6 H m. |
| Attachment points | Origin at the centre of the footprint, on the ground. |
| Orientation | Upright, Y-up GLB, front of the object facing +Z. |
| Optimization | Target 500-3,000 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane. |
| Reference image | references/maps/scrapyard-machinery.png (not yet provided: attach Helmet Wars reference art before generating) |
| Output file | `assets/source/meshy/hw_scrapyard_machinery_meshy.glb` |

## Prompt

```text
Original 3D game asset for Helmet Wars, a stylized competitive multiplayer browser FPS. Chunky cartoon proportions, simplified geometry, softly beveled edges, clean painted materials, bold recognizable silhouette, minimal surface noise, consistent stylized art direction, lightweight game-ready model. No photorealism, no excessive detail, no background, no text, no unrelated objects. Generate one isolated reusable asset matching the provided Helmet Wars reference artwork. Subject: Scrap machinery. Scrap compactor/shredder with a hopper, two big rollers and chunky hydraulic arms, readable and uncluttered. Materials: Painted metal, dark metal, rubber hoses. Colours: Rust orange #B5602F, steel, charcoal. 3.5 L x 2.2 W x 2.6 H m. Upright, Y-up GLB, front of the object facing +Z. Target 500-3,000 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane.
```

Meshy limits prompt length in some modes. If the field truncates, paste the text up to "Subject:" plus the subject, shape and colour sentences, and set the polygon target in the UI.
