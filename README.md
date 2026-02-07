# Google Ads Performance Intelligence Dashboard (React + Vite)

Frontend dashboard + reproducible analysis pipeline for a **90-day Google Ads performance** take-home assignment.

---

## 1) What this project delivers (per assignment)

### ✅ Frontend Dashboard (React + Vite)

Visual answers to:

* **What is happening** (performance by campaign / search terms / time / device / network / optimisation score)
* **Why it might be happening** (segment behavior + metric interpretation)
* **What can be improved** (waste reduction + prioritised experiments)

**Views included**

* Campaign performance overview
* Keyword/Search term analysis (waste detector)
* Time-based performance (day/hour + heatmap)
* Device & network performance
* Optimisation score (trend/ranking + recommendations)

### ✅ Analysis + Research Docs

* `docs/research.pdf` — Google Ads basics + metric interpretation + optimization strategies
  (CTR definition: clicks ÷ impressions ([Google for Developers][1]), optimisation score 0–100% ([Google Business][2]))
* `docs/insights_summary.pdf` — data-driven insights + “Do more / Stop / Experiments” + signal strength
* `docs/assumptions_limitations.pdf` — explicit assumptions + QA checklist + limitations

---

## 2) Repository structure

```
google-ads-dashboard/
  README.md

  dashboard/                 # React + Vite frontend
    src/
      pages/
      components/
      hooks/
      utils/
    public/
      data/                  # Place CLEAN csv files here
    package.json

  analysis/                  # Python analysis/cleaning pipeline
    01_clean_export.py
    02_metrics_and_exports.py
    helpers.py

  data_raw/                  # Raw CSVs exported from Google Sheet tabs
  data_clean/                # Cleaned standardized CSVs (output)
  docs/                      # PDFs + generated insight markdown/tables
```

---

## 3) Prerequisites

### Frontend

* Node.js **LTS recommended** (avoid bleeding-edge Node to reduce Vite dependency issues)

### Analysis

* Python 3.10+ (recommended)
* pip

---

## screenshots :
![alt text](./docs/image.png)
![alt text](./docs/image22.png)
![alt text](./docs/image-1.png)
![alt text](./docs/image-2.png)
![alt text](./docs/image-3.png)
![alt text](./docs/image-4.png)


## 4) Data workflow (IMPORTANT)

### Step A — Export tabs → `data_raw/`

From the provided Google Sheet, export each tab as CSV and place into:

```
data_raw/
```

### Step B — Clean & standardize → `data_clean/`

Run cleaning:

```bash
cd analysis
python 01_clean_export.py
```

Outputs go into:

```
data_clean/*.csv
```

### Step C — Copy cleaned CSVs into frontend

Copy the cleaned CSVs into:

```
dashboard/public/data/
```

**Required by pages**

* `campaigns_clean.csv`
* `time_series_clean.csv`
* `searches_search_terms_clean.csv`
* `searches_words_clean.csv`
* `day_hour_by_each_hour_clean.csv`
* `devices_clean.csv`
* `networks_clean.csv`
* `optimisation_score_clean.csv`
* `biggest_changes_clean.csv`

> If a page fails to load, it’s almost always because the expected CSV name is missing from `dashboard/public/data/`.

---

## 5) Run the dashboard

```bash
cd dashboard
npm install
npm run dev
```

Open:

* `http://localhost:5173/`

### Build production bundle

```bash
npm run build
npm run preview
```

---

## 6) Analysis outputs (insight pack)

Run metrics + exports:

```bash
cd analysis
python 02_metrics_and_exports.py
```

Expected outputs:

* `docs/insight_pack.md`
* `data_clean/insight_tables/` (CSV tables used for reporting)

---

## 7) Metric definitions (used consistently)

* **CTR** = Clicks / Impressions ([Google for Developers][1])
* **Avg CPC** = Cost / Clicks (we use click-weighted averages when aggregating)
* **Optimisation score** ranges **0–100%** and is used to prioritise recommendations ([Google Business][2])
* **Search terms report** exists to show the actual user queries that triggered ads (used to add negatives and improve relevance) ([Google for Developers][3])

---

## 8) How to interpret dashboard insights (guardrails)

* High CTR ≠ business success (needs conversion data).
* Low CPC ≠ better traffic (can be low intent).
* Optimisation score ≠ ROI (treat as a prioritization tool, validate impact with performance metrics) ([Google Business][2])
* Small samples lie — avoid strong conclusions from tiny volume segments.

---
"# google-ads-performance-dashboard" 
