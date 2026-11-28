# Glitch (Energy blaster)

| Field | Value |
| --- | --- |
| Asset ID | `weapon-glitch` |
| Gameplay purpose | Base level-1 energy blaster, used first-person and third-person. Evolution parts are added later in Blender. |
| Shape and silhouette | Futuristic blaster with an exposed glowing energy cell and split prong muzzle. Exaggerated fictional design, not a replica of any real firearm. No hands, no loose ammunition. Keep clear flat areas for evolution plates and attachments. |
| Materials | Smooth plastic, dark metal, emissive cell. |
| Colour palette | Off-white, charcoal, cyan #24CEDD glow. |
| Dimensions | Overall length about 0.65 m. |
| Attachment points | Origin at the right-hand grip. Leave room for a left-hand grip, a top accessory rail, a muzzle point, and a magazine or cell that reads as a separate part. |
| Orientation | Upright, Y-up GLB, front of the object facing +Z. |
| Optimization | Target 1,500-5,000 first-person (a 500-1,500 third-person version is made in Blender) triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane. |
| Reference image | references/weapons/weapon-glitch.png (not yet provided: attach Helmet Wars reference art before generating) |
| Output file | `assets/source/meshy/hw_weapon_glitch_meshy.glb` |

## Prompt

```text
Original 3D game asset for Helmet Wars, a stylized competitive multiplayer browser FPS. Chunky cartoon proportions, simplified geometry, softly beveled edges, clean painted materials, bold recognizable silhouette, minimal surface noise, consistent stylized art direction, lightweight game-ready model. No photorealism, no excessive detail, no background, no text, no unrelated objects. Generate one isolated reusable asset matching the provided Helmet Wars reference artwork. Subject: Glitch (Energy blaster). Futuristic blaster with an exposed glowing energy cell and split prong muzzle. Exaggerated fictional design, not a replica of any real firearm. No hands, no loose ammunition. Keep clear flat areas for evolution plates and attachments. Materials: Smooth plastic, dark metal, emissive cell. Colours: Off-white, charcoal, cyan #24CEDD glow. Overall length about 0.65 m. Upright, Y-up GLB, front of the object facing +Z. Target 1,500-5,000 first-person (a 500-1,500 third-person version is made in Blender) triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane.
```

Meshy limits prompt length in some modes. If the field truncates, paste the text up to "Subject:" plus the subject, shape and colour sentences, and set the polygon target in the UI.
