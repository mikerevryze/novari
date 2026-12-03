# Art slots

Every image on the site comes from a named slot in `public/art/manifest.json`. To use a final file, put it in `public/art/`, then change that slot's `src` (and `width`/`height` to the file's real size, keeping the aspect ratio). Placeholders are SVGs from `node scripts/generate-art.mjs`.

Photos: JPG or WebP, people 30 to 55, real light, no before/after, no white coats. Renders: transparent PNG or WebP with a soft shadow baked in.

| Slot | Type | Recommended size | Where | Shot |
|---|---|---|---|---|
| `hero-quiz` | photo | 1200 × 1500 | Home hero bento (quiz tile) | Adult in their 40s mid-stride on an early-morning run, warm low sun, shot from the side with room above for text. |
| `hero-catalog` | render | 1200 × 1500 | Home hero bento (catalog tile) | Product group render: a vial, a dropper bottle and a few tablets floating on a warm sand gradient with soft shadows. |
| `goal-recovery` | photo | 1600 × 1200 | Home Recovery panel | Adult 35 to 50 stretching or foam rolling after a gym session, natural light, real sweat, no posing. |
| `goal-sleep` | photo | 1600 × 1200 | Home Sleep panel | Calm bedroom at night, adult 30 to 55 reading or settling in under a warm lamp, deep navy tones. |
| `goal-energy` | photo | 1600 × 1200 | Home Energy panel | Adult 30 to 50 on a morning bike ride or run outdoors, bright amber sunrise light. |
| `goal-longevity` | photo | 1600 × 1200 | Home Longevity panel | Adults in their 50s hiking a ridge trail or sitting in a sauna, teal and green tones, candid. |
| `tracker-bg` | photo | 1600 × 1200 | Home tracker section, behind the phone | Warm sauna interior with wood slats and soft steam, out of focus; a phone mockup sits on top. |
| `how-quiz` | render | 800 × 800 | Home How it works, step 1 | Phone showing quiz answer tiles, floating on a sand gradient with a soft shadow. |
| `how-provider` | render | 800 × 800 | Home How it works, step 2 | Abstract provider review: a message card with a check mark on deep teal. No people, no white coats. |
| `how-ship` | render | 800 × 800 | Home How it works, step 3 | Novari shipping box with motion lines on a clay gradient. |
| `render-vial` | render | 1000 × 1000 | Injection products (cards, carousels, product pages, hero pill) | Glass vial with navy cap and amber label, transparent background, soft drop shadow. |
| `render-dropper` | render | 1000 × 1000 | Under-the-tongue products | Clay dropper bottle with cream label, transparent background, soft drop shadow. |
| `render-tablets` | render | 1000 × 1000 | Tablets, capsules, oral, troches | A few tablets and capsules in brand colors, transparent background, soft drop shadow. |
| `render-cream` | render | 1000 × 1000 | Creams and patches | Cream jar with navy lid and teal label, transparent background, soft drop shadow. |
| `render-nasal` | render | 1000 × 1000 | Nasal sprays | Nasal spray bottle with amber tip and teal label, transparent background, soft drop shadow. |
| `render-labkit` | render | 1000 × 1000 | At-home lab kit cards, /labs header | At-home lab kit box with a sample tube, transparent background, soft drop shadow. |
| `render-tubes` | render | 1000 × 1000 | Lab visit panel cards | Three blood sample tubes in a small rack, transparent background, soft drop shadow. |
