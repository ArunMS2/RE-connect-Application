# 📱 BDM Visit App

> **A BDM-first field-visit application for a Tamil Nadu iPhone distribution business.**

The problem is not that the business lacks a visit log.

The problem is that the existing visit log can tell a manager **that a visit happened** — for example, a duration and a purpose — but it does not give enough confidence about **what happened at the counter, what was holding the outlet back, what was agreed, what was collected, what was ordered, or what needs to happen next**.

This application makes the **visit itself useful to the BDM** and lets the structured business record fall out of that workflow.

---

## 🎯 The Business Problem

The business distributes Apple iPhones across Tamil Nadu.

- ~800 retail outlets are on the books
- ~290 actually bill in a typical month
- 12 BDMs cover the outlets
- A large number of outlets have gone quiet
- BDMs work a weekly beat and visit outlets counter-to-counter

A meaningful visit is more than taking an order. The BDM needs to:

**review performance → understand blockers → agree support/actions → collect dues → take the next order → agree follow-up**

The original problem is that the manager cannot reliably see whether this conversation actually happened.

### Why GPS is not the answer

The brief explicitly describes a Madurai situation where multiple outlets share a wall.

```text
GPS location
     ↓
"BDM is near these outlets"
     ↓
❌ Does not prove which counter was visited
```

The solution therefore builds confidence from **structured visit evidence**, not from location alone.

---

## 💡 Solution in One Line

> **Prepare the BDM before the visit, guide the real business conversation during the visit, make capture fast, and turn the completed visit into useful manager visibility.**

### Before

```text
Old Visit Log
     │
     ├── Visit date
     ├── Duration
     ├── Purpose
     └── Short remark
            │
            ▼
     ❓ What actually happened?
```

### With this application

```text
Today's Beat
     ↓
Pre-Visit Brief
     ↓
Clock In
     ↓
Business Review
     ↓
Challenges
     ↓
Support / Actions
     ↓
Collection
     ↓
Next Order
     ↓
Notes / Follow-up
     ↓
AI-assisted Summary
     ↓
Visit Outcome + Next Visit
     ↓
Clock Out
     ↓
Structured Visit Record
     ↓
Manager Visibility
```

---

# 👥 Users

| User | Primary need |
|---|---|
| 👤 **BDM** | Complete a useful outlet visit quickly while working in the field |
| 📊 **Manager** | Understand visit quality, outlet health, outcomes, collections, orders and follow-ups |

The product is deliberately **BDM-first**. If the BDM gets no value from the application, the manager will still receive poor-quality data.

---

# 🚀 BDM Experience

### 1. 🔐 Login

BDMs authenticate using the demo credentials derived from the supplied BDM data.

### 2. 📋 Today's Beat

The BDM sees a fixed daily set of up to 10 outlets.

The beat is ranked using deterministic business rules based on outlet health and billing trend.

The screen separates:

- Planned
- Completed
- In-progress / Resume

A BDM cannot accidentally create multiple open visits.

### 3. 🧠 Pre-Visit Brief

Before walking into the outlet, the BDM can see:

- Recent billing
- Billing trend
- Outlet health
- Last visit
- Previous discussion/context
- Open follow-ups
- Previous order information
- Suggested focus for the conversation
- Outlet-type checklist

The BDM therefore enters the conversation prepared rather than starting with a blank form.

### 4. ⏱️ Clock In

The application starts a server-side visit session.

The visit has a real:

- clock-in timestamp
- clock-out timestamp
- calculated duration

### 5. 🗣️ Guided Visit

The visit is split into six short business steps:

| Step | Purpose |
|---|---|
| 1️⃣ Review Previous Orders | Understand previous performance/order issues |
| 2️⃣ Challenges | Identify what is holding the outlet back |
| 3️⃣ Support / Actions | Record what the business agrees to do |
| 4️⃣ Collections | Capture dues/collection details + outlet checklist |
| 5️⃣ Next Order | Capture the next order using structured controls |
| 6️⃣ Additional Notes / Follow-up | Capture follow-up requirement and important context |

Each step is saved to the backend as the BDM moves through the visit.

### 6. 📝 Structured Capture

Where possible, the BDM selects rather than repeatedly types.

Examples include:

