# Clinique K — build notes (v8)

You don't need to upload this folder. The live site only needs the HTML files, `assets/` and `images/`.

## What to upload with FileZilla
- `index.html` and the 18 treatment pages (`*.html`)
- `assets/` (the whole folder: `css/`, `js/`, `fonts/`, `img/`, including `img/ba/` and `img/logo.svg`)
- `images/` (the `.webp` files the pages show, plus the `.jpg` copies used as social-share previews)
- PHP files are unchanged. The admin panel only needs `phosphor-icons/regular.css`, `bold.css`, `Phosphor.woff2` and `Phosphor-Bold.woff2`.
- Server rules (caching, compression, and blocking `form_debug.log`) are in `htaccess-additions.txt`. Its first lines explain how to add them without overwriting an existing `.htaccess`.

## How it's built
- `assets/js/tooth3d.js`: the interactive 3D tooth. It's drawn by a tiny WebGL shader, so no 3D library is loaded. Drag to rotate; the toggle morphs it between a natural tooth and an implant.
- `assets/js/site.js`: menus, search, the face map, before/after sliders, reviews, the booking form, and the flying tooth (on every page; set `ENABLED = false` in its section to switch it off, and edit `FIRST`, `INTERVAL` and `WANDER` in milliseconds to change its timing).
- `assets/fonts/ck-icons.woff2`: an icon font cut down to only the icons the treatment pages use (about 2 KB).
- `assets/img/logo.svg`: the logo as one cached file, used by the mobile menu and footer. The header keeps an inline copy so it shows instantly. The logo's shapes are stored in `logo-paths.txt`.

## v5: compact and minimal
- Fonts: Bricolage Grotesque for headings (weights 500–600 only) and Figtree for body text. Body text is 16px (17px on desktop), and Tailwind's `xs` to `4xl` sizes are one step larger than the defaults (see `tailwind.config.js`).
- Removed repeated blocks: the header's top bar, the ticker, the "clinic" and "commitment" cards, the Book button in each treatment category, the doctor fact grid, the stat strip in each treatment-page hero, the "What to Expect" sections and the doctor spotlight on each treatment page.
- `compact_service()` in `build.py` rebuilds every treatment page's booking section from one template, with the doctor intro, contact details and form.

## v7 additions
- **Before/after sliders on treatment pages:** `BA_CASES` in `build.py` maps each page to its photo pairs in `assets/img/ba/`. To add a case, drop in `case-N-before.webp` and `case-N-after.webp`, add it to `BA_CASES`, then run `py build.py`.
- **3D implant explainer** on `dental-implants.html`, built by `implant_block()`. It reuses `tooth3d.js`, which starts in whichever mode the page's `data-mode` sets.
- **FAQs on every treatment page:** new FAQs live in `FAQS` in `build.py`. Their answers only restate what each page already says, so have the clinic review them. The older FAQ sections were restyled to match, with their wording unchanged.
- **Page transitions:** set in `input.css` under "page transitions". The header stays still between pages, and the treatment image morphs from the homepage hover preview or from one treatment page to the next. This works in Chrome/Edge 126+ and Safari 18.2+; other browsers load pages normally.
- **Visit steps:** the line above each step draws in as you scroll, in CSS only. Browsers without scroll-driven animations show the static lines.
- **Google reviews link** in the homepage testimonials.

## v8: face map and clean-up
- **Face map** (homepage, "By concern"): a line-drawn face with six areas that together cover all 18 treatments. `ZONES` in `build.py` holds each area's title, one-line description, point position (as a percentage of the drawing) and treatment pages, and the build refuses to run if a treatment is missing or listed twice. The drawing is `FACE_SVG`; the styling and animation are under "face map" in `input.css`.
- **Unused files** (old images, old homepage versions, `which.php`, unused icon sets, `form_debug.log`) were moved, not deleted, to `Clinique K Modifications 2 - UNUSED FILES` next to this folder, with their original paths kept.
- Social-share JPEGs were recompressed, for example from 690 KB to 120 KB.

