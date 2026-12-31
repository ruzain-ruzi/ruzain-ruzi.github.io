# ruzain.online

Ruzain Abdurahman's portfolio. The page looks like a flat poster, but every word is cut into pieces of glass that hang in 3D space and only line up from one angle. Turn the first screen and the same sculpture reads as each of the skills.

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
| `npm run test:browser` | Browser tests, including the sculpture (needs a GPU) |
| `npm run prints` | Reprints the social card from the first screen |

The generated files are committed, so GitHub Pages needs no build step.

## Where things are

| Path | Contents |
|---|---|
| `src/content.mjs` | Facts and most of the copy |
| `scripts/templates/parts.mjs` | Page templates |
| `src/site/main.ts` | Controls, dragging, swiping, tilting, navigation |
| `src/site/stations.ts` | What each sculpture says, and how it is turned |
| `src/site/queue.ts` | The offline payment demo |
| `src/space/space.ts` | The renderer: cutting, depth, glass (plain WebGL2) |
| `src/space/posters.ts` | The type and the drawings |
| `src/space/turn.ts` | Rotations |

See [DESIGN.md](DESIGN.md) for the visual rules, [PRODUCT.md](PRODUCT.md) for audience and limits, and [docs/AUDIT.md](docs/AUDIT.md) for how the resumes were reconciled.

`src/os`, `src/device`, `src/features`, `src/data`, `src/styles`, `scripts/components`, `tests/os.spec.mjs` and the other files in `docs/` belong to the earlier launcher design. Nothing in the current build uses them.

## Without motion or 3D

With reduced motion, or after "Stop motion", every poster sits exactly in line and changes at once. Without WebGL or JavaScript the posters are ordinary type, and the photo and all the text remain.

## Keeping it truthful

- Facts come from the resumes in `resumes/`. Keep those PDFs and the old root PDF, because existing links point to them.
- Technovia ran from January 2023 to October 2026. Update availability when that changes.
- The headline numbers describe the whole role, so don't attach them to one project.
- "Open to any stack" is a preference. Don't list a technology the resumes don't.

## Deploy

Commit the source and the generated files together, then push to the branch GitHub Pages publishes. Keep `CNAME` as `ruzain.online`.
