// Writes prompts/meshy/*.md and prompts/meshy/REQUEST_LIST.md from meshy-assets.mjs.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BETA_IDS, FIRST_REQUEST_IDS, MESHY_ASSETS, STYLE, fileName } from './meshy-assets.mjs';

const out = join(dirname(fileURLToPath(import.meta.url)), '../../prompts/meshy');
mkdirSync(out, { recursive: true });
rmSync(join(out, '.gitkeep'), { force: true });

if (MESHY_ASSETS.length !== 32) throw new Error(`Expected 32 Meshy assets, found ${MESHY_ASSETS.length}`);

for (const a of MESHY_ASSETS) {
  const reference = `references/${a.folder}/${a.id}.png (not yet provided: attach Helmet Wars reference art before generating)`;
  const orientation = 'Upright, Y-up GLB, front of the object facing +Z.';
  const optimization = `Target ${a.tris} triangles. One mesh object where practical, at most 4 materials, textures 1024 px or smaller, no hidden interior geometry, no ground plane.`;
  const prompt = `${STYLE} Subject: ${a.name}. ${a.shape} Materials: ${a.materials} Colours: ${a.colors} ${a.size} ${orientation} ${optimization}`;
  writeFileSync(
    join(out, `${a.id}.md`),
    `# ${a.name}
${a.note ? `\n> ${a.note}\n` : ''}
| Field | Value |
| --- | --- |
| Asset ID | \`${a.id}\` |
| Gameplay purpose | ${a.purpose} |
| Shape and silhouette | ${a.shape} |
| Materials | ${a.materials} |
| Colour palette | ${a.colors} |
| Dimensions | ${a.size} |
| Attachment points | ${a.attach} |
| Orientation | ${orientation} |
| Optimization | ${optimization} |
| Reference image | ${reference} |
| Output file | \`assets/source/meshy/${fileName(a)}\` |

## Prompt

\`\`\`text
${prompt}
\`\`\`

Meshy limits prompt length in some modes. If the field truncates, paste the text up to "Subject:" plus the subject, shape and colour sentences, and set the polygon target in the UI.
`,
  );
}

const rows = (list) =>
  list.map((a) => `| [${a.name}](${a.id}.md) | ${a.group} | ${a.tris.split(' ')[0]} | \`${fileName(a)}\` | Awaiting Meshy |`).join('\n');
const head = '| Model | Group | Triangles | Save as (in assets/source/meshy/) | Status |\n| --- | --- | --- | --- | --- |';
const pick = (ids) => ids.map((id) => MESHY_ASSETS.find((a) => a.id === id));

writeFileSync(
  join(out, 'REQUEST_LIST.md'),
  `# Meshy request list (32 base models)

No Meshy connection exists in this project, so generate these manually. Nothing here has been generated and no credits have been spent.

## Request first: Scrapyard decoration (never blocks map work)

${head}
${rows(pick(FIRST_REQUEST_IDS))}

## Required for final art in the first public beta (7)

The Trooper helmet already has a Blender-made version, so only replace it if you want to.

${head}
${rows(pick(BETA_IDS))}

## Later

${head}
${rows(MESHY_ASSETS.filter((a) => !BETA_IDS.includes(a.id) && !FIRST_REQUEST_IDS.includes(a.id)))}

Attach reference artwork to each generation. Check that your Meshy plan grants the usage rights you need (see LICENSES.md) before using output publicly.
`,
);
console.log(`Wrote ${MESHY_ASSETS.length} prompts to prompts/meshy/`);