## v9: portrait and scroll line
- **Face map portrait:** an illustrated face with closed eyes, side-parted hair to the shoulders, blush and tinted lips, set on the same disc and turning orbit as the 3D tooth. The drawing is `FACE_SVG` in `build.py`; if you move a feature, move its highlight shape in the `hl` group and its point in `ZONES` too.
- **Scroll breeze** (v12, every page; the "scroll breeze" section of `site.js`, styled under "scroll vine" in `input.css`): botanical sprigs grow in from alternating page edges behind each section (a second one on very tall sections). Stems are Euler spirals, the curve a fern frond unrolls in, drawn as tapered shapes, with curling side tendrils, flowering branches, buds, veined leaves and berries.
  - **At rest:** the sprigs are completely still, so they read as printed artwork.
  - **When scrolling:** stems bend against the scroll on a spring and settle back to exactly still. Branches and leaves follow a beat later, blossoms turn with the scroll position, and fast scrolling shakes a few petals loose to drift down.
  - **How it stays behind the text:** `main > section > *` is lifted to `z-index: 1`.
  - **Performance:** each moving part (sprig, side branch, blossom) is its own small layer moved only by CSS transforms, so the breeze never repaints. In testing, scrolling stayed at 60 fps with the pen line running too.
  - **Placement and layout:** the hero sprig sits at 42% of the hero's height, and sprigs near the top curl downwards so they're fully visible. Each page uses a fixed random seed, so it always looks the same.
  - **Reduced motion:** visitors who prefer reduced motion get the still artwork with no breeze.

