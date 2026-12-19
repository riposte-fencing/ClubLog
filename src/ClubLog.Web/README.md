# ClubLog web

A fencing tournament manager that runs entirely in the browser: entries, pools, seeding, direct
elimination bracket and final results. There is no server. Everything is saved in the browser's
`localStorage`.

Built with React, TypeScript, MUI and Vite.

## Running it

You need Node 22.22 or newer on the 22 line, or 24 or 26.

```sh
npm install
npm run dev      # local server with hot reload
npm test         # tests for the tournament rules
npm run build    # typecheck, then write static files to dist/
```

`dist/` works from any static host or sub-path (such as GitHub Pages), because asset paths are
relative and routes live in the URL hash.

## Where it sits in the repo

| Folder in `src/` | What it is |
| --- | --- |
| `ClubLog.Web` | This app. `deploy.yml` publishes it to GitHub Pages on every push to `main` |
| `ClubLog.Blazor.SimpleUI` | The Blazor version of the same tool. No longer deployed |
| `ClubLog.Blazor.Common` | Blazor components and dialogs used by `SimpleUI` |
| `ClubLog.Core` | C# models and rules used by the Blazor version |
| `ClubLog.Blazor.FullUI`, `ClubLog.Api`, `SQL` | Beginnings of a server-backed version |

This app shares no code with the .NET projects. The rules in `src/domain` were rewritten from
`ClubLog.Core`, so a rule change made in one is not picked up by the other.

## Layout

```
src/
  main.tsx          Entry point: theme, router, root render
  App.tsx           Routes
  store.ts          Loading, saving and changing data
  theme.ts          Colours, type and MUI defaults
  domain/           Tournament rules. No React, no browser storage
    types.ts          Tournament, Fencer, Pool, PoolBout, Bracket
    fencers.ts        Cleaning up entries, duplicates, CSV import
    pools.ts          Pool sizes, draw, bout order, scoring, ranking
    bracket.ts        Building the tree, results, final standings
    boutOrder.json    Fencing order for pools of 4 to 9
    domain.test.ts    Tests for all of the above
  pages/            One file per route
  components/       Everything the pages are built from
```

Dependencies point one way: `pages` use `components`, both use `store` and `domain`, and `domain`
uses nothing else in the app.

### Pages

| Route | File | Opens when |
| --- | --- | --- |
| `#/` | `HomePage` | Always |
| `#/t/:id/entries` | `EntriesPage` | Always |
| `#/t/:id/pools` | `PoolsPage` | Pools are drawn |
| `#/t/:id/seeding` | `SeedingPage` | Every pool bout has a winner |
| `#/t/:id/bracket` | `BracketPage` | The bracket is started |
| `#/t/:id/results` | `ResultsPage` | The final is fenced |

`components/TournamentLayout.tsx` wraps all the `t/:id` routes. It decides which steps are open
(`isOpen`), redirects away from closed ones, and gives pages the current tournament through
`useTournament()`.

### Main components

| File | What it does |
| --- | --- |
| `FencerForm` | The entry row, and the dialog for adding or editing one fencer |
| `DrawPoolsDialog` | Choosing pool sizes |
| `PoolSheet` | The score grid for one pool |
| `BoutOrder` | The same bouts as a list in fencing order, also editable |
| `EditPoolsDialog` | Moving fencers between pools, on a draft until saved |
| `Tableau` | Drawing the bracket |
| `ResultDialog` | Entering one bracket result |
| `ScoreInput` | The score box shared by all of them |

## How data moves

1. `useStore()` gives components the current data and re-renders them when it changes.
2. A page calls `update(t => ...)` from `useTournament()`, usually with a function from `domain/`.
3. `store.ts` replaces the tournament, writes everything to `localStorage` under `clublog.v1`, and
   notifies components. Other open tabs pick the change up through the `storage` event.

Data is never changed in place. Domain functions return new objects.

## Only facts are stored

Anything that can be worked out is worked out on render, so it can't go stale:

- **Pools** store rosters, withdrawals and scores. Winners, statistics and places come from
  `poolStats` and `rankPools`.
- **The bracket** stores the seed order and the results. `deriveRounds` builds the tree from them. A
  result names both fencers and only counts while those two still meet, so correcting an early bout
  drops the later results that depended on it.

## Where to make common changes

| To change | Look at |
| --- | --- |
| Pool sizes on offer, or which is recommended | `poolLayouts` in `domain/pools.ts` |
| How fencers are dealt into pools | `snakeDraw` in `domain/pools.ts` |
| Ranking after pools | `compareStats` and `rankPools` in `domain/pools.ts` |
| Final places | `finalStandings` in `domain/bracket.ts` |
| Accepted CSV headers | `CSV_COLUMNS` in `domain/fencers.ts` |
| Colours and fonts | `theme.ts` |
| The shape of saved data | `domain/types.ts`, and `load` in `store.ts` so existing data still opens |
