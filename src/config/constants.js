/**
 * Configuration constants for the Outreach Engine
 */
module.exports = {
  // Target job titles for Stage 2 (Decision Makers)
  DECISION_MAKER_TITLES: [
    'ceo',
    'founder',
    'cto',
    'vp engineering',
    'vp of engineering',
    'head of product',
    'director of engineering',
    'co-founder',
    'chief technology officer',
    'chief executive officer'
  ],

  // Base API endpoints
  OCEAN_API_URL: 'https://api.ocean.io/v3/search/companies',
  PROSPEO_API_URL: 'https://api.prospeo.io/domain-search',
  EAZYREACH_API_URL: 'https://api.eazyreach.app/v1/enrich',
  BREVO_API_URL: 'https://api.brevo.com/v3/smtp/email',
  OPENAI_API_URL: 'https://api.openai.com/v1/chat/completions',

  // Retry configuration
  MAX_RETRIES: 3,
  INITIAL_RETRY_DELAY_MS: 1000,

  // Fallback defaults
  DEFAULT_SENDER_NAME: 'Kapil',
  DEFAULT_SENDER_EMAIL: 'kapil@yourdomain.com'
};
