# Futuristic vehicle

| Field | Value |
| --- | --- |
| Asset ID | `neon-vehicle` |
| Gameplay purpose | Rooftop cover and landmark. |
| Shape and silhouette | Wheel-less hover car with a rounded cab and side thrusters. |
| Materials | Glossy painted metal, glass, emissive strips. |
| Colour palette | Violet #7357C9, cyan, charcoal. |
| Dimensions | 3.6 L x 1.8 W x 1.4 H m. |
| Attachment points | Origin at the centre of the footprint, on the ground. |
| Orientation | Upright, Y-up GLB, front of the object facing +Z. |
| Optimization | Target 500-3,000 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane. |
| Reference image | references/maps/neon-vehicle.png (not yet provided: attach Helmet Wars reference art before generating) |
| Output file | `assets/source/meshy/hw_neon_vehicle_meshy.glb` |

## Prompt

```text
Original 3D game asset for Helmet Wars, a stylized competitive multiplayer browser FPS. Chunky cartoon proportions, simplified geometry, softly beveled edges, clean painted materials, bold recognizable silhouette, minimal surface noise, consistent stylized art direction, lightweight game-ready model. No photorealism, no excessive detail, no background, no text, no unrelated objects. Generate one isolated reusable asset matching the provided Helmet Wars reference artwork. Subject: Futuristic vehicle. Wheel-less hover car with a rounded cab and side thrusters. Materials: Glossy painted metal, glass, emissive strips. Colours: Violet #7357C9, cyan, charcoal. 3.6 L x 1.8 W x 1.4 H m. Upright, Y-up GLB, front of the object facing +Z. Target 500-3,000 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane.
```

Meshy limits prompt length in some modes. If the field truncates, paste the text up to "Subject:" plus the subject, shape and colour sentences, and set the polygon target in the UI.
