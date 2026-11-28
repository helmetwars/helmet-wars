# Maintenance robot

| Field | Value |
| --- | --- |
| Asset ID | `zero-robot` |
| Gameplay purpose | Set dressing and cover. |
| Shape and silhouette | Squat service robot with one round eye, two tool arms and treads. |
| Materials | Plastic, metal, emissive eye. |
| Colour palette | Hazard yellow, charcoal, cyan. |
| Dimensions | 1.0 W x 1.0 D x 1.3 H m. |
| Attachment points | Origin at the centre of the footprint, on the ground. |
| Orientation | Upright, Y-up GLB, front of the object facing +Z. |
| Optimization | Target 500-1,500 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane. |
| Reference image | references/maps/zero-robot.png (not yet provided: attach Helmet Wars reference art before generating) |
| Output file | `assets/source/meshy/hw_zero_robot_meshy.glb` |

## Prompt

```text
Original 3D game asset for Helmet Wars, a stylized competitive multiplayer browser FPS. Chunky cartoon proportions, simplified geometry, softly beveled edges, clean painted materials, bold recognizable silhouette, minimal surface noise, consistent stylized art direction, lightweight game-ready model. No photorealism, no excessive detail, no background, no text, no unrelated objects. Generate one isolated reusable asset matching the provided Helmet Wars reference artwork. Subject: Maintenance robot. Squat service robot with one round eye, two tool arms and treads. Materials: Plastic, metal, emissive eye. Colours: Hazard yellow, charcoal, cyan. 1.0 W x 1.0 D x 1.3 H m. Upright, Y-up GLB, front of the object facing +Z. Target 500-1,500 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane.
```

Meshy limits prompt length in some modes. If the field truncates, paste the text up to "Subject:" plus the subject, shape and colour sentences, and set the polygon target in the UI.