- Challenge tags
- Support/action tags
- Outlet-type checklist
- Product/category selection
- Order yes/no
- Payment mode
- Follow-up topic
- Visit outcome

The checklist is capped at **five items** per outlet type.

### 7. 💰 Collections

Collections are structured fields:

- Amount collected
- Payment mode
- Reference / cheque number
- Previous outstanding
- Remaining outstanding
- Collection notes

### 8. 📦 Next Order

Orders are captured using structured fields:

- Order placed
- Product/category
- Quantity
- Order value
- Expected delivery
- Order notes

### 9. 🤖 AI-assisted Summary

At the end of the visit, the application can generate a concise summary from information the BDM already entered.

The BDM can edit the summary before continuing.

AI is **not** the source of truth for amounts, orders, collections, health or prioritisation.

### 10. ✅ Visit Outcome

The BDM selects one or more outcomes:

- Order Placed
- Collection Received
- Follow-up Required
- Owner Not Available
- No Action / Other
- Escalation Required

At least one outcome is required before completing the visit.

### 11. 📅 Next Visit Confirmation

The BDM can explicitly confirm:

- whether another visit is required
- next visit date
- purpose/focus

### 12. ⏱️ Clock Out + Visit Record

Clock-out calculates the actual duration.

The completed visit remains available for later review through Visit Details.

---

# 📊 Manager Experience

### Dashboard

Provides visibility into:

- Today's completed visits
- Pending/in-progress visits
- Dormant outlets
- Billing decline
- Collections
- Orders
- Follow-ups
- Recent visits
- Manager daily summary

### Outlets

Search and filter outlets by computed health:

- 🟢 Healthy
- 🟠 Needs Attention
- 🔴 Dormant

Health is computed from billing and visit history.

### Outlet 360

Provides:

- Billing trend
- Health
- Visit history
- Challenges
- Actions
- Follow-up context
- AI-assisted relationship summary when configured

Historical legacy visits remain alongside new structured visits.

### Visits / Visit Detail

Managers can inspect the full structured record:

- Performance review
- Challenges
- Support/actions
- Checklist
- Collection
- Order
- Follow-up
- Outcome
- AI summary
- Timing

### BDMs

A dedicated BDM list is available in the manager console.

### Reports

A Reports entry exists in the current UI, but the dedicated reporting experience is intentionally lightweight/stubbed in this time-boxed version.

---

# 🧩 Architecture

```mermaid
flowchart TB
    BDM["👤 BDM"] --> UI["React 18 + TypeScript + MUI"]
    MGR["📊 Manager"] --> UI
    UI --> API["Node.js + Express REST API"]
    API --> LOGIC["Deterministic business logic"]
    API --> DB["SQLite / node:sqlite"]
    CSV["4 supplied CSV files"] --> SEED["CSV import + normalisation"]
    SEED --> DB
    API --> AI["AI service layer"]
    AI --> EXT["Anthropic API (optional)"]
    AI --> FALLBACK["Deterministic fallback"]
```

---

# 🔄 End-to-End Data Flow

```mermaid
flowchart LR
    A["Seed CSVs"] --> B["SQLite"]
    B --> C["Today's Beat"]
    B --> D["Pre-Visit Brief"]
    C --> E["Clock In"]
    D --> E
    E --> F["Guided Visit"]
    F --> G["Structured Visit Session"]
    G --> H["AI Summary / Note Assistance"]
    H --> I["BDM Review"]
    I --> J["Outcome + Next Visit"]
    J --> K["Clock Out"]
    K --> L["Completed Visit"]
    L --> M["Manager Dashboard / Visit Detail"]
```

---

# 🗃️ Data Model

The four supplied CSVs represent the **initial state of the business**.

They are not treated as the permanent storage mechanism for new activity.

```mermaid
erDiagram
    BDMS ||--o{ OUTLETS : assigned
    OUTLETS ||--o{ BILLING_MONTHLY : has
    OUTLETS ||--o{ VISITS_LEGACY : historical
    OUTLETS ||--o{ VISIT_SESSIONS : receives
    BDMS ||--o{ VISIT_SESSIONS : conducts
    VISIT_SESSIONS ||--o{ VOICE_NOTES : may_have
    BDMS ||--o{ DAILY_BEATS : owns
    OUTLETS ||--o{ DAILY_BEATS : appears_in
```

