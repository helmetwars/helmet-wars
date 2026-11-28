# Astronaut equipment

| Field | Value |
| --- | --- |
| Asset ID | `zero-equipment` |
| Gameplay purpose | Small cover cluster in labs. |
| Shape and silhouette | One rack holding two oxygen tanks, a tool case and a folded suit pack, modelled as a single unit. |
| Materials | Painted metal, fabric, plastic. |
| Colour palette | Off-white, steel, orange. |
| Dimensions | 1.4 W x 0.7 D x 1.5 H m. |
| Attachment points | Origin at the centre of the footprint, on the ground. |
| Orientation | Upright, Y-up GLB, front of the object facing +Z. |
| Optimization | Target 500-1,500 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane. |
| Reference image | references/maps/zero-equipment.png (not yet provided: attach Helmet Wars reference art before generating) |
| Output file | `assets/source/meshy/hw_zero_equipment_meshy.glb` |

## Prompt

```text
Original 3D game asset for Helmet Wars, a stylized competitive multiplayer browser FPS. Chunky cartoon proportions, simplified geometry, softly beveled edges, clean painted materials, bold recognizable silhouette, minimal surface noise, consistent stylized art direction, lightweight game-ready model. No photorealism, no excessive detail, no background, no text, no unrelated objects. Generate one isolated reusable asset matching the provided Helmet Wars reference artwork. Subject: Astronaut equipment. One rack holding two oxygen tanks, a tool case and a folded suit pack, modelled as a single unit. Materials: Painted metal, fabric, plastic. Colours: Off-white, steel, orange. 1.4 W x 0.7 D x 1.5 H m. Upright, Y-up GLB, front of the object facing +Z. Target 500-1,500 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane.
```

Meshy limits prompt length in some modes. If the field truncates, paste the text up to "Subject:" plus the subject, shape and colour sentences, and set the polygon target in the UI.
