# EsselenTech Homepage Redesign Prototype

Static prototype of a shorter, conversion-focused homepage for esselentech.com, with the wolf mascot "Esselen" as an interactive guide.

## Run
Open `index.html` in a browser (no build step). Or: `python -m http.server` and visit http://localhost:8000.

## Structure
- `index.html`: 6 sections (hero, services cards, proof, process, FAQ, quote form)
- `css/styles.css`: palette taken from the mascot (teal, suit green, coral tie)
- `js/main.js`: scroll progress, reveal, counters, card flip, carousel, form to WhatsApp
- `js/mascot.js`: floating wolf guide, scripted lead-capture chat, contextual bubbles, 20s offer nudge
- `js/wolf3d.js`: the 3D mascot (Three.js). The real mascot artwork is mapped onto a depth-sculpted mesh that is deformed per frame (head nod/roll, walking legs, tail wave, lean, breathing) and turns in 3D. It walks to the section or card you are on and talks. `js/vendor/three.min.js` is Three.js r149.
- Walking uses the frames of the mascot's own walking GIF (`assets/wolf-walk.gif`) packed into `js/wolf-walk-sheet.js`. Rebuild it with `python tools/make_walk_sheet.py` (run from the repo root, needs Pillow). The playback rate follows the wolf's ground speed so the feet do not slide, and the sprite is mirrored in 3D when walking right.
- `js/wolf-texture.js`: the mascot cut-out (`assets/wolf-cutout.png`) embedded as a data URI so it also works from `file://`. Regenerate it if the artwork changes.
- `assets/wolf.jpg`: original mascot image (used for the chat button); `assets/themes/*.svg`: service and portfolio backgrounds

For a fully modelled character (arms that wave and point, full turn-around), have a rigged `.glb` made from the mascot (image-to-3D tools such as Meshy/Rodin, or a 3D artist) and swap it in for the mesh in `wolf3d.js`; the walking and anchoring controller stays the same.

Portfolio items, testimonials and stats are placeholders; replace with real client content.

## Porting to WordPress
1. Rebuild sections in Elementor/Gutenberg using the same colours and the section order above.
2. Add `mascot.js` and the `.guide` markup/CSS via a small plugin or a Custom HTML block (site-wide footer hook). Enqueue scripts with `wp_enqueue_script`.
3. Replace the quote form with Contact Form 7 or WPForms (keep the WhatsApp redirect).
4. Cut the mascot out onto a transparent PNG/WebP for best results; lazy-load images and keep the LocalBusiness schema from `index.html`.