| Entity | Purpose |
|---|---|
| `bdms` | BDM identity and territory context |
| `outlets` | Outlet master |
| `billing_monthly` | Monthly billing history |
| `visits_legacy` | Original supplied visit log retained as historical reference |
| `visit_sessions` | New structured visits captured by the application |
| `voice_notes` | Raw voice transcript + optional AI-cleaned/confirmed text |
| `daily_beats` | Fixed daily outlet set for each BDM |

Collections, orders, challenges, support/actions, checklist, outcomes and follow-ups are currently stored as fields on the structured `visit_sessions` record because they are parts of one outlet visit.

---

# 📥 Seed Data

The application uses:

```text
backend/data/
├── outlets.csv
├── billing-monthly.csv
├── visit-log.csv
└── bdms.csv
```

The seed process normalises source inconsistencies such as:

- mixed date formats
- phone number formatting
- town naming
- status casing
- credit-term representation

The original CSV content is not silently rewritten to make the data look cleaner.

---

# 🧠 Business Logic

Important business decisions are deliberately deterministic.

### Outlet health

Health is computed from billing recency, billing trend and visit recency:

- **Dormant** — no recent billing beyond the configured threshold
- **Needs Attention** — material billing decline, billing gap or visit gap
- **Healthy** — otherwise

### Beat prioritisation

Priority is calculated from:

- outlet health
- material billing decline

The daily beat is locked for the BDM/date so the day's total does not silently change as visits are completed.

### Suggested focus

The pre-visit suggested focus is rule-based:

- discuss sales decline when applicable
- check competitor activity when the outlet needs attention
- collect dues
- take the next order

This is intentionally **not an LLM decision**.

---

# 🤖 AI Capabilities

The application uses AI where summarisation or language cleanup can reduce work.

| Capability | Purpose |
|---|---|
| Visit Summary | Converts captured visit information into a concise business summary |
| BDM Day Summary | Recaps actual visits, orders, collections, follow-ups and pending beat |
| Manager Day Summary | Summarises manager-level activity |
| Outlet Relationship Summary | Condenses billing, health, visit, challenge and action context |
| Note Cleanup | Rewrites a rough typed/dictated note into business English |

AI does **not** decide:

- billing values
- outlet health
- beat priority
- order values
- collection values
- visit duration

If runtime AI is unavailable, deterministic fallback text is used where applicable.

---

# 🎙️ Voice Capability

The current application uses the browser's built-in **Web Speech API / SpeechRecognition**.

It is **not** a Whisper + Ollama implementation.

```text
BDM speaks
   ↓
Browser SpeechRecognition
   ↓
Raw transcript appears in note field
   ↓
BDM can edit
   ↓
Optional AI "Clean up with AI"
   ↓
BDM Accept / Dismiss
   ↓
Final note
```

The UI supports English (`en-IN`) and Tamil (`ta-IN`) speech selection.

Voice is used for free-text notes, not for silently extracting financial values or creating orders/collections.

A future production/local enhancement could replace browser speech with Whisper and use a local LLM such as Ollama, but that is **future work, not claimed as implemented**.

---

# 📱 UX Principles

The BDM experience is intentionally mobile-first:

- Native/system font stack
- Bottom navigation
- Safe-area handling
- Touch-sized controls
- Compact cards
- Short guided steps
- Selection controls instead of unnecessary typing
- Explicit Save & Exit
- Resume interrupted visit
- Cancel Visit with confirmation
- Save/error feedback
- Completion guardrails
- Read-only completed Visit Details

The UI is part of the data-quality strategy: if capture is faster and clearer, the BDM is more likely to produce useful structured information.

---

# 🔐 Trust & Data Quality

### Deterministic

- Billing values
- Billing trend
- Outlet health
- Beat prioritisation
- Visit duration
- Collection amount
- Order values
- Visit outcomes
- Checklist responses

### AI-assisted

- Visit summary
- Day summaries
- Manager summary
- Outlet relationship summary
- Optional note cleanup

### Human confirmation

AI note cleanup is shown as a suggestion. The BDM explicitly chooses **Accept** or **Dismiss**.

