# Phisherman

Phisherman is a student-focused phishing analysis MVP built with Next.js, TypeScript, Tailwind CSS, and server-side OpenAI integration. It analyzes pasted email content with a deterministic rules engine first, then adds a plain-English explanation layer from the backend.

## Project Summary

Phisherman helps students inspect suspicious emails such as fake university password resets, scholarship scams, internship scams, and package delivery scams. The app scores sender, links, pressure language, risky requests, and off-platform contact behavior, highlights suspicious text, saves redacted scan history locally, and returns a final verdict from `Low risk` through `Likely phishing`.

## Features

- Paste sender name, sender email, subject, and full email body into a guided analyzer.
- Analyze partial emails without filling every field.
- Deterministic phishing scoring with category breakdowns for:
  - sender risk
  - link risk
  - language pressure risk
  - sensitive request risk
  - channel risk
- Combo scoring boosts for high-risk phishing behavior combinations.
- Suspicious signal extraction for:
  - urgent or manipulative language
  - suspicious keywords
  - password, payment, or personal-data requests
  - mismatched or suspicious sender domains
  - shortened or risky links
  - fake school and IT wording patterns
  - off-platform contact requests like text, call, WhatsApp, and Telegram
- Visual highlighting of suspicious email sections.
- Numbered anomaly list in the analysis output.
- Final verdict labels: `Low risk`, `Review carefully`, `Suspicious`, `Likely phishing`.
- Server-side OpenAI explanation with:
  - short summary
  - top 3 red flags
  - plain-English recommendation
- Local JSON scan history dashboard with redacted stored content.
- Fallback local explanation if no OpenAI API key is configured.
- Input size limits and simple in-memory rate limiting for the analyze endpoint.

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Node/Next API routes
- Local JSON storage for MVP history
- OpenAI JavaScript SDK on the backend only

## File Structure

```text
.
├── app
│   ├── api
│   │   ├── analyze/route.ts
│   │   └── history/route.ts
│   ├── globals.css
│   ├── icon.svg
│   ├── layout.tsx
│   └── page.tsx
├── components
│   ├── analyzer-dashboard.tsx
│   ├── highlighted-text.tsx
│   ├── history-panel.tsx
│   ├── results-panel.tsx
│   └── score-ring.tsx
├── data
│   └── history.json
├── lib
│   ├── history-store.ts
│   ├── openai.ts
│   ├── rate-limit.ts
│   ├── scoring.ts
│   ├── security.ts
│   ├── types.ts
│   └── utils.ts
├── .env.example
├── .gitignore
├── next.config.ts
├── package.json
├── postcss.config.js
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```

## How to Run

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a local environment file:

   ```bash
   copy .env.example .env.local
   ```

3. Add your OpenAI API key to `.env.local`:

   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   OPENAI_MODEL=gpt-5-mini
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000`.

## How It Works

1. The user pastes email metadata and message text.
2. The backend runs deterministic rule-based phishing detection.
3. Category scores and combo boosts are combined into a 0-100 risk score.
4. The result is labeled as `Low risk`, `Review carefully`, `Suspicious`, or `Likely phishing`.
5. The backend optionally calls OpenAI for a concise explanation and recommendation.
6. The completed scan is redacted and then saved into local JSON history.

## Future Improvements

- Add attachment and QR-code detection.
- Add domain reputation and WHOIS age checks.
- Expand institution-aware matching for specific universities.
- Support multi-user authentication and per-user history.
- Add exportable incident reports for campus IT teams.
- Add test coverage for scoring edge cases and API routes.
