# Vocallabs Outreach Engine

A fully automated Command Line Interface (CLI) application in Node.js designed to identify lookalike companies, discover key decision-makers, resolve verified B2B email addresses, and run automated cold outreach sequences.

---

## Complete Pipeline Flow

```
User Input (Domain)
       ↓
Stage 1: Ocean.io API
Find similar company domains
       ↓
Stage 2: Prospeo API
Find decision makers (CEO, CTO, Founder, etc.) and LinkedIn profiles
       ↓
Stage 3: Eazyreach API
Enrich and resolve verified work emails
       ↓
Stage 4: Brevo API (SMTP)
Generate personalized copy (OpenAI/Template) & Send outreach emails automatically
```

---

## Installation & Setup

### 1. Prerequisites
Ensure you have **Node.js** (v16+) installed.

### 2. Install Dependencies
Run the following command from the project root:
```bash
npm install
```

### 3. Setup Environment Variables
Configure the API keys in the `.env` file (copied from the root folder):
```env
# API Keys (Stage 1-4)
OCEAN_API_KEY=your_ocean_api_key
PROSPEO_API_KEY=your_prospeo_api_key
EAZYREACH_API_KEY=your_eazyreach_api_key
BREVO_API_KEY=your_brevo_api_key
OPENAI_API_KEY=your_openai_api_key

# Sender Configuration
SENDER_NAME=Kapil
SENDER_EMAIL=kapil@yourdomain.com

# Pipeline Settings (Set to true to run mock/simulated pipeline without API credits)
DRY_RUN=true
```

---

## Execution Guide

You can run the engine in two modes:

### A. Dry-Run / Mock Mode (Recommended for testing and interviews)
Make sure `DRY_RUN=true` is set in `.env` (or pass nothing, it defaults to dry-run if keys are missing).
Run:
```bash
node src/app.js openai.com
```
*No actual API credits will be spent, and no emails will be sent. The program returns realistic mock results representing a successful execution.*

### B. Live Mode
Make sure `DRY_RUN=false` is set in `.env` and all API keys are populated.
Run:
```bash
node src/app.js openai.com --live
```
*This will execute real API calls to Ocean.io, Prospeo, Eazyreach, OpenAI, and Brevo.*

---

## Interview Cheat Sheet: API Integration Details

Be prepared to answer the following questions during the interview:

### 1. How did you authenticate?
*   **Ocean.io:** Passed via custom header `X-Api-Token: <Token>` to `https://api.ocean.io/v3/search/companies`.
*   **Prospeo:** Passed via custom header `X-KEY: <Key>` to `https://api.prospeo.io/domain-search`.
*   **Eazyreach:** Passed via custom header `X-API-KEY: <Key>` to `https://api.eazyreach.app/v1/enrich`.
*   **Brevo:** Passed via custom header `api-key: <Key>` to `https://api.brevo.com/v3/smtp/email`.
*   **OpenAI:** Passed via `Authorization: Bearer <Key>` header to `https://api.openai.com/v1/chat/completions`.

### 2. How did you handle rate limits?
*   We built a custom exponential backoff wrapper in [retry.js](file:///C:/Users/kapil/.gemini/antigravity-ide/scratch/vocallabs-outreach-engine/src/utils/retry.js) that wraps all API actions.
*   If a request fails with an **HTTP 429 (Too Many Requests)** status code, the wrapper parses the `Retry-After` header if provided by the service and delays the next request accordingly.
*   If no `Retry-After` header is present, it uses exponential backoff: `delay = initialDelay * 2^(attempt - 1)`.

### 3. How did you handle errors and edge cases?
*   **No lookalikes found:** The pipeline prints a warning and falls back to running the outreach sequence directly on the **seed company** itself.
*   **Decision-maker title filtering:** Prospeo returns all contacts; our code filters them in-memory against a list of targeted executive roles (`CEO`, `Founder`, `CTO`, `VP Engineering`, `Head of Product`).
*   **No emails found:** Eazyreach checks verification status. If no email is returned or if it is unverified, the lead is skipped and the pipeline continues with other decision makers.
*   **AI Quota Exceeded / Error:** If the OpenAI API key is missing or fails (due to credit issues), the system automatically defaults to a highly personalized local template so that outreach emails are still sent.
*   **Persistence:** Detailed execution flows, error stack traces, and API statistics are logged to `logs/outreach.log` for debugging.