The AI does not silently turn speech into an order or collection.

---

# ⚙️ Quick Start

## Requirements

**Node.js 22.13+** and npm.

The backend uses Node's built-in `node:sqlite`, so Node 22.13+ is the intended runtime.

## Run

```bash
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

The root `postinstall` installs both backend and frontend dependencies.

The backend runs on:

```text
http://localhost:4000
```

The database is created/seeded automatically on first run.

To reseed the demo database, delete:

```text
backend/data/app.db
```

and restart.

### Demo login

**BDM**

- Phone: any phone number from `bdms.csv`
- Password: `bdm1234`

**Manager**

- Phone: `manager`
- Password: `manager123`

### Optional runtime AI

Create:

```text
backend/.env
```

```env
ANTHROPIC_API_KEY=your_key_here
PORT=4000
```

Without the API key, the application still has deterministic fallbacks.

> Do not commit a real `.env` or API key. Use `.env.example`.

---

# 🧪 Validation Approach

The application was developed iteratively rather than treating generated code as automatically correct.

Validation focused on:

- complete BDM journey
- supplied seed data through UI/API
- visit state transitions
- resume/cancel behaviour
- manager views against captured visit data
- beat ranking output
- AI fallback behaviour
- mobile layout behaviour
- separation of structured values from AI text

A key principle was:

> **A screen can look correct while the underlying state or business logic is wrong.**

API responses and persisted data were therefore inspected during development as well.

---

# ⚠️ Assumptions

These are deliberate implementation assumptions.

### 1. Demo authentication

The source data contains BDM details but not production authentication credentials.

Demo credentials are therefore used for the take-home.

A production deployment would use OTP/SSO.

### 2. Outlet → BDM mapping

The supplied outlet data does not contain an authoritative outlet-to-BDM assignment.

The seed process first matches outlet town to BDM territory.

Where there is no territory match, it uses a round-robin fallback so the complete dataset remains usable in the demo.

A production system should have an authoritative assignment table.

### 3. Reference date

The supplied billing/visit data is historical.

The application uses a fixed reference date (`2026-08-01`) so health and visit-gap logic are meaningful against the supplied dataset.

A live system would use the current system date.

### 4. Checklist

The brief says the checklist must be no more than five items and differ by outlet type, but does not provide the final checklist.

The checklist was therefore defined from the business context and supplied design direction.

### 5. Health thresholds

The health thresholds are implementation assumptions and should be calibrated against real business history.

They are not presented as official business policy.

---

# 🚫 What Is Intentionally Left Out

This is an eight-hour take-home style prototype, not a production field-sales platform.

Intentionally excluded or lightweight:

- Production OTP/SSO
- Offline-first synchronisation
- Authoritative territory management
- Push notifications
- Advanced export/reporting
- Full production analytics
- Local Whisper + Ollama voice stack
- Full Reports module

The available time was focused on the core business problem: **making the BDM visit useful and producing a better visit record as a by-product.**

---

# 🔭 What I Would Do Next

Prioritised by business value:

1. **Offline-first visit capture + sync**
2. **Production authentication**
3. **Authoritative outlet/territory mapping**
4. **Local voice pipeline**
5. **Follow-up notifications**
6. **Production reporting**
7. **Calibrated health/prioritisation rules**

---

# 🗂️ Project Structure

```text
bdm-app/
├── backend/
│   ├── data/
│   │   ├── outlets.csv
│   │   ├── billing-monthly.csv
│   │   ├── visit-log.csv
│   │   └── bdms.csv
│   └── src/
│       ├── server.js
│       ├── db.js
│       ├── seed.js
│       ├── business.js
│       ├── ai.js
│       ├── config.js
│       └── routes/
│
├── frontend/
│   └── src/
│       ├── components/
│       ├── pages/
│       │   ├── visit/
│       │   └── manager/
│       ├── api/
│       └── theme/
│
├── README.md
├── AI-USAGE.md
├── .env.example
├── .gitignore
└── package.json
```

---

# 🧭 The Product Story

> **This is not a prettier visit log.**

It is a **BDM-first field workflow** designed to make the business conversation easier to conduct and capture.

The manager gets better visibility because the application captures a better visit — not because the manager is given another dashboard to interpret.
