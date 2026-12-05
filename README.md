# Routines

Transparency Interactive **Routines** — a unified local-first PWA for:

**Location → Routine → Journal**

## What it does

- Choose a location (Milwaukee, Atlanta, New Jersey, Arizona, Southeast Asia, Brazil, plus your own)
- Write routine activities directly into each position — no separate inventory screen
- Run routines with 3 positions:
  - Position 1: static
  - Position 2: rotating array (independent index)
  - Position 3: rotating array (independent index)
- Confirm **Next** / **Back** / **I'm going to sleep**
- Sleep/manual cycle end and routine-loop completion use the same cycle transition
- Journal the current operating cycle (intentions, completion, notes)
- Review history (cycle records with routine snapshots)
- Randomizer One + Lifestyle Randomizer (legacy categories preserved)
- Local persistence (`localStorage`) + JSON export/import backup
- Installable PWA shell

## Dev

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Deploy (GitHub Pages)

This repo includes a GitHub Actions workflow that deploys `dist/` to GitHub Pages on pushes to `main`.

1. Push to GitHub
2. In repo settings, set **Pages → Source** to **GitHub Actions**
3. Push to `main` (or re-run the workflow)
