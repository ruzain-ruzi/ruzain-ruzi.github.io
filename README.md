# ruzain.online

Ruzain Abdurahman's portfolio: a minimal page with one moving part, a field of dots. The portrait on the first screen breaks into dots and reshapes into 3D objects as you scroll or point at a skill.

## Run it

Needs Node 22.19 or newer (24 recommended) and Google Chrome for the browser tests.

```sh
npm ci
npm run check
npm run preview
```

Open `http://127.0.0.1:8073`. Set `PORT` to use another port.

| Command | What it does |
|---|---|
| `npm run build` | Generates every page and bundle |
| `npm run check` | Type check, lint, build and unit tests |
| `npm run test:browser` | Browser tests, including the dot field (needs a GPU) |
| `npm run prints` | Reprints the social card from the first screen |

The generated files are committed, so GitHub Pages needs no build step.

## Where things are

| Path | Contents |
|---|---|
| `src/content.mjs` | Facts and most of the copy |
| `scripts/templates/parts.mjs` | Page templates |
| `src/site/` | Scroll, controls, the offline queue, styles |
| `src/field/field.ts` | The dot field |
| `src/field/forms.ts` | The 3D objects it shows |
| `scripts/face.py` | Turns the portrait into `assets/face.png`, the data the field reads |

See [DESIGN.md](DESIGN.md) for the visual rules, [PRODUCT.md](PRODUCT.md) for audience and limits, and [docs/AUDIT.md](docs/AUDIT.md) for how the resumes were reconciled.

`src/os`, `src/device`, `src/features`, `src/data`, `src/styles`, `scripts/components`, `tests/os.spec.mjs` and the other files in `docs/` belong to the earlier launcher design. Nothing in the current build uses them.

## Without motion or 3D

With reduced motion, or after "Stop motion", the dots hold still and change without animating. Without WebGL or JavaScript the photo and all the text remain.

## Keeping it truthful

- Facts come from the resumes in `resumes/`. Keep those PDFs and the old root PDF, because existing links point to them.
- Technovia ran from January 2023 to October 2026. Update availability when that changes.
- The headline numbers describe the whole role, so don't attach them to one project.
- "Open to any stack" is a preference. Don't list a technology the resumes don't.

## Deploy

Commit the source and the generated files together, then push to the branch GitHub Pages publishes. Keep `CNAME` as `ruzain.online`.
