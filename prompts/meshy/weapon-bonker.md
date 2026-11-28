# Bonker (Combat hammer)

| Field | Value |
| --- | --- |
| Asset ID | `weapon-bonker` |
| Gameplay purpose | Base level-1 combat hammer, used first-person and third-person. Evolution parts are added later in Blender. |
| Shape and silhouette | Huge cartoon war hammer with a barrel-shaped head, banded handle and grip wrap. Exaggerated fictional design, not a replica of any real firearm. No hands, no loose ammunition. Keep clear flat areas for evolution plates and attachments. |
| Materials | Painted metal head, wood or metal shaft, fabric wrap. |
| Colour palette | Orange head, steel bands, charcoal grip. |
| Dimensions | Overall length about 1.00 m. |
| Attachment points | Origin at the right-hand grip. Leave room for a left-hand grip, a top accessory rail, a muzzle point, and a magazine or cell that reads as a separate part. |
| Orientation | Upright, Y-up GLB, front of the object facing +Z. |
| Optimization | Target 1,500-5,000 first-person (a 500-1,500 third-person version is made in Blender) triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane. |
| Reference image | references/weapons/weapon-bonker.png (not yet provided: attach Helmet Wars reference art before generating) |
| Output file | `assets/source/meshy/hw_weapon_bonker_meshy.glb` |

## Prompt

```text
Original 3D game asset for Helmet Wars, a stylized competitive multiplayer browser FPS. Chunky cartoon proportions, simplified geometry, softly beveled edges, clean painted materials, bold recognizable silhouette, minimal surface noise, consistent stylized art direction, lightweight game-ready model. No photorealism, no excessive detail, no background, no text, no unrelated objects. Generate one isolated reusable asset matching the provided Helmet Wars reference artwork. Subject: Bonker (Combat hammer). Huge cartoon war hammer with a barrel-shaped head, banded handle and grip wrap. Exaggerated fictional design, not a replica of any real firearm. No hands, no loose ammunition. Keep clear flat areas for evolution plates and attachments. Materials: Painted metal head, wood or metal shaft, fabric wrap. Colours: Orange head, steel bands, charcoal grip. Overall length about 1.00 m. Upright, Y-up GLB, front of the object facing +Z. Target 1,500-5,000 first-person (a 500-1,500 third-person version is made in Blender) triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane.
```

Meshy limits prompt length in some modes. If the field truncates, paste the text up to "Subject:" plus the subject, shape and colour sentences, and set the polygon target in the UI.
