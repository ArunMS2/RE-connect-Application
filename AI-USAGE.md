# 🤖 AI-USAGE

## How AI Was Used

AI was used heavily throughout the development as a **research, coding, debugging and refinement assistant**.

The product was not independently designed or decided by one AI system.

I made the final decisions about:

- how the business problem should be interpreted
- what the BDM workflow should be
- what the manager needs to see
- what data should be structured
- where AI is useful
- what should remain deterministic
- what assumptions were acceptable
- what was intentionally left out
- what changes were finally kept

The purpose of using AI was to develop faster and iterate more effectively while still validating the resulting application.

---

# 🧭 Development Approach

```text
Business email
     +
Supplied CSV data
     +
UI references
     ↓
Understand the business problem
     ↓
Research / explore approaches with AI
     ↓
Make product + UX decisions
     ↓
Initial implementation
     ↓
Backend + frontend development
     ↓
Testing against real seeded data
     ↓
Debugging + refinement
     ↓
Final validation
```

AI was therefore used as a **development multiplier**, not as the product owner.

---

# 🧰 Tools Used

## Claude

Claude was used heavily during the initial implementation stage.

I used it for:

- researching the business problem
- reasoning about the supplied CSVs
- exploring workflow options
- exploring UI/UX approaches
- initial project setup
- initial frontend/backend implementation
- API and database implementation assistance
- debugging
- early end-to-end integration

I then continued development and refinement using other tools rather than treating the first generated project as final.

---

## Cursor

Cursor was used primarily during frontend development/refinement.

It helped with:

- React implementation
- component changes
- UI refinement
- mobile layout improvements
- connecting screens to APIs
- targeted modifications to existing code

The screen flow and UX decisions were mine.

---

## GitHub Copilot in VS Code

GitHub Copilot was used during continued development and refinement.

It helped with:

- backend implementation
- API integration
- debugging
- refactoring
- JavaScript/TypeScript corrections
- targeted feature implementation
- frontend/backend integration
- final refinements

The existing project was reviewed before making changes so working functionality was not unnecessarily rebuilt.

---

# 🧠 AI + Product Decisions

AI helped me explore questions such as:

### Business

- What is missing from the existing visit log?
- What does a BDM actually need while standing at an outlet?
- What information should become structured data?
- How can manager confidence improve without making the BDM fill a long form?

### Data

- How the supplied CSVs relate to each other
- How to handle inconsistent source formatting
- What should be historical seed data
- What should be stored as new application data

### UX

- How to minimise typing
- Where selection controls are better than free text
- How to structure the six-step visit
- How to support resume/save-and-exit
- How to make mobile interaction realistic

### Technical

- API structure
- SQLite schema
- React components
- state management
- validation
- AI integration
- fallback behaviour
- evidence capture
- auto-calculation

The final decisions were made after considering the business requirements and actual application behaviour.

---

# 🤖 AI Inside the Application

The application uses runtime AI for language/summarisation tasks.

## Visit Summary

The backend can generate a concise visit summary from information the BDM has already entered.

It is grounded in fields such as:

- performance discussion
- challenges
- support/actions
- collection
- order
- notes
- follow-up

The AI is not asked to invent business facts.

---

## BDM Day Summary

Summarises actual BDM activity such as:

- completed visits
- orders
- collections
- follow-ups
- remaining beat activity

The underlying numbers come from application data.

---

## Manager Day Summary

Summarises manager-level activity from deterministic database values.

---

## Outlet Relationship Summary

Condenses outlet context such as:

- billing trend
- health
- visits
- challenges
- actions
- follow-up

---

## Note Cleanup

Rough typed or dictated notes can be cleaned into concise business English.

The original text remains available and the BDM explicitly accepts or dismisses the AI suggestion.

---

# 🎙️ Voice

The current application uses browser **SpeechRecognition / Web Speech API**.

```text
BDM speech
   ↓
Browser transcription
   ↓
Note field
   ↓
Optional AI cleanup
   ↓
BDM review
   ↓
Accept / Dismiss
```

English and Tamil locale selection are supported.

Voice is deliberately limited to note fields.

It does not silently extract speech into:

- collection amount
- order quantity
- order value
- product

A future version could replace browser transcription with:

