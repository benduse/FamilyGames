# Family Games

A minimal score keeper for family game night.

## What it does

- Start a game: name it, add 2+ players, choose whether highest or lowest score wins
- Enter scores round by round; totals and the current leader update as you type
- Finish (or reopen) a game, delete it
- Every game is listed on the home screen with its date and winner

Everything is saved in your browser (localStorage). No accounts, no server, no database.

## Run it

Needs Node.js 20+.

```bash
npm install
npm run dev      # http://localhost:5173
```

## Deploy

`npm run build` produces a static site in `dist/`. Drop it on Netlify, Vercel, GitHub Pages or any static host
(Netlify: build command `npm run build`, publish directory `dist`).

## Stack

React 18 + Vite. One component file (`src/App.jsx`) and one stylesheet (`src/styles.css`).
