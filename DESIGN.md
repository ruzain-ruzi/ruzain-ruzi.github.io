# Design

## Idea

Ruzain writes software for screens and terminals, so the page has one screen of its own: a grid of dots that can show anything. The portrait is a real photograph. It breaks into dots only on its way to becoming something else. Everything else is type on a plain ground.

## Colour

| Token | Value | Use |
|---|---|---|
| `--ground` | `#eef1f2` | Page |
| `--ink` | `#0b0f14` | Text, rules, dots, primary button |
| `--ink-2` | `#46505a` | Secondary text |
| `--line` | `#c5cdd2` | Light rules |
| `--signal` | `#ff5022` | The live part of an object, the chosen skill, the switch |

The ground changes twice, and both mean something: ink while the demo is offline, signal at the contact section.

## Type

Mona Sans, one variable file. Headings are wide (125%) at medium weight; text is slightly narrow (88%). Code uses the system monospace.

## Layout

- First screen: the face in the middle, the name on both sides, role and actions below it, six skill groups on the bottom rule. All of it must fit at 1280x680 and 390x844.
- Below: words left, dots right. On phones, dots above words.
- All projects live in one section, one open at a time.
- Rules separate; there are no cards.

## The field

- Each object is a real 3D scene rendered at one pixel per dot. Red is darkness, green is signal colour, blue is depth.
- An empty `.stage` element with `data-shape` says where the field goes and what it shows.
- The dots sit on a flat, pixel-aligned grid. Never bend the grid or the face over a relief: it distorts both.
- Every object explains the words beside it. Use the signal colour for one part only.

## Motion

- The field is the only thing that performs. Text does no more than settle as it arrives, and the name widens once on load.
- "Stop motion" is always visible, and reduced motion is respected from the first paint.
