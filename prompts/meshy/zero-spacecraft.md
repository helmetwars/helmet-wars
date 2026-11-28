# Spacecraft

| Field | Value |
| --- | --- |
| Asset ID | `zero-spacecraft` |
| Gameplay purpose | Hangar landmark. |
| Shape and silhouette | Stubby shuttle with short wings, rounded cockpit and two big engines. |
| Materials | Painted hull panels, glass, emissive engines. |
| Colour palette | Off-white, orange, cyan. |
| Dimensions | 7 L x 5 W x 2.6 H m. |
| Attachment points | Origin at the centre of the footprint, on the ground. |
| Orientation | Upright, Y-up GLB, front of the object facing +Z. |
| Optimization | Target 500-3,000 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane. |
| Reference image | references/maps/zero-spacecraft.png (not yet provided: attach Helmet Wars reference art before generating) |
| Output file | `assets/source/meshy/hw_zero_spacecraft_meshy.glb` |

## Prompt

```text
Original 3D game asset for Helmet Wars, a stylized competitive multiplayer browser FPS. Chunky cartoon proportions, simplified geometry, softly beveled edges, clean painted materials, bold recognizable silhouette, minimal surface noise, consistent stylized art direction, lightweight game-ready model. No photorealism, no excessive detail, no background, no text, no unrelated objects. Generate one isolated reusable asset matching the provided Helmet Wars reference artwork. Subject: Spacecraft. Stubby shuttle with short wings, rounded cockpit and two big engines. Materials: Painted hull panels, glass, emissive engines. Colours: Off-white, orange, cyan. 7 L x 5 W x 2.6 H m. Upright, Y-up GLB, front of the object facing +Z. Target 500-3,000 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane.
```

Meshy limits prompt length in some modes. If the field truncates, paste the text up to "Subject:" plus the subject, shape and colour sentences, and set the polygon target in the UI.
