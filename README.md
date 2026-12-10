# Real Estate AI Concierge — Compass-inspired MVP

A standalone Next.js 15+ / TypeScript lead-intake portal. The interface uses an independent, Compass-inspired visual direction: restrained black-and-white styling, editorial serif headlines, generous whitespace, thin rules, and prominent property information. It is not an official Compass product and does not use Compass proprietary logos, fonts, or APIs.

## Requirements

- Node.js 20.9+
- npm
- Gemini API key
- Resend API key and a verified sender domain/address
- Agent notification email
- Optional Compass lead-ingestion email
- Cal.com booking URL

## Setup

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

- `GOOGLE_GENERATIVE_AI_API_KEY`
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`
- `AGENT_NOTIFICATION_EMAIL`
- `COMPASS_LEAD_INGESTION_EMAIL` (optional)
- `NEXT_PUBLIC_CAL_COM_BASE_URL`

Then run:

```bash
npm run dev
```

Open http://localhost:3000.

## Listing links

The page reads query parameters:

- `/?listing=nyc-condo-001` — pins that listing in the chat context.
- `/?intent=sell` — primes the seller greeting.
- Both can be combined.

Edit `data/knowledge_base.json` to replace sample agent information, listings, FAQs, and booking URL.

## Email and booking flow

`POST /api/leads` validates the payload with Zod, sends the agent's HTML lead brief and (if configured) the plain-text Compass ingestion email in parallel, and only then returns a prefilled Cal.com URL. The booking URL is not returned by the chat endpoint.

## Important implementation notes before production

1. **Use only verified listing data.** The included listings are illustrative sample records, not live listings. Replace them before deployment.
2. **Branding.** This is an independent Compass-inspired design, not an official Compass-branded application. Use only brand assets and fonts you are licensed to use.
3. **Rate limiting.** The supplied in-memory limiter is suitable only for a single-process MVP. Use a shared store (for example, managed Redis) before deploying multiple server instances.
4. **Tool-call UX.** The chat route exposes the qualification tools. If you want the assistant to open the modal directly from a generated tool call, wire the `useChat` tool-call callback supported by the exact AI SDK version installed, and validate all tool arguments again on the server. The visible “Skip chat & book” path already opens the form directly.
5. **Email partial failure.** `Promise.allSettled` reports the primary agent dispatch as authoritative. Inspect the `compassDispatch` response and operational logs for a secondary CRM-ingestion failure; retry handling should be added before production.
6. **Privacy and compliance.** Add a privacy notice, retention policy, consent language, CAPTCHA/bot protection, and jurisdiction-specific legal review before collecting real prospect information.
7. **Build verification.** Run `npm run typecheck` and `npm run build` after installing dependencies and setting environment variables. Third-party SDK versions can introduce type/API changes; resolve any version-specific errors against the installed SDK documentation.

## Project structure

```text
app/
  api/chat/route.ts
  api/leads/route.ts
  globals.css
  layout.tsx
  page.tsx
components/
  BookingConfirmation.tsx
  ChatInterface.tsx
  ListingContextBanner.tsx
  QualificationModal.tsx
data/
  knowledge_base.json
lib/
  email.ts
  knowledge-base.ts
  prompts.ts
  rate-limit.ts
  schemas/lead.ts
.env.example
```