## v13: centred hero and scroll-drawn pen line
- **Hero** (`index.html`): centred and minimal. The label reads "Doctor-led clinic · Kavuri Hills, Hyderabad", the headline is "Aesthetic care, planned by a surgeon." (`.display-hero` in `input.css`), followed by one paragraph, two buttons and the doctor line. The 3D tooth was moved out of the homepage hero (it's still on `dental-implants.html`), and the 10+ / 18 / 4 facts strip was removed.
- **Pen line** (every page; the "scroll line drawing" section of `site.js`, styled with `.scribble` in `input.css`): one continuous line, inspired by Lemonade's Giveback page, that draws itself down the page as you scroll and sketches four one-stroke drawings on the way: a face in profile, a lock of hair, a smile and a tooth. It ends in a small curl above the footer.
  - **Placement:** drawings go only in the padded gaps between sections, spread evenly and sized to fit, so they never sit behind a photo or card.
  - **Start point:** on the homepage the line starts at `[data-scribble-start]` under the hero; on other pages it starts at the bottom of the first section.
  - **Editing the drawings:** they're the `ART` paths (a 220×260 box using only `M` and `C` commands, starting at the top and ending at the bottom).

## v14: pen-line art
- **Art bands:** full-width bands (`.art-band`, made by `art_band()` in `build.py`) reserve a 480px-tall box (`[data-scribble-art]`) for each drawing, so the art is never squeezed or hidden behind a card. A short caption sits on the other side (`ART_CAPTIONS`).
  - **Homepage:** face, hair, smile and tooth (`HOME_BANDS`).
  - **Treatment pages:** two bands each, one after the hero and one before booking, chosen by specialty (`SERVICE_ART`).
- **Drawings:** the `ART` paths in `site.js` ("scroll line drawing"), drawn in a 300×400 box using `M` (pen lift), `C` and `L`. They are an elegant profile with closed eye and swept-back hair, long wavy hair from behind, full lips with teeth, and a molar with sparkles. The pen line draws through each one in order as you scroll.
- **Sprigs** skip the art bands when choosing where to grow.

## v16: search, neutral look, reviews, 3D tooth back
- **Pen line:** paused. `ENABLED = false` in "scroll line drawing" (`site.js`) and `ART_BANDS = False` in `build.py`; flip both to bring it back.
- **Search:** a full-width drawer that slides down from the top, laid out like a clinic directory.
  - Filter tabs with live counts, popular searches plus a "Popular with men" row, browse by discipline, and a call/book card.
  - Results are numbered rows with descriptions (the 5th field in `TREATMENTS`). Arrow keys, Enter, Esc and `/` work.
- **Neutral look:** the sprigs are now olive (narrow silver-green leaves, olive clusters) and eucalyptus, with falling leaves instead of petals.
- **Face map:** a Her / Him switch (`FACE_SVG` and `FACE_SVG_HIM`, which share the same six areas). Each visit opens on one at random. The blush and lips are champagne rather than pink.
- **Reviews:** a continuous horizontal strip in an interleaved order that pauses on hover, with the original wording kept. To add a review, add a card to both `.reviews-set` copies in `index.html`.
- **3D tooth:** back on the homepage as section (03) "In 3D", via the `@tooth3d` region. It's built by `implant_block(mode="natural", ...)`, the same block the Dental Implants page uses in implant mode. The homepage sections are renumbered 01–08.

## Editing later
- **Text on a page:** edit the HTML file directly and upload it.
- **Header, menus, footer, face map, treatment-page heroes or booking sections:** edit `build.py`, then run `py build.py`. This needs Python with `pip install fonttools brotli`.
- **New Tailwind classes or CSS changes:** the CSS is precompiled. `node_modules` isn't kept, so install it first:
  ```
  npm i -D tailwindcss@3.4.17 @tailwindcss/forms@0.5.9
  npx tailwindcss -c tailwind.config.js -i input.css -o ../assets/css/site.css --minify
  ```
  Then raise `VERSION` in `build.py` and run `py build.py` so browsers fetch the new files.

## Reverting
The backups are in `Documents\Clinique K Website\`, next to this folder:
- Original site: `Clinique K Modifications 2 - ORIGINAL BACKUP`
- v2 redesign: `Clinique K Modifications 2 - V2 BACKUP`
- v4, before the compact and minimal pass: `Clinique K Modifications 2 - V3 BACKUP`
- Files removed in v8: `Clinique K Modifications 2 - UNUSED FILES`

## v19: professional heading font
- **Headings** now use **Cormorant Garamond** (weights 500–600, loaded from Google Fonts in `head_block()` in `build.py`), replacing Bricolage Grotesque. **Body text stays Figtree.** The font stacks are in `tailwind.config.js` and the base heading rule in `input.css`.
- Cormorant has a small x-height, so the `.display-*` sizes are about 12% larger than before and the tight negative letter-spacing was relaxed (serifs crowd when tightened). `.display-md`, `h3` and `h4` use the 600 weight to stay sturdy at smaller sizes.
- Keep Cormorant for headings of about 28px or more; don't use it for body copy, buttons or labels.
- Small subheadings (any heading with `text-xs`, `text-sm` or `text-base`, such as "Our Clinical Principles") are set in Figtree automatically by a rule in `input.css`.
- Headings use `text-wrap: balance` (in `input.css`) so multi-line headings split evenly instead of leaving one word on the last line. Older browsers simply ignore it.
- Backup of the site before this change: `Clinique K Modifications 2 - V18 BACKUP (before fonts)`.
- **Admin pages** (`admin.php`, `admin_login.php`) also use Figtree for text and Cormorant Garamond for the page titles ("Appointments", "Welcome back"), replacing Inter. They load the fonts themselves and use Tailwind from its CDN, so they need no rebuild; upload the two PHP files.

## v22 / v25: 3D face map (plaster busts)
The homepage face map ("By concern") uses two 3D plaster busts instead of line drawings. A painted version (skin, eyes, brows, hair) was tried in v23 and dropped; its files are in `Clinique K Modifications 2 - UNUSED FILES/3D face map (v22-v23, removed)`.
- **What visitors see:** a plaster bust that sways gently. Drag sideways to turn it; vertical swipes still scroll the page. Picking an area (tab or numbered point) turns the head to show it, and points on the far side hide. Her / Him cross-fades between the busts.
- **Files to upload:** `assets/js/facemap3d.js` (viewer, about 150 KB gzipped), `assets/models/her.glb` and `him.glb` (about 320 KB each) and `assets/img/facemap/her.webp` and `him.webp` (still renders).
- **Loading:** `site.js` ("face map") loads the viewer only when the section is about 600px from view, and only if WebGL works and Data Saver is off. Until then, or if it can't run, the still render shows, with the points placed from `POSTER_SPOTS` in `build.py`. Model URLs carry `?v=VERSION`.
- **Viewer source:** `_build/facemap3d.src.js`. It holds the point positions on each head (`ANCHORS`), the turn for each area (`POSES`), the lighting and the bottom fade. Rebuild it with:
  ```
  npm i
  npx esbuild facemap3d.src.js --bundle --format=iife --global-name=CKFacemap3D --minify --target=es2019 --outfile=../assets/js/facemap3d.js
  ```
- **Models:** from Sketchfab, both **CC BY 4.0**. The credit line under the face map (`BUST_CREDIT` in `build.py`) is required; keep it. Licence files are in `_build/facemap3d/`. The original downloads are in the UNUSED FILES folder above.
- **Rebuilding the models** (scripts in `_build/facemap3d/`, Blender 5.3):
  1. `blender -b -P prep.py -- <scene.gltf> <out.glb> <turn-degrees> 70000 <chin-z> [objects-to-drop]`. Female: `-90 70000 -0.23 Object_49,Object_51` (the last two are eyelash shells). Male: `0 70000 -0.02`.
  2. `gltfpack -i out.glb -o assets/models/<her|him>.glb -cc -vp 14`
  3. If a model changes shape, rerun `anchors.py` and paste the output into `ANCHORS`.
  4. Serve `_build/facemap3d/` (with `facemap3d.js` and `assets/models/` copied in) on port 8082, run `poster_render.py`, save the PNGs as WebP in `assets/img/facemap/` and paste the printed positions into `POSTER_SPOTS`.
