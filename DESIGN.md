---
name: ipsubhi.com
description: Near-black surfaces, thin borders, two-tone headings, real app screenshots, one cyan accent.
colors:
  canvas: "#08090a"
  panel: "#0e0f11"
  raise: "#17181b"
  hover: "#1e2024"
  hairline: "#212327"
  hairline-strong: "#33363c"
  field-border: "#63676f"
  ink: "#f7f8f8"
  ink-soft: "#d0d3d8"
  ink-muted: "#8f949d"
  accent: "#5ee7ff"
  button: "#e6e7e9"
  on-button: "#08090a"
typography:
  family: Inter (variable, optical sizing on)
  display: { size: 42-76px, weight: 590, lineHeight: 1.02, letterSpacing: -0.035em }
  statement: { size: 28-46px, weight: 510, lineHeight: 1.22, letterSpacing: -0.025em }
  heading: { size: 24-34px, weight: 590, lineHeight: 1.2, letterSpacing: -0.02em }
  lead: { size: 19px, weight: 400, lineHeight: 1.55 }
  body: { size: 16px, weight: 400, lineHeight: 1.6 }
  small: { size: 14px, weight: 400-510 }
rounded: { control: 8px, tile: 10px, panel: 14px, pill: 99px, app-icon: 23% }
spacing: { content-width: 1200px, gutter: 20px-5vw, section: 80-152px, panel-padding: 28px }
---

# Design rules for ipsubhi.com

The values above live as CSS variables at the top of `style.css`. Change them there and here together.
Starting point: the Linear entry in VoltAgent/awesome-design-md (MIT) and linear.app itself. The logo, accent, words and artwork are our own.

## Look
- Depth comes from stepped surfaces (canvas, panel, raise, hover) and 1px borders. Only the app window and the screenshots inside it cast a shadow.
- The accent means "active": focus, the selected repair, the logo dot. It is never a background for a section, and never used for body text.
- Main buttons are light pills on dark. One main button per section.
- App icons and screenshots supply the rest of the colour. No gradients behind text, and no stock art.

## Type
- Section headings are two-tone: the name in ink, then one plain sentence in muted grey. Never put a small label above a heading.
- Sentence case everywhere. Body text stays under 60 characters a line where it stands alone.

## Components
- **App window:** list on the left, app on the right, real screenshot. Apps without a screenshot show their icon.
- **Ruled panel:** cells in one box split by hairlines, not separate cards. The lines brighten near the pointer.
- **Rows:** experience reads like a changelog: years, role, what was done.
- **Form:** labels above fields, field borders at 3:1 contrast or better.

## Motion (GSAP)
- One main moment: the phone comes apart as you scroll, and each repair points at its part.
- Supporting: headline lines rise once, the app window lies flat as it scrolls in, the About text lights up word by word.
- Do not add a fade to every section. Hovered items stay still and something inside them moves.
- Animate only transform, opacity, colour and short blurs. Nothing loops off screen.
- With reduced motion on, or without JavaScript, everything is visible and the phone rests open.

## Access
- Text contrast 4.5:1 or better. Every control works by keyboard, with a 2px accent focus ring.
- Touch targets are at least 38px high, 44px on phones.
