# AutoAxis (Chennai) — Incident & Complaint Root-Cause Summariser

> **AI and Prompt Engineering | Case Study No. 133 (Variant C)**  
> **ITM Skills University — B.Tech CSE (2025–29), Semester II**

An automated **4-stage prompt-chain web application** designed for **AutoAxis Chennai** (5 assembly lines, ~600 defect notes/month). It transforms unstructured shop-floor defect and incident notes into standardized root-cause extractions, outputs **grouped causes as strict JSON**, verifies counts via a **deterministic Line × Cause Pivot Table**, and drafts supervisor-ready safety reports under a mandatory **Human-in-the-Loop** gate.

---

## Key Highlights

- **Problem & Business Question:** *"Which defect types cluster on particular lines?"*
- **120 Anonymised Synthetic Defect Notes:** Generated across 5 Chennai assembly lines (*Body Welding, Paint Shop, Powertrain Assembly, Electrical & Wiring, Final Trim & QC*) with zero worker names / PII and CSV export/import.
- **4-Stage Prompt Chain with Validation Gates:**
  1. **Stage 1 (Extract):** Extracts *Who, What, When, Where, Root Cause (14-label taxonomy), Severity, Safety Flag*, and a verbatim `evidenceQuote` (**Gate 1**).
  2. **Stage 2 (Group & Count — Special Requirement):** Returns grouped causes, line counts, severity breakdowns, and `noteIds` as strict **JSON** (**Gate 2**).
  3. **Stage 3 (Pivot Table Cross-Check):** Rebuilds a deterministic `Line × Cause` Pivot Table in TypeScript to verify AI counts and highlight line-level clusters.
  4. **Stage 4 (Supervisor Incident Reports):** Drafts structured briefs with **Approve** / **Flag Hallucination** controls and `EXTRA SAFETY REVIEW` escalation.
- **Validation & Tool Comparison:** Built-in **30-Case Fact-Check Audit Table**, **10-Run Reliability Logger**, and **ChatGPT vs. Google Gemini** side-by-side comparison.
- **93% Time Reduction:** Cuts report preparation for 100 notes from ~180 minutes (manual) to ~12 minutes (including supervisor review).

---

## Four-Stage Workflow Flowchart

![AutoAxis Four-Stage Prompt-Chain Flowchart](./autoaxis_workflow_flowchart.svg)

---

## Application Snapshots

### 1. Landing Interface
![AutoAxis Landing Interface](./docs/images/01-hero-landing.jpg)

### 2. Synthetic Dataset (120 Notes & CSV Export/Import)
![Tab 01 — Synthetic Data](./docs/images/02-synthetic-data.jpg)

### 3. Prompt-Chain Automation (Grouped Causes JSON & Pivot Table)
![Tab 02 — Grouped Causes JSON and Pivot Table](./docs/images/03-prompt-chain-pivot.png)

### 4. Validation Audit Table (30 Test Cases)
![Tab 03 — Validation Audit Table](./docs/images/04-validation-audit.png)

### 5. Case Study Documentation & PDF Export
![Tab 04 — Case Study Documentation](./docs/images/05-case-study-docs.png)

---

## Measured Cluster Results

| Root Cause Category | Total Notes | Dominant Assembly Line Cluster | Cluster Count |
| :--- | :---: | :--- | :---: |
| **Weld Spatter & Porosity** | 15 | Line-1: Body Welding | 15 (100%) |
| **Paint Orange Peel & Viscosity Drift** | 15 | Line-2: Paint Shop | 15 (100%) |
| **Torque Spec Deviation** | 12 | Line-3: Powertrain Assembly | 12 (100%) |
| **Wiring Harness & Connector Fault** | 12 | Line-4: Electrical & Wiring | 12 (100%) |
| **Fixture & Jig Misalignment** | 10 | Line-1: Body Welding | 10 (100%) |
| **Dust & Particulate Contamination** | 10 | Line-2: Paint Shop | 10 (100%) |

---

## Quick Start (Run Locally)

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Build for production
npm run build
```

Open `http://localhost:5173/` in your browser.

---

## Repository Structure

```text
├── README.md
├── AutoAxis_Case_Study_133_Report.pdf   # Complete 7-page Case Study PDF Report
├── autoaxis_workflow_flowchart.svg      # 4-Stage Workflow Flowchart
├── docs/images/                         # UI screenshots for README & Report
├── public/images/                       # Hero & engineering visuals
├── src/
│   ├── App.tsx                          # Main shell, editorial hero & tab navigation
│   ├── components/
│   │   ├── DatasetTab.tsx               # 120 synthetic notes, search, filter, CSV I/O
│   │   ├── PipelineTab.tsx              # 4-stage prompt chain, JSON & Pivot Table
│   │   ├── ValidationTab.tsx            # 30-case audit, 10-run reliability, comparison
│   │   └── CaseStudyDocsTab.tsx         # Canvas, Prompt Library, Responsible AI & PDF
│   ├── data/
│   │   ├── syntheticNotes.ts            # Deterministic 120-note generator & CSV export
│   │   └── promptLibrary.ts             # 6-block prompts, negative constraints & versions
│   └── services/
│       ├── pipeline.ts                  # Pivot table builder & validation gates
│       └── openrouter.ts                # Safe JSON parser
└── package.json
```

---

## Responsible AI & AI-Use Disclosure

- **Privacy & Copyright:** 100% original synthetic dataset (zero worker names or PII) and custom-authored prompts.
- **Human Oversight:** **Human-in-the-Loop** — AI suggests root causes and drafts briefs; supervisors explicitly verify facts and approve or flag every report before action.
- **AI-Use Disclosure:** Free-tier **Google Gemini** and **ChatGPT** were used to test and execute the Stage 1 extraction prompts, and an AI coding assistant was used to scaffold the React/TypeScript web application. All prompt designs, validation audits, pivot cross-checks, and final report edits were verified by the author.

---

**Author:** Kunal Lubhana (`150096725022`)  
**Program:** B.Tech Computer Science & Engineering (2025–29), Semester II
