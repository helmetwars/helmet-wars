// Single source of truth for the 32 Meshy base models. Edit here, then run:
//   node tools/asset-processing/gen-meshy-prompts.mjs

export const STYLE =
  'Original 3D game asset for Helmet Wars, a stylized competitive multiplayer browser FPS. Chunky cartoon proportions, simplified geometry, softly beveled edges, clean painted materials, bold recognizable silhouette, minimal surface noise, consistent stylized art direction, lightweight game-ready model. No photorealism, no excessive detail, no background, no text, no unrelated objects. Generate one isolated reusable asset matching the provided Helmet Wars reference artwork.';

const helmet = (slug, name, shape, materials, colors, extra = {}) => ({
  id: `helmet-${slug}`,
  name: `${name} helmet`,
  category: 'helmet',
  group: 'characters',
  purpose: 'Interchangeable head cosmetic and gameplay-archetype marker. The main way players are told apart.',
  shape: `${shape} Isolated helmet only: no body, no neck, no human head or face. Face/visor area left clean and fairly flat so expressions can be drawn on it.`,
  materials,
  colors,
  size: 'Envelope 0.70 W x 0.72 D x 0.62 H m. Decorative protrusions may reach 0.85 m wide at most.',
  attach: 'Origin at the head socket (centre of the head volume, 1.25 m above the character feet). Helmet spans about -0.30 to +0.35 m vertically around it. Open underside.',
  tris: '500-2,000',
  folder: 'characters',
  ...extra,
});

const weapon = (slug, name, role, shape, materials, colors, length) => ({
  id: `weapon-${slug}`,
  name: `${name} (${role})`,
  category: 'weapon',
  group: 'weapons',
  purpose: `Base level-1 ${role.toLowerCase()}, used first-person and third-person. Evolution parts are added later in Blender.`,
  shape: `${shape} Exaggerated fictional design, not a replica of any real firearm. No hands, no loose ammunition. Keep clear flat areas for evolution plates and attachments.`,
  materials,
  colors,
  size: `Overall length about ${length} m.`,
  attach: 'Origin at the right-hand grip. Leave room for a left-hand grip, a top accessory rail, a muzzle point, and a magazine or cell that reads as a separate part.',
  tris: '1,500-5,000 first-person (a 500-1,500 third-person version is made in Blender)',
  folder: 'weapons',
});

const prop = (id, name, category, group, purpose, shape, materials, colors, size, tris = '500-3,000') => ({
  id, name, category, group, purpose, shape, materials, colors, size, tris,
  attach: 'Origin at the centre of the footprint, on the ground.',
  folder: 'maps',
});

