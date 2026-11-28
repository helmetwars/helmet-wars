# Industrial crane

| Field | Value |
| --- | --- |
| Asset ID | `scrapyard-crane` |
| Gameplay purpose | Central landmark visible from everywhere; decoration around the collision mast. |
| Shape and silhouette | Lattice tower with a long horizontal jib, counterweight, operator cab and a hanging magnet. Base mast must stay within a 1.6 x 1.6 m column up to 7.5 m. |
| Materials | Painted metal, dark metal cables, glass cab windows. |
| Colour palette | Hazard yellow #F4B82E, charcoal, orange. |
| Dimensions | About 14 H x 14 L (jib) x 3 W m. Jib must sit above 8 m. |
| Attachment points | Origin at the centre of the footprint, on the ground. |
| Orientation | Upright, Y-up GLB, front of the object facing +Z. |
| Optimization | Target 500-3,000 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane. |
| Reference image | references/maps/scrapyard-crane.png (not yet provided: attach Helmet Wars reference art before generating) |
| Output file | `assets/source/meshy/hw_scrapyard_crane_meshy.glb` |

## Prompt

```text
Original 3D game asset for Helmet Wars, a stylized competitive multiplayer browser FPS. Chunky cartoon proportions, simplified geometry, softly beveled edges, clean painted materials, bold recognizable silhouette, minimal surface noise, consistent stylized art direction, lightweight game-ready model. No photorealism, no excessive detail, no background, no text, no unrelated objects. Generate one isolated reusable asset matching the provided Helmet Wars reference artwork. Subject: Industrial crane. Lattice tower with a long horizontal jib, counterweight, operator cab and a hanging magnet. Base mast must stay within a 1.6 x 1.6 m column up to 7.5 m. Materials: Painted metal, dark metal cables, glass cab windows. Colours: Hazard yellow #F4B82E, charcoal, orange. About 14 H x 14 L (jib) x 3 W m. Jib must sit above 8 m. Upright, Y-up GLB, front of the object facing +Z. Target 500-3,000 triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane.
```

Meshy limits prompt length in some modes. If the field truncates, paste the text up to "Subject:" plus the subject, shape and colour sentences, and set the polygon target in the UI.
