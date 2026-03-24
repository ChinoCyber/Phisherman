# Phisherman

Phisherman is a hybrid phishing analysis app built with Next.js, TypeScript, Tailwind CSS, and optional server-side OpenAI integration. It starts with a deterministic rules engine and lets the user choose whether to add AI explanation during the first scan or as a follow-up step afterward.

## Project Summary

Phisherman helps students inspect suspicious emails such as fake university password resets, scholarship scams, internship scams, and package delivery scams. The app scores sender, links, pressure language, risky requests, and off-platform contact behavior, highlights suspicious text, and returns a verdict from `Low risk` through `Likely phishing`.

## Hybrid Analysis Flow

1. The user pastes email metadata and message text.
2. The rules engine performs the first-pass phishing analysis.
3. The user can choose one of two modes:
   - rules-only analysis
   - hybrid rules + AI analysis
4. If the user starts with rules only, they can trigger AI follow-up later on the same result.
5. The completed scan stays in the browser session only and is not written to disk.

## Features

- Paste sender name, sender email, subject, and full email body into a guided analyzer.
- Analyze partial emails without filling every field.
- Choose between rules-only analysis and hybrid rules + AI analysis.
- Add AI explanation later with an `Analyze Further with AI` action.
- Deterministic phishing scoring with category breakdowns for sender risk, link risk, language pressure, sensitive requests, and channel risk.
- Combo scoring boosts for high-risk phishing behavior combinations.
- Suspicious signal extraction for urgent language, suspicious keywords, sensitive-data requests, suspicious sender domains, risky links, and off-platform contact requests.
- Visual highlighting of suspicious email sections.
- Numbered anomaly list in the analysis output.
- Optional AI summary with top red flags and recommendation.
- Stateless scan flow that does not retain analyzed email content on disk.
- Fallback deterministic explanation when AI is requested but no OpenAI API key is configured.
- Input size limits and simple in-memory rate limiting for API endpoints.

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Node/Next API routes
- OpenAI JavaScript SDK on the backend only

## File Structure

```text
.
|-- app
|   |-- api
|   |   |-- analyze/route.ts
|   |   `-- explain/route.ts
|   |-- globals.css
|   |-- icon.svg
|   |-- layout.tsx
|   `-- page.tsx
|-- components
|   |-- analyzer-dashboard.tsx
|   |-- highlighted-text.tsx
|   |-- results-panel.tsx
|   `-- score-ring.tsx
|-- lib
|   |-- openai.ts
|   |-- rate-limit.ts
|   |-- scoring.ts
|   |-- security.ts
|   |-- types.ts
|   `-- utils.ts
|-- sample_email.md
|-- .env.example
|-- next.config.ts
|-- package.json
|-- postcss.config.js
|-- tailwind.config.ts
`-- tsconfig.json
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

3. Add your OpenAI API key to `.env.local` if you want AI follow-up:

   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   OPENAI_MODEL=gpt-5-mini
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000`.

## Future Improvements

- Add attachment and QR-code detection.
- Add domain reputation and WHOIS age checks.
- Expand institution-aware matching for specific universities.
- Support multi-user authentication with privacy-safe workflows.
- Add exportable incident reports for campus IT teams.
- Add test coverage for scoring edge cases and API routes.
