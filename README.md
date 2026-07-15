# ⛽ Malaysia Fuel Price Dashboard

A small, zero-build static web app that tracks the **weekly** retail fuel prices in
Malaysia — **RON95, RON97 and diesel**, in both **subsidised** and **unsubsidised**
forms — and shows the change versus the previous week with up/down arrows. It also
includes a **fuel cost calculator**: pick a fuel type, choose whether a subsidy
applies, enter litres, and see the total to pay.

Live prices come from the official open-data API at **[data.gov.my](https://data.gov.my/data-catalogue/fuelprice)**
(free, no API key). If the fetch ever fails, the page falls back to a bundled snapshot
so it always renders.

## Features

- Price cards for each fuel/subsidy variant with weekly change: ▲ red (up), ▼ green (down), ▬ flat.
- 12-week trend line chart (Chart.js via CDN).
- Cost calculator with subsidy schemes (BUDI95, SKPS, SKDS, East Malaysia diesel).
- Fully static — no server, no build step, no paid services.

## Files

| File | Purpose |
|------|---------|
| `index.html` | Page markup |
| `style.css`  | Styling (dark theme) |
| `app.js`     | Data fetch, cards, chart, calculator |
| `vercel.json`| Vercel static config |

## Run locally

Any static server works. For example:

```bash
# Python 3
python -m http.server 8000
# then open http://localhost:8000
```

Or just open `index.html` in a browser (the live fetch needs an internet connection;
otherwise the bundled snapshot is used).

## Deploy: GitHub + Vercel (free)

### 1. Push to GitHub

```bash
cd malaysia-fuel-dashboard
git init
git add .
git commit -m "Malaysia fuel price dashboard"
git branch -M main
# Create an empty repo on github.com first, then:
git remote add origin https://github.com/<your-username>/malaysia-fuel-dashboard.git
git push -u origin main
```

### 2. Deploy on Vercel

1. Go to <https://vercel.com> and sign in with GitHub (Hobby plan is free).
2. Click **Add New… → Project**, then **Import** your `malaysia-fuel-dashboard` repo.
3. Framework preset: **Other**. Leave Build Command empty and Output Directory empty
   (this is a static site — Vercel serves the files as-is).
4. Click **Deploy**. You'll get a public URL like `https://malaysia-fuel-dashboard.vercel.app`.

Every future `git push` to `main` redeploys automatically.

## Data notes

- Prices update weekly (usually Wednesdays) via Malaysia's Automatic Pricing Mechanism (APM).
- **RON97** has no subsidy — it always floats at market price.
- Subsidised rates apply only to eligible individuals/vehicles under each scheme
  (BUDI95, SKPS, SKDS, and East Malaysia diesel). Figures are for reference only.

## License

MIT — data © Government of Malaysia (data.gov.my), used under its open terms.