```text
Whisper
   ↓
Tamil / English / Tanglish
   ↓
Local LLM / Ollama
   ↓
Business English
   ↓
BDM confirmation
```

That is future work and is not represented as an implemented Whisper/Ollama integration.

---

# 📷 Evidence Capture

The current application also supports evidence capture around the visit.

### Clock-in

- optional store photo
- optional device location

### Collection

- optional payment proof photo

### Order

- optional order/bill proof photo

The evidence is stored with the visit and shown in visit details.

Location is explicitly treated as **supporting information**, not definitive proof of outlet identity because the business brief states that multiple outlets can share a wall.

---

# 🧮 Deterministic Logic vs AI

This separation was deliberate.

## Deterministic application logic

- billing values
- billing trend
- outlet health
- beat priority
- daily beat
- collection amount
- remaining outstanding
- order quantity
- reference-price order value
- visit duration
- reports
- outcome state

## AI assistance

- visit summary
- BDM day summary
- manager summary
- outlet relationship summary
- note cleanup

This means important business numbers are not dependent on an LLM.

---

# 🧮 Auto-calculation

Two user-facing calculations were added to reduce BDM effort.

### Collection

```text
Remaining Outstanding
= Previous Outstanding − Collection Amount
```

The BDM can override the calculated value when a legitimate business exception exists.

### Order

```text
Order Value
= Reference Unit Price × Quantity
```

The value is also manually overridable because real commercial pricing can differ.

The calculations are ordinary application logic, not AI-generated numbers.

---

# 🧪 Validation

I did not treat AI output as correct simply because the application compiled or rendered.

I checked:

### User flows

- login
- today's beat
- pre-visit brief
- clock-in
- six-step visit
- AI summary
- outcome
- next visit
- clock-out
- visit details
- manager views
- reports

### Data

- supplied CSV data
- seeded database
- newly captured visit data
- UI/API consistency
- evidence persistence
- calculated values

### Failure paths

- interrupted visit
- resume
- cancel
- missing AI API key
- failed network calls
- optional location denial
- editable visit correction

---

# ⚠️ Specific Place Where AI Was Wrong

One concrete issue occurred in the early **Today's Beat priority sorting** implementation.

The AI-generated comparator attempted to combine priority score and last-visit-date tie-breaking in one expression:

```js
.sort((a, b) =>
  b.priorityScore - a.priorityScore ||
  (b.lastVisitDate || '') < (a.lastVisitDate || '') ? -1 : 1
)
```

Because of JavaScript operator precedence, this did not behave as intended.

Different priority scores could produce the wrong ordering without causing a runtime error.

### How I caught it

I checked the actual `/api/bdms/:code/beat` response instead of only looking at the UI.

I compared:

- priority
- priority score
- returned order

I found Medium-Priority outlets appearing before higher-priority outlets.

### Fix

The comparator was rewritten to compare priority explicitly first and only use the visit-date comparison as a tie-breaker.

This was a useful validation lesson:

> **AI-generated code can compile and look reasonable while still being wrong at the business-logic level.**

---

# 🔄 Another AI-Assisted Refinement

During later iterations I also watched for **over-development**.

An AI coding agent can sometimes respond to a focused request by changing surrounding integration/state code or introducing more implementation than necessary.

I therefore used a tighter loop:

```text
Requested change
      ↓
Inspect existing implementation
      ↓
Identify exact affected files
      ↓
Make targeted change
      ↓
Run the relevant flow
      ↓
Check surrounding behaviour
      ↓
Keep / revise / remove
```

This helped keep the project focused and avoid unnecessary rebuilding of working features.

---

# 🧑‍💻 Human Ownership

I remained responsible for the final product.

I decided:

- the BDM-first product direction
- the six-step visit flow
- structured versus free-text capture
- the five-item checklist limit
- evidence as supporting context
- deterministic business calculations
- where AI adds value
- voice scope
- assumptions
- exclusions
- future enhancements

AI accelerated implementation and problem-solving.

It did not replace product thinking, testing or final judgement.

---

# 📌 Final Statement

> **I used AI heavily because it made development faster, but I treated the generated output as something to inspect, run, test and refine — not as something to accept blindly.**

The final application is the result of:

**business understanding + product decisions + engineering + testing + AI-assisted development.**
