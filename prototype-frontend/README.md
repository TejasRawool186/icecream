# ICECREAM — Get the scoop on your new project

Interactive illustrated winter-wonderland landing page for **ICECREAM**, an AI-powered knowledge extraction and interactive onboarding platform.

## Highlights

- **2.5D Layered Winter Mountain Hero ("The Mountain Reveal")**: Five aligned alpha-separated layers (`01-sky-aurora`, `02-distant-mountains`, `03-main-mountains`, `04-village-trees`, `05-foreground-snow`) driven by `requestAnimationFrame` scroll parallax and fine-pointer tilt, with the central snowy summit physically occluding the receding HTML headline.
- **Continuous Canvas Snowfall**: Single lightweight multi-depth HTML5 canvas snow engine with visibility-tab pausing, mobile particle reduction, and `prefers-reduced-motion` static fallback.
- **Complete Storyboard (Scenes A–J)**:
  - **Scene A**: Layered winter mountain entrance with dual CTAs and three-zone navigation.
  - **Scene B**: Onboarding learning curve with interactive Typical Ramp-Up vs. ICECREAM elevation profile.
  - **Scene C**: Working Knowledge Ingestion workbench (PDF/DOCX, Website URL, GitHub repository) with simulated staged indexing.
  - **Scene D**: Interactive Knowledge Extraction conduit tracing raw excerpts to outlines, terminology, and citations.
  - **Scene E**: Interactive Learning Studio supporting all 8 quiz activity types (Multiple Choice, True/False, Fill in the Blanks, Single Word, Short Answer, Yes/No, Odd One Out, Guess the Answer).
  - **Scene F**: Interactive SVG Organization & Team Discovery map.
  - **Scene G**: Clickable SVG System Architecture Explorer with layer filters and live dependency highlighting.
  - **Scene H**: Sample Repository Codebase Explorer with expandable folder tree, entry points, code preview, and clickable dependency jumps.
  - **Scene I**: 7-stage Personalized Onboarding trail linked to completed page interactions.
  - **Scene J**: Quiet snowy-field footer with lazy-loaded illustration and accessible workspace preview modal.

## Asset Inventory

Two master illustrated winter compositions were generated and separated using `scripts/extract-winter-layers.mjs` (Sharp):

```text
public/winter/
├── hero/
│   ├── master.png
│   ├── background-clean.png
│   ├── 01-sky-aurora.png
│   ├── 02-distant-mountains.png
│   ├── 03-main-mountains.png
│   ├── 04-village-trees.png
│   ├── 05-foreground-snow.png
│   └── optimized/
│       ├── master.webp
│       ├── 01-sky-aurora.webp
│       ├── 02-distant-mountains.webp
│       ├── 03-main-mountains.webp
│       ├── 04-village-trees.webp
│       └── 05-foreground-snow.webp
└── footer/
    ├── snowy-fields.png
    └── snowy-fields.webp
```

## Development & Build

```bash
npm install
npm run dev
npm run build
npm run lint
```

To regenerate the separated alpha layers and WebP assets from the master illustrations:

```bash
node scripts/extract-winter-layers.mjs
```
