# Luna Cycle — web prototype

A local-first period and cycle tracker prototype. It is inspired by apps like Flo, but uses its own name, design and content.

## Features

- **Onboarding**: last period date, period length, cycle length and goal (track or conceive). You can also start with sample data.
- **Today**: cycle ring, a countdown to the next period with a prediction window, phase card and tip, fertile window and ovulation estimates.
- **Calendar**: logged periods, predicted periods, fertile window and ovulation. Tap a past day to edit it.
- **Log**: flow, symptoms, mood, sleep, water and notes. Changes save automatically.
- **Insights**: average cycle and period length, regularity, cycle length history, and symptoms by phase.
- **Learn**: 9 short articles, filtered and ordered by your current phase.
- **Privacy**: cycle settings, a 4-digit PIN lock, JSON export and import, sample data, and delete all.

## Prediction model (`src/lib/predict.ts`)

- Periods come from logged flow days (light, medium or heavy). A one-day gap is bridged. Spotting is ignored.
- Cycle length is a recency-weighted mean (decay 0.8) of the last 6 valid cycles. Until 3 cycles are logged, the stated cycle length counts as one prior cycle.
- Cycles shorter than 18 or longer than 50 days count as outliers and are excluded.
- Ovulation is placed 14 days before the next predicted period. The fertile window runs from 5 days before ovulation to 1 day after.
- The prediction window is ±(standard deviation of cycle length), clamped to 1–7 days. It is ±3 days while history is short.
- Regularity: SD ≤ 2 is regular, ≤ 4 is fairly regular, and anything higher is irregular.

## Stack

Vite, React 18, TypeScript (strict), IndexedDB via `idb`, and Vitest. The UI uses plain CSS with light and dark themes.

## Commands

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run build:single
```

`build:single` writes a self-contained `dist-single/index.html`, with JS and CSS inlined.

## Prototype limits

- Data is stored unencrypted in the browser. The PIN only hides the screen.
- No backend, accounts, sync, notifications or wearables.
- Predictions are calendar estimates. They are not medical advice and not contraception.
- Articles are original general information. A clinician has not reviewed them.