export const MESHY_ASSETS = [
  {
    id: 'body-universal',
    name: 'Universal character body',
    category: 'character',
    group: 'characters',
    purpose: 'The one body every player shares. Rigged, animated and fitted with modular armour in Blender.',
    shape: 'Short chunky stylized humanoid fighter in a relaxed A-pose. Compact torso, short sturdy legs, two arms, gloved hands, chunky boots, clean armour surfaces, small expressive proportions. Smooth rounded head stub that sits fully inside a helmet. NO helmet, NO weapon, NO backpack, no permanent accessories.',
    materials: 'Painted armour plates, fabric undersuit, rubber gloves and boot soles, each clearly separated so they can be recoloured.',
    colors: 'Off-white #F4F3ED plates, charcoal #292D35 undersuit, orange #FF7924 small accents.',
    size: 'Height 1.50 m to the top of the head stub (1.60 m once helmeted). Width at most 0.80 m.',
    attach: 'Standard humanoid layout for rigging: clear neck/head socket at 1.25 m, chest, shoulders, hands, boots and upper back unobstructed.',
    tris: '2,000-6,000',
    folder: 'characters',
  },
  helmet('trooper', 'Trooper', 'Rounded tactical military helmet with a stylized open face area, thick brim, side ear guards and a low top ridge.', 'Painted metal shell, rubber trim, dark glass visor.', 'Olive #6E7F4E shell, charcoal #292D35 trim, orange #FF7924 stripe.', {
    note: 'A Blender-made Trooper helmet already exists (requested explicitly): assets/characters/helmets/hw_helmet_trooper.glb. Generate this only if you want a Meshy replacement.',
  }),
  helmet('astronaut', 'Astronaut', 'Rounded space helmet with a large reflective bubble visor, thick neck ring and two small side modules.', 'Painted shell, glossy reflective visor, steel neck ring.', 'Off-white #F4F3ED shell, cyan #24CEDD visor, steel #78828E ring.'),
  helmet('knight', 'Knight', 'Medieval great-helm reinterpreted chunky: distinctive angular faceplate, narrow horizontal visor slit, central ridge, rivet bands.', 'Forged painted metal, dark metal faceplate.', 'Steel #78828E, charcoal #292D35, orange #FF7924 plume stub.'),
  helmet('samurai', 'Samurai', 'Japanese-inspired armoured helmet with layered flared side guards and a recognizable forked crest.', 'Lacquered plates, metal crest, fabric cord details.', 'Deep red #B8363A, charcoal #292D35, gold-yellow #E8B23A crest.'),
  helmet('racing', 'Racing', 'Aerodynamic motorcycle-inspired helmet with a sleek wraparound visor, chin bar and rear spoiler.', 'Glossy plastic shell, tinted glass visor.', 'Orange #FF7924 shell, off-white #F4F3ED stripe, charcoal visor.'),
  helmet('cyber', 'Cyber', 'Futuristic robotic helmet whose whole front is a flat screen for an expressive digital face; small antenna fins.', 'Smooth plastic and dark metal, emissive screen and accents.', 'Charcoal #292D35, cyan #24CEDD emissive.'),
  helmet('construction', 'Construction', 'Chunky industrial hard hat with reinforced ribs, wide brim, headlamp block and ear defenders.', 'Tough plastic, rubber ear defenders, metal lamp bracket.', 'Safety yellow #F4B82E, charcoal #292D35, orange #FF7924.'),
  helmet('viking', 'Viking', 'Stylized rounded helm with a nose guard, riveted band and two bold curved horns.', 'Hammered painted metal, matte horn, leather strap.', 'Steel #78828E, off-white #F4F3ED horns, brown #7A5236 leather.'),

  weapon('ripper', 'Ripper', 'Assault rifle', 'Chunky mid-length rifle with a blocky receiver, oversized curved magazine and toothed front shroud.', 'Painted metal, dark metal barrel, rubber grips.', 'Charcoal body, orange #FF7924 shroud, steel details.', '0.75'),
  weapon('buzz', 'Buzz', 'Submachine gun', 'Compact stubby gun with a round drum-like magazine and vented barrel.', 'Painted metal, plastic shell, rubber grip.', 'Yellow #F4B82E and charcoal.', '0.50'),
  weapon('boomstick', 'Boomstick', 'Shotgun', 'Fat double-barrel pump shotgun with a flared muzzle and thick wooden pump.', 'Painted metal, wood, rubber butt pad.', 'Steel barrels, warm wood #9A6637, orange band.', '0.80'),
  weapon('longshot', 'Longshot', 'Sniper rifle', 'Long slim barrel with an oversized scope, skeletal stock and bold muzzle brake.', 'Painted metal, dark metal barrel, glass scope lens.', 'Off-white body, charcoal barrel, cyan #24CEDD lens.', '1.05'),
  weapon('popper', 'Popper', 'Pistol', 'Toy-like oversized pistol with a bulbous barrel and chunky trigger guard.', 'Painted metal and plastic.', 'Orange #FF7924 and off-white.', '0.30'),
  weapon('shredder', 'Shredder', 'Minigun', 'Heavy rotary gun with six thick barrels, a top carry handle and a boxy ammo drum.', 'Dark metal barrels, painted housing.', 'Charcoal, steel, hazard yellow.', '0.95'),
  weapon('kaboom', 'Kaboom', 'Launcher', 'Wide tube launcher with a big rounded muzzle ring, side drum and shoulder pad.', 'Painted metal, rubber pad.', 'Red #D8483C, charcoal, off-white stripes.', '0.90'),
  weapon('glitch', 'Glitch', 'Energy blaster', 'Futuristic blaster with an exposed glowing energy cell and split prong muzzle.', 'Smooth plastic, dark metal, emissive cell.', 'Off-white, charcoal, cyan #24CEDD glow.', '0.65'),
  weapon('bonker', 'Bonker', 'Combat hammer', 'Huge cartoon war hammer with a barrel-shaped head, banded handle and grip wrap.', 'Painted metal head, wood or metal shaft, fabric wrap.', 'Orange head, steel bands, charcoal grip.', '1.00'),

  prop('scrapyard-crane', 'Industrial crane', 'landmark', 'scrapyard', 'Central landmark visible from everywhere; decoration around the collision mast.', 'Lattice tower with a long horizontal jib, counterweight, operator cab and a hanging magnet. Base mast must stay within a 1.6 x 1.6 m column up to 7.5 m.', 'Painted metal, dark metal cables, glass cab windows.', 'Hazard yellow #F4B82E, charcoal, orange.', 'About 14 H x 14 L (jib) x 3 W m. Jib must sit above 8 m.'),
  prop('scrapyard-forklift', 'Forklift', 'prop', 'scrapyard', 'Ground cover and set dressing.', 'Compact chunky forklift with roll cage, mast and forks lowered.', 'Painted metal, rubber tyres.', 'Orange, charcoal, steel.', '2.4 L x 1.3 W x 2.0 H m.'),
  prop('scrapyard-generator', 'Industrial generator', 'prop', 'scrapyard', 'Waist-to-head-high cover near spawns.', 'Boxy generator with louvred side panels, exhaust pipe, control box and skid base.', 'Painted metal, dark metal grilles.', 'Teal #2F8C8C, charcoal, off-white.', '2.4 L x 1.2 W x 1.5 H m.'),
  prop('scrapyard-machinery', 'Scrap machinery', 'prop', 'scrapyard', 'Large silhouette prop behind or beside combat routes.', 'Scrap compactor/shredder with a hopper, two big rollers and chunky hydraulic arms, readable and uncluttered.', 'Painted metal, dark metal, rubber hoses.', 'Rust orange #B5602F, steel, charcoal.', '3.5 L x 2.2 W x 2.6 H m.'),

  prop('neon-vehicle', 'Futuristic vehicle', 'prop', 'neon-district', 'Rooftop cover and landmark.', 'Wheel-less hover car with a rounded cab and side thrusters.', 'Glossy painted metal, glass, emissive strips.', 'Violet #7357C9, cyan, charcoal.', '3.6 L x 1.8 W x 1.4 H m.'),
  prop('neon-drone', 'Surveillance drone', 'prop', 'neon-district', 'Animated ambient flyer.', 'Rounded drone with one big lens and four ducted fans.', 'Plastic, dark metal, emissive lens.', 'Off-white, charcoal, cyan.', '0.9 W x 0.9 D x 0.4 H m.', '500-1,500'),
  prop('dust-rock', 'Sandstone rock formation', 'terrain', 'dust-valley', 'Natural cover.', 'Layered rounded sandstone boulders in one cluster.', 'Matte sandstone.', 'Sand #D9A662, terracotta #B5683F.', '4 W x 3 D x 2.5 H m.'),
  prop('dust-cliff', 'Large cliff formation', 'terrain', 'dust-valley', 'Boundary wall segment that can be repeated.', 'Tall flat-backed stratified cliff section with a readable stepped profile.', 'Matte sandstone.', 'Terracotta #B5683F, sand #D9A662.', '12 W x 4 D x 10 H m.'),
  prop('dust-vehicle', 'Abandoned off-road vehicle', 'prop', 'dust-valley', 'Ground cover.', 'Chunky derelict buggy with a roll cage and one missing wheel.', 'Faded paint, rubber, dark metal.', 'Faded orange, sand, charcoal.', '3.4 L x 1.9 W x 1.6 H m.'),
  prop('zero-spacecraft', 'Spacecraft', 'landmark', 'zero-station', 'Hangar landmark.', 'Stubby shuttle with short wings, rounded cockpit and two big engines.', 'Painted hull panels, glass, emissive engines.', 'Off-white, orange, cyan.', '7 L x 5 W x 2.6 H m.'),
  prop('zero-robot', 'Maintenance robot', 'prop', 'zero-station', 'Set dressing and cover.', 'Squat service robot with one round eye, two tool arms and treads.', 'Plastic, metal, emissive eye.', 'Hazard yellow, charcoal, cyan.', '1.0 W x 1.0 D x 1.3 H m.', '500-1,500'),
  prop('zero-equipment', 'Astronaut equipment', 'prop', 'zero-station', 'Small cover cluster in labs.', 'One rack holding two oxygen tanks, a tool case and a folded suit pack, modelled as a single unit.', 'Painted metal, fabric, plastic.', 'Off-white, steel, orange.', '1.4 W x 0.7 D x 1.5 H m.', '500-1,500'),

  prop('accessory-backpack', 'Tactical backpack', 'accessory', 'accessories', 'Cosmetic back attachment; must not affect hitboxes.', 'Compact rounded backpack with two pouches and a bedroll.', 'Fabric, rubber, plastic buckles.', 'Olive, charcoal, orange tabs.', '0.40 W x 0.22 D x 0.42 H m.', '300-1,200'),
  prop('accessory-jetpack', 'Futuristic jetpack', 'accessory', 'accessories', 'Cosmetic back attachment; grants no movement ability.', 'Twin short thrusters joined by a rounded core, small fins.', 'Painted metal, emissive nozzles.', 'Off-white, steel, cyan glow.', '0.45 W x 0.25 D x 0.45 H m.', '300-1,200'),
];

for (const a of MESHY_ASSETS) {
  if (a.category === 'accessory') {
    a.attach = 'Origin at the centre of the face that touches the character back (upper-back socket).';
    a.folder = 'characters';
  }
}

/** Needed before the first public beta can use final art. */
export const BETA_IDS = ['body-universal', 'helmet-trooper', 'helmet-astronaut', 'helmet-knight', 'weapon-ripper', 'weapon-boomstick', 'weapon-longshot'];
/** Requested first because Scrapyard is the first map. Decorative: they never block map work. */
export const FIRST_REQUEST_IDS = ['scrapyard-crane', 'scrapyard-forklift', 'scrapyard-generator', 'scrapyard-machinery'];
export const fileName = (a) => `hw_${a.id.replaceAll('-', '_')}_meshy.glb`;
