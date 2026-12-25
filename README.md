<div align="center">

# 🎙️ KhataVoice

**A voice-first digital khata (ledger) for street vendors and small shopkeepers.**
Speak in Telugu, Hindi or English and keep a clear, shopkeeper-controlled record of credit, payments, sales and expenses.

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ed?logo=docker&logoColor=white)
![Tests](https://img.shields.io/badge/tests-23%20passing-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

<img src="docs/screenshots/hero.png" alt="KhataVoice screens: home dashboard, a clarifying question, and the review-and-confirm step" width="900" />

[Problem](#the-problem) • [Solution](#our-solution) • [Features](#key-features) • [How it works](#how-it-works) • [Architecture](#architecture) • [Getting started](#getting-started) • [Demo](#demo) • [Roadmap](#roadmap)

🌐 **Live demo:** deploy your own in one click on [Vercel](https://vercel.com/new) (see [Getting started](#getting-started))

</div>

---

## The Problem

> *"I gave Suresh ₹500 of goods on credit last week. He says it was ₹300. I wrote nothing down."* — an illustrative everyday scenario

Millions of small shopkeepers, vegetable sellers, tea stalls and kirana owners run on **trust and memory**. Most sales are small and many are on credit, yet almost nothing is written down in a form both sides accept.

| What goes wrong | Why it happens | What it costs the shopkeeper |
| --- | --- | --- |
| **Credit disputes** | Amounts are agreed verbally and remembered differently | Lost income, with no record to point to |
| **Forgotten dues** | Small credits to many customers are tracked from memory | Money owed quietly disappears |
| **No view of the business** | Sales, spending and dues are never added up | Hard to know profit, plan stock or get a loan |
| **Tools that exclude** | Accounting apps assume literacy, English, typing and forms | The people who most need a ledger can't use one |

The problem isn't that shopkeepers don't know their business. It's that **nothing captures it in a form they control and customers respect.**

## Our Solution

**KhataVoice** (*khata* = ledger, *voice* = speak) is a **voice-first ledger** that belongs to the shopkeeper.

| 🎙️ Speak, don't type | ✅ Never guesses | 📊 Records become power |
| --- | --- | --- |
| She says what happened in Telugu, Hindi, English or a mix, the way she would tell a friend. No forms, no typing. | The AI pulls out customer, amount and type. Anything unclear becomes a **question back to her**, never an assumption. Nothing is saved until she confirms. | Every confirmed entry feeds balances, daily sales, monthly totals and ready-to-send payment reminders. Her proof, on her phone. |

**Who it helps:** street vendors, kirana and tea-stall owners, tailors, small wholesalers, anyone who sells on credit and keeps the accounts in their head.

---

## Key Features

| | Feature | What it does |
| --- | --- | --- |
| 🎙️ | **Voice entry** | Speak naturally in Telugu, Hindi or English (code-mixed works). The flow goes: transcript → AI extraction → clarifying question (answer by voice or tap) → editable review → explicit confirmation before saving. |
| 💬 | **Ask KhataVoice** | Ask by voice or text: *"How much does Ramesh owe me?"*, *"Who has pending payments?"*. Answers come **only from saved records** and are read aloud. |
| 📈 | **Dashboard** | Today's sales, total to collect, month sales and cash in hand at a glance. |
| 📒 | **Ledger** | Search and filter by name, note, date and type. Delete any entry. |
| 👥 | **Customer balances** | Credit given vs. payments received per customer, with one-tap "mark fully paid". |
| 🔔 | **Payment reminders** | An editable, polite message in the customer's language that the shopkeeper can copy or share herself. The app never contacts customers. |
| 🌐 | **Three languages** | English, हिन्दी, తెలుగు across the whole interface, voice input and spoken answers. |
| 🔒 | **Private by default** | Data lives in the browser on her device. Backup to a file, restore, or delete everything from Profile. |

---

## How it works

```mermaid
flowchart LR
    A[🎙️ Speak or type] --> B[Transcript]
    B --> C[AI structured extraction<br/>Gemini or built-in rules]
    C --> D{Anything missing<br/>or unclear?}
    D -- yes --> E[Clarifying question<br/>answer by voice or tap]
    E --> C
    D -- no --> F[Shopkeeper reviews<br/>and edits]
    F --> G[✅ Explicit confirmation]
    G --> H[(Saved on device)]
    H --> I[Dashboard · Ledger<br/>Balances · Reminders · Ask]
```

**The AI never fills in facts the shopkeeper didn't state.** If the type, customer or amount wasn't said clearly, the field stays empty and KhataVoice asks about it. Nothing is saved until she confirms.

---

## Architecture

```mermaid
flowchart TB
    subgraph Browser["📱 Browser · Next.js client (mobile-first web app)"]
        UI["Screens<br/>Home · Log · Ledger<br/>Customers · Ask · Profile"]
        Store[("Local store<br/>localStorage<br/>one shared data model")]
        Voice["Voice<br/>Web Speech API<br/>input + spoken replies"]
        UI <--> Store
        UI <--> Voice
    end

    subgraph Server["🖥️ Next.js server · route handlers (API keys live only here)"]
        Status["/api/status"]
        AI["/api/ai<br/>extract · ask"]
        Validate["Schema validation<br/>+ missing-field check"]
        Rules["Rule-based fallback<br/>en / hi / te<br/>parser and answer engine"]
        AI --> Validate
        AI -. "no key, quota or timeout" .-> Rules
    end

    subgraph Providers["☁️ AI provider"]
        Gemini["Google Gemini<br/>Flash model chain"]
    end

    UI -- "status" --> Status
    UI -- "transcript, question + records" --> AI
    Validate --> Gemini
```

### Design principles

- **Worker in control:** the AI suggests and the shopkeeper decides. Every save needs an explicit confirmation.
- **Grounded, not generative:** extraction never invents values; Q&A answers only from the shopkeeper's own records.
- **Always works:** every AI call has a fallback, so a missing key, exhausted quota or no network never leaves her stuck.
- **Private by default:** data stays on her device, and secrets stay on the server.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| App | **Next.js 15** (App Router), **React 19**, **TypeScript**, hand-written CSS design system, inline SVG icons |
| Speech-to-text | Browser **Web Speech API** (`SpeechRecognition`), with `en-IN`, `hi-IN`, `te-IN` |
| Text-to-speech | Browser **speech synthesis**, speaks answers and clarifying questions |
| Language understanding | **Google Gemini** (Flash models, JSON-schema output): turns notes into entries and answers questions from the saved records |
| Fallback engine | Built-in rule-based parser and answer engine (English, Hindi and Telugu keywords and number words) |
| Storage | Browser `localStorage`, one shared data model across all screens |
| Testing | Node's built-in test runner with `tsx` |
| Deployment | **Docker** (multi-stage, standalone Next.js output) + **Docker Compose** |

### Live AI vs. demo mode

| | With API key | Without key (demo mode) |
| --- | --- | --- |
| Entry extraction | Gemini (tries several Flash models in turn) | Built-in rule-based parser |
| Q&A | Gemini, grounded in the saved records | Built-in answer engine |
| Voice in / out | Browser speech | Browser speech (typing always works) |

The app shows its status in the UI (**Profile → Service status**). If Gemini is slow, out of quota or returns something invalid, it automatically falls back to the rule-based engine.

---

## Getting Started

### Run with Docker (recommended)

**Prerequisites:** Docker with Docker Compose v2.24 or newer.

```bash
git clone https://github.com/<your-username>/KhataVoice.git
cd KhataVoice
docker compose up --build
```

Open <http://localhost:3000>. It starts in demo mode with no keys required.

- Use a different port: `PORT=8080 docker compose up --build`
- Stop: press `Ctrl+C`, then run `docker compose down`

To enable the live AI, create `.env.local` (see below) **before** running `docker compose up --build`. Compose loads it automatically if the file exists.

### Run locally (Node.js)

**Prerequisites:** Node.js 22+.

```bash
npm install
cp .env.example .env.local   # optional: add API key
npm run dev                  # http://localhost:3000
```

Production build: `npm run build && npm start`. Logic self-checks: `npm test`.

> The microphone needs a secure context: use `http://localhost`, or serve over HTTPS when testing from a phone. Voice input works in Chrome and Edge; in other browsers you can type instead.

### Environment variables

Copy `.env.example` to `.env.local`. **All variables are optional.** Without them the app runs in demo mode.

```bash
GEMINI_API_KEY=your_gemini_api_key_here

# Optional override: models tried in order
GEMINI_MODELS=gemini-2.5-flash,gemini-2.0-flash
```

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Google Gemini key for extraction and Q&A. [Get a key](https://aistudio.google.com/apikey) |
| `GEMINI_MODELS` | Comma-separated Gemini models, tried in order |

### Deploy to Vercel

Push this repository to GitHub, import it at [vercel.com/new](https://vercel.com/new), optionally add `GEMINI_API_KEY` in *Project → Settings → Environment Variables*, and deploy.

---

## Demo

- 🎬 **Video walkthrough:** *add your YouTube link here*
- 🌐 **Live app:** *add your Vercel URL here*

**Try this flow (≈2 min):** tap the mic (or type) and say *"Ramesh ko 500 diya"* (no type given) → answer the question **"What was this?"** → review → confirm → save. Then check **Customers** and **Ledger**, and ask *"How much does Ramesh owe me?"*. Switch the language to **తెలుగు** and try *"రమేష్ కి 500 అప్పు ఇచ్చాను"*.

---

## Privacy & Security

- **Shopkeeper-owned data.** Records are stored in the browser on her device. There are no accounts and no server database.
- **Sent only when she asks.** Text goes to Gemini only when she logs an entry or asks a question, and only when a key is configured.
- **Secrets stay on the server.** API keys are read by route handlers only and never sent to the browser. The status endpoint reports only *whether* a key exists.
- **Input limits.** The API caps text length and record counts and validates every field before use.
- **Full control.** Backup to a file, restore, or delete everything from Profile.
- **No automatic contact.** The app never messages or calls customers. Reminders are drafts she sends herself.

---

## Testing

```bash
npm test          # parsing, number words, money math, grounded answers
npm run build     # type-check + production build
```

Covers number extraction in English, Hindi and Telugu; kind and customer detection (including "sold *on credit*" counting as credit); date resolution; the clarifying-question order; per-customer balances; and answers that are only ever computed from saved records.

---

## Project structure

```text
app/                  Next.js App Router: pages and API route handlers
  api/ai/             extract + ask (Gemini first, rule-based fallback)
  api/status/         reports whether the AI key is configured
components/           screens: Home, Ledger, Customers, Ask, Profile, LogFlow
lib/                  parser, answers, money math, i18n, store, speech, Gemini client
tests/                unit tests (node:test)
docs/screenshots/     README images
```

---

## Roadmap

- [ ] Phone-number (OTP) accounts with encrypted cloud sync and multi-device access
- [ ] Customer acknowledgement link: customers confirm entries without installing anything
- [ ] Streaming speech-to-text for one continuous spoken conversation
- [ ] Offline-first PWA with background sync
- [ ] More Indian languages (Tamil, Kannada, Marathi, Bengali)
- [ ] GST-friendly monthly report export (PDF / Excel)
- [ ] UPI payment-link in reminders

---

## Acknowledgements

- [Google Gemini](https://ai.google.dev/) for structured understanding and grounded Q&A
- [Web Speech API](https://developer.mozilla.org/docs/Web/API/Web_Speech_API) for browser voice input and output
- [Lucide](https://lucide.dev/)-style icons (ISC licence), hand-drawn as inline SVG
- [Noto fonts](https://fonts.google.com/noto) for Telugu and Devanagari typography

## Note

This is a working prototype, not a production service. The included starting records (customers and transactions) are **fictional sample data**, and everything you log is added on top of them. Always double-check amounts before relying on them for real money.

Released under the [MIT License](LICENSE).
