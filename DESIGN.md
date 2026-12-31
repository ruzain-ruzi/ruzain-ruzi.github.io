# Design

## Idea

The page looks flat, but it isn't. Every poster on it is cut into pieces of coloured glass that hang at different depths. From one exact angle they line up and read as a name, a skill or a drawing. From any other angle they fall apart into space.

The first screen is one sculpture with six sides: the name and photograph, then Kotlin, Android, offline first, payments and CI/CD. The spectacle is the skills list, so nobody has to scroll past an effect to find out what Ruzain does.

**One rule keeps it honest: pieces never move. Only the point of view does.** The page says so out loud, so don't add piece animations.

## Colour

Text is always ink on a bright ground, or the reverse while the demo is offline.

| Token | Light | Offline |
|---|---|---|
| `--ink` | `#0c0a14` | `#f3f1fa` |
| `--ink-2` | ink at 85% | `#c9c6d8` |
| `--paper` | `#fff` | `#0c0a14` |

Each side of a sculpture has its own ground: sun, violet, leaf, sky, coral or rose, set in `src/site/stations.ts`. While it turns, the grounds mix by how directly each side faces the viewer. Keep every ground bright enough for ink text at 4.5:1.

Glass colour is calculated, not picked. It is thin-film interference, so it depends on the viewing angle. Films multiply on a bright ground and add on a dark one.

## Type

Mona Sans, one variable file. Posters are 800 weight at 125% width, in capitals, with every line set to the same width. Headings are wide at 640. Text is slightly narrow (88%). Code uses the system monospace.

## Layout

- One pattern does most of the work: a poster over a ruled row of columns, where choosing a column turns the poster. Skills, projects and results all use it.
- The first screen must show the name, role, every skill group and the resume button at 1280x680 and 390x844.
- All four projects share one section and one laptop screen. On phones each has its own drawing above it.
- Rules separate; there are no cards.

## The photograph

It is always shown in its own proportions, and the face stays in a single piece at no depth. Never cut, bend or stretch it. A test checks the proportions at eight sizes.

## Motion

- A turn is a quarter circle. The lens opens from flat to deep on the way and closes again on arrival.
- The skills, projects and results each tour their sides once, and stop for good as soon as someone takes over.
- Outside its stage the glass dims to 16%, so it never covers text.
- "Stop motion" is always visible. With motion off, everything sits exactly in line and changes at once.
