---
name: ipsubhi.com
description: A portfolio on a dark base. The person owns cyan, each project owns its own colour, and real screenshots do the talking.
colors:
  cyan: "#5ee7ff"      # the person: glasses and accents on the figure, main buttons on dark, booking
  ink: "#05070d"       # opening, more apps, experience, repairs, header, footer
  white: "#ffffff"
  tint: "#f1f5fb"
  muted: "#4a5571"
  projects: { ekrita: "#2fbf71", vitricsui: "#ffae4a", my-journal: "#cfc0ff", bulk-messenger: "#2459d6", pagewright: "#14433b" }
typography:
  display: Bricolage Grotesque, weight 750, narrow width (84-94%), tracking -0.022em or looser
  text: Hanken Grotesk, 17px / 1.6
  name: 54-138px
  section-heading: 42-80px
  project-name: 37-66px
rounded: { button: 12px, screenshot: 14px, phone-screenshot: 28px, app-icon: 23% }
spacing: { content-width: 1320px, section: 80-152px }
---

# Design rules for ipsubhi.com

The values above live as CSS variables at the top of `style.css`. Change them there and here together.

## Order
Name, work, about, experience, services, repairs, booking, contact. A visitor meets the person, then sees proof, then can hire them.

## Colour
- A project's colour comes from its own icon or theme and fills the whole panel. Set it once, on `#work-<app>`.
- An icon the same colour as its panel gets a white edge.
- Quiet sections (white, tint, ink) separate the loud ones. No gradients behind text.

## The figure
A person made of points of light: turban, beard, glasses, hoodie. A generic character, not a likeness. Left of the line is dim, right of it is bright.
`figure.bin` holds the points, `figure.js` draws them (WebGL), and `figure.webp` is the picture shown without WebGL. Only the glasses and drawstrings are cyan.
The first name is outlined and the rest solid; use that contrast nowhere else.

## Adding a project
Copy an `<article class="project">`, give it an id and a colour, and add real screenshots with sample data only. Without a good screenshot, use a row under "More apps" instead.

## Type
- Plain headings in sentence case. No small labels above headings.
- Lists are ruled rows, not grids of cards.

## Motion (GSAP)
- Main moment: each project panel slides over the last one, which sinks back, while its screens drift into place.
- The figure gathers from scattered points, turns towards the pointer (sways on touch screens), and scatters as you scroll on.
- Second moment: the phone comes apart as you scroll and each repair points at its part.
- Supporting: the name rises once, and the About text lights up word by word. Nothing else fades in.
- Panels stack only when a whole one fits on screen. On phones they simply scroll.
- With reduced motion on, or without JavaScript, everything is visible and still.

## Access
Text contrast 4.5:1 or better on every colour, visible keyboard focus, and touch targets at least 38px high.
