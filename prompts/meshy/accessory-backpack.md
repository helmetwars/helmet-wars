# Tactical backpack

| Field | Value |
| --- | --- |
| Asset ID | `accessory-backpack` |
| Gameplay purpose | Cosmetic back attachment; must not affect hitboxes. |
| Shape and silhouette | Compact rounded backpack with two pouches and a bedroll. |
| Materials | Fabric, rubber, plastic buckles. |
| Colour palette | Olive, charcoal, orange tabs. |
| Dimensions | 0.40 W x 0.22 D x 0.42 H m. |
| Attachment points | Origin at the centre of the face that touches the character back (upper-back socket). |
| Orientation | Upright, Y-up GLB, front of the object facing +Z. |
| Optimization | Target 300-1,200 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane. |
| Reference image | references/characters/accessory-backpack.png (not yet provided: attach Helmet Wars reference art before generating) |
| Output file | `assets/source/meshy/hw_accessory_backpack_meshy.glb` |

## Prompt

```text
Original 3D game asset for Helmet Wars, a stylized competitive multiplayer browser FPS. Chunky cartoon proportions, simplified geometry, softly beveled edges, clean painted materials, bold recognizable silhouette, minimal surface noise, consistent stylized art direction, lightweight game-ready model. No photorealism, no excessive detail, no background, no text, no unrelated objects. Generate one isolated reusable asset matching the provided Helmet Wars reference artwork. Subject: Tactical backpack. Compact rounded backpack with two pouches and a bedroll. Materials: Fabric, rubber, plastic buckles. Colours: Olive, charcoal, orange tabs. 0.40 W x 0.22 D x 0.42 H m. Upright, Y-up GLB, front of the object facing +Z. Target 300-1,200 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane.
```

Meshy limits prompt length in some modes. If the field truncates, paste the text up to "Subject:" plus the subject, shape and colour sentences, and set the polygon target in the UI.
