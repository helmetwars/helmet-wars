# Surveillance drone

| Field | Value |
| --- | --- |
| Asset ID | `neon-drone` |
| Gameplay purpose | Animated ambient flyer. |
| Shape and silhouette | Rounded drone with one big lens and four ducted fans. |
| Materials | Plastic, dark metal, emissive lens. |
| Colour palette | Off-white, charcoal, cyan. |
| Dimensions | 0.9 W x 0.9 D x 0.4 H m. |
| Attachment points | Origin at the centre of the footprint, on the ground. |
| Orientation | Upright, Y-up GLB, front of the object facing +Z. |
| Optimization | Target 500-1,500 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane. |
| Reference image | references/maps/neon-drone.png (not yet provided: attach Helmet Wars reference art before generating) |
| Output file | `assets/source/meshy/hw_neon_drone_meshy.glb` |

## Prompt

```text
Original 3D game asset for Helmet Wars, a stylized competitive multiplayer browser FPS. Chunky cartoon proportions, simplified geometry, softly beveled edges, clean painted materials, bold recognizable silhouette, minimal surface noise, consistent stylized art direction, lightweight game-ready model. No photorealism, no excessive detail, no background, no text, no unrelated objects. Generate one isolated reusable asset matching the provided Helmet Wars reference artwork. Subject: Surveillance drone. Rounded drone with one big lens and four ducted fans. Materials: Plastic, dark metal, emissive lens. Colours: Off-white, charcoal, cyan. 0.9 W x 0.9 D x 0.4 H m. Upright, Y-up GLB, front of the object facing +Z. Target 500-1,500 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane.
```

Meshy limits prompt length in some modes. If the field truncates, paste the text up to "Subject:" plus the subject, shape and colour sentences, and set the polygon target in the UI.
