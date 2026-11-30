# What Did I Actually Do Today?

A calm, practical daily activity journal for capturing the small blocks that make up a day. Daybook turns quick logs into a visual timeline and an at-a-glance breakdown, so it is easier to notice where your time went without turning the day into a productivity contest.

**Powered by Codyza.**

## Features

- Log an activity with a title, category, start and finish time, and optional note.
- Review the day in a scrollable, hour-by-hour timeline.
- See tracked time, category totals, and a proportional category chart.
- Open an activity to inspect its details or remove it.
- Start with familiar categories: work, coding, studying, rest, entertainment, and breaks.
- Responsive layout for desktop and mobile.

The interface currently uses a small sample day to make the dashboard feel alive. New logs and removals update the page in memory; persistence and account sync are not included yet.

## Run locally

Requirements: Node.js 20.19+ or 22.12+ and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To create a production build:

```sh
npm run build
npm run preview
```

All project tooling is installed locally in this repository. Nothing needs to be installed globally.

## Stack

- React and TypeScript
- Vite
- Lucide icons
- Hand-built SVG/CSS style data visualizations

## Project structure

```text
src/
  App.tsx       Dashboard, timeline, charts, and activity interactions
  main.tsx      React entry point
  styles.css    Responsive visual system
```

## License

MIT
