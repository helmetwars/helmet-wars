# Futuristic jetpack

| Field | Value |
| --- | --- |
| Asset ID | `accessory-jetpack` |
| Gameplay purpose | Cosmetic back attachment; grants no movement ability. |
| Shape and silhouette | Twin short thrusters joined by a rounded core, small fins. |
| Materials | Painted metal, emissive nozzles. |
| Colour palette | Off-white, steel, cyan glow. |
| Dimensions | 0.45 W x 0.25 D x 0.45 H m. |
| Attachment points | Origin at the centre of the face that touches the character back (upper-back socket). |
| Orientation | Upright, Y-up GLB, front of the object facing +Z. |
| Optimization | Target 300-1,200 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane. |
| Reference image | references/characters/accessory-jetpack.png (not yet provided: attach Helmet Wars reference art before generating) |
| Output file | `assets/source/meshy/hw_accessory_jetpack_meshy.glb` |

## Prompt

```text
Original 3D game asset for Helmet Wars, a stylized competitive multiplayer browser FPS. Chunky cartoon proportions, simplified geometry, softly beveled edges, clean painted materials, bold recognizable silhouette, minimal surface noise, consistent stylized art direction, lightweight game-ready model. No photorealism, no excessive detail, no background, no text, no unrelated objects. Generate one isolated reusable asset matching the provided Helmet Wars reference artwork. Subject: Futuristic jetpack. Twin short thrusters joined by a rounded core, small fins. Materials: Painted metal, emissive nozzles. Colours: Off-white, steel, cyan glow. 0.45 W x 0.25 D x 0.45 H m. Upright, Y-up GLB, front of the object facing +Z. Target 300-1,200 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane.
```

Meshy limits prompt length in some modes. If the field truncates, paste the text up to "Subject:" plus the subject, shape and colour sentences, and set the polygon target in the UI.
