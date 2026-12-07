---
name: Colinko
description: Cream surfaces, ink black structure, and burnt orange actions.
colors:
  cream: "#F7EFDF"
  light-cream: "#FFF8EC"
  ink-black: "#201A17"
  muted-ink: "#6D5849"
  ink-border: "#92806E"
  burnt-orange: "#9F411E"
  deep-burnt-orange: "#803315"
  light-burnt-orange: "#D66E3A"
typography:
  headline:
    fontFamily: "Avenir Next, Avenir, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 650
    lineHeight: 1.08
    letterSpacing: "-0.04em"
  body:
    fontFamily: "Avenir Next, Avenir, system-ui, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.5
rounded:
  control: "6px"
components:
  button-primary:
    backgroundColor: "{colors.burnt-orange}"
    textColor: "{colors.light-cream}"
    rounded: "{rounded.control}"
  button-primary-hover:
    backgroundColor: "{colors.deep-burnt-orange}"
  form-input:
    backgroundColor: "{colors.light-cream}"
    textColor: "{colors.ink-black}"
    rounded: "{rounded.control}"
---

# Colinko design system

## Overview

Give each screen one clear task. Use a warm cream canvas, ink black type and structure, and burnt orange for the primary action and focus. The registration screen establishes the system with an ink black brand panel and a plain cream form.

## Colors

| Token | Hex | Use |
| --- | --- | --- |
| Cream | `#F7EFDF` | Main canvas and text on ink black |
| Ink black | `#201A17` | Primary text and brand surfaces |
| Burnt orange | `#9F411E` | Primary actions, text controls, focus rings, and invalid field borders on cream |
| Light cream | `#FFF8EC` | Form fields and text on burnt orange buttons |
| Muted ink | `#6D5849` | Hints, supporting copy, and pending buttons |
| Ink border | `#92806E` | Form field outlines |
| Deep burnt orange | `#803315` | Hover states and error text |
| Light burnt orange | `#D66E3A` | Brand marks on ink black |

The CSS custom properties in `Client/src/index.css` carry this palette. Use ink black or muted ink for reading on cream and light cream for button labels on burnt orange.

## Typography

Use Avenir Next, Avenir, or the system sans fallback. Keep headings short and left aligned. On registration, the heading is `3rem` on desktop and `2.25rem` on mobile. Use sentence case for field labels, buttons and feedback.

## Layout

Use a single form column, up to `27rem` wide, with `1.5rem` between fields. On desktop, center it in the cream panel. Under `47.5rem`, use a compact ink black masthead above the form.

## Shapes

Use a `6px` corner radius for form controls and a one-pixel border for inputs. Keep surfaces flat. The Colinko mark uses three concentric strokes in cream and burnt orange with an open edge.

## Components

Keep a visible label above every input. Place hints and validation errors directly below the relevant field. Give controls a visible burnt orange focus ring and use text to explain loading and errors. Use a single burnt orange primary action for the form.
