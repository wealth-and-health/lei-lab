# Codex task: generate the granule cross-section images

Paste everything below the line into Codex. It generates 5 images with the image model and saves them into this
project. Once the files exist, the website switches from the flat SVG granule to the 3D cut-away automatically
(`js/granule.js`). It adds the motion itself: zooming into each layer as you scroll, a magnifier lens that
cross-fades between close-ups, and light / O₂ / CO₂ / resource particles. **So the images must be still, clean
and free of any text, arrows or labels.**

---

You are working in a static website project. Use the image generation model (gpt-image, "image2") to create
**five PNG images** and save them exactly at these paths (create the folder if needed):

| File | Size | Background |
|---|---|---|
| `img/granule/cutaway.png` | 2048 × 2048 | **transparent** |
| `img/granule/closeup-1-algae.png` | 1024 × 1024 | full-bleed (no transparency) |
| `img/granule/closeup-2-aerobic.png` | 1024 × 1024 | full-bleed |
| `img/granule/closeup-3-core.png` | 1024 × 1024 | full-bleed |
| `img/granule/closeup-4-recovery.png` | 1024 × 1024 | full-bleed |

Use quality "high". After saving, open each file and check the size and the background. If an image contains
any text, letters, numbers, arrows, labels, watermarks or a frame, regenerate it.

## Shared art direction (apply to all five)
Photorealistic scientific 3D render, the look of a *Nature* / *Science* cover illustration combined with a luxury
Nobel-prize aesthetic: deep black surroundings (#08080a), dramatic warm-gold rim light from the upper left,
soft cool fill from the lower right, shallow depth of field, subtle volumetric haze, rich micro-detail and
subsurface scattering in biological material. Colour palette: living emerald and chartreuse greens for algae,
amber/honey/ochre for bacteria and extracellular polymeric substances (EPS), deep umber/brown for the core,
gold highlights. Scientifically plausible, elegant, calm. **No text, no labels, no arrows, no scale bars,
no people, no logos, no frame.**

## Image 1: `cutaway.png` (the master image; the composition must be exact)
> A single algal-bacterial aerobic granule (a millimetre-scale spherical microbial aggregate used in wastewater
> treatment), shown as a photorealistic 3D cut-away. The granule is **perfectly centred**, its diameter fills
> **80 % of the frame width**, viewed slightly from above (about 20° elevation). **One quarter wedge is cut away
> on the front-right (lower-right) quadrant**, revealing a clean cross-section with **four concentric layers** that
> are clearly distinguishable:
> 1. **Outer shell (outermost ~22 % of the radius):** a living green crust of microalgae (spherical Chlorella-like
>    cells, glossy green) and filamentous cyanobacteria (Oscillatoria-like strands weaving through it); the outer
>    surface is bumpy and organic, with tiny oxygen bubbles clinging to it.
> 2. **Aerobic bacterial layer (~22–50 % from the edge):** dense amber/honey-coloured mass of rod-shaped and coccoid
>    bacteria in clusters embedded in translucent EPS gel.
> 3. **Anoxic layer (~50–75 % from the edge):** darker ochre-brown zone, with denitrifying-bacteria colonies and
>    small glossy storage granules, slightly more compact.
> 4. **Core (innermost ~25 %):** deep umber, compact EPS matrix with a few mineral (calcium-phosphate) crystals
>    glinting.
> The cut faces show the layered texture with crisp boundaries and a subtle gradient between layers. Transparent
> background, the granule floats with no ground and no shadow plane. Warm gold rim light from the upper-left
> outlines the sphere. Ultra-detailed, 8K-quality macro render.

## Image 2: `closeup-1-algae.png`
> Extreme macro close-up inside the outer green shell of an algal-bacterial granule: glossy spherical microalgae
> cells and filamentous cyanobacteria strands, chloroplasts glowing faintly, shafts of warm light entering from
> the top-left, tiny bright oxygen bubbles forming and rising. Fill the whole frame, square composition, black
> vignette at the corners, shallow depth of field.

## Image 3: `closeup-2-aerobic.png`
> Extreme macro close-up of the aerobic bacterial layer inside a granule: dense clusters of rod-shaped and coccoid
> bacteria in amber/honey colours embedded in a translucent EPS gel, faint golden glints where oxygen arrives from
> the upper side, soft depth of field. Fill the frame, square composition, black vignette.

## Image 4: `closeup-3-core.png`
> Extreme macro close-up of the anoxic layer and core of a granule: darker ochre-to-umber dense matrix, denitrifying
> bacteria colonies, small glossy polyphosphate/glycogen storage granules and a few sharp calcium-phosphate
> crystals catching gold light, tiny nitrogen-gas bubbles escaping. Fill the frame, square composition, black
> vignette, moody low-key lighting.

## Image 5: `closeup-4-recovery.png`
> A luxurious still life on deep black representing resources recovered from wastewater sludge: a small heap of
> matte black hydrochar pellets, a few translucent white struvite / phosphate crystals, a drop of clear water and
> a fresh green seedling sprouting from dark soil, with a faint wisp of biogas glowing gold above. Gold rim light,
> shallow depth of field, square composition, black vignette, no text.

## After generating
1. Confirm all five files exist at the exact paths and print their pixel sizes.
2. Confirm `cutaway.png` has a transparent background (alpha channel present).
3. Do not modify any other files in the project.
