const axios = require('axios');
const env = require('../config/env');
const constants = require('../config/constants');
const logger = require('../utils/logger');
const withRetry = require('../utils/retry');

/**
 * Stage 1: Find similar companies using Ocean.io API
 * @param {string} seedDomain - The seed company domain (e.g., openai.com)
 * @returns {Promise<string[]>} List of similar company domains
 */
async function findSimilarCompanies(seedDomain) {
  logger.info(`Stage 1: Finding companies similar to '${seedDomain}'...`);

  // Dry Run / Mock Mode
  if (env.DRY_RUN) {
    logger.debug('Running in DRY_RUN mode, returning mock similar companies.');
    
    // Provide realistic mocks based on seed domain
    if (seedDomain.includes('openai.com')) {
      return ['anthropic.com', 'perplexity.ai', 'cohere.com'];
    }
    if (seedDomain.includes('stripe.com')) {
      return ['adyen.com', 'checkout.com', 'plaid.com'];
    }
    
    // Generic lookalike generator
    return [
      `lookalike-1-${seedDomain}`,
      `lookalike-2-${seedDomain}`,
      `lookalike-3-${seedDomain}`
    ];
  }

  // Live Mode
  if (!env.OCEAN_API_KEY) {
    throw new Error('OCEAN_API_KEY is not defined in the environment config.');
  }

  const fnCall = async () => {
    return await axios.post(
      constants.OCEAN_API_URL,
      {
        lookalikeDomains: [seedDomain],
        size: 5 // Fetch up to 5 similar companies
      },
      {
        headers: {
          'X-Api-Token': env.OCEAN_API_KEY,
          'Content-Type': 'application/json'
        },
        timeout: 10000 // 10s timeout
      }
    );
  };

  try {
    const response = await withRetry(fnCall, constants.MAX_RETRIES, constants.INITIAL_RETRY_DELAY_MS);
    
    // Support multiple common API formats to be extra resilient
    let results = [];
    if (response.data) {
      if (Array.isArray(response.data.results)) {
        results = response.data.results;
      } else if (Array.isArray(response.data.companies)) {
        results = response.data.companies;
      } else if (Array.isArray(response.data)) {
        results = response.data;
      }
    }

    const similarDomains = results
      .map(company => {
        if (typeof company === 'string') return company;
        return company.domain || company.website || company.domain_name;
      })
      .filter(Boolean);

    logger.success(`Stage 1: Found ${similarDomains.length} lookalike companies.`);
    return similarDomains.slice(0, 3); // Limit to top 3 lookalikes to conserve downstream credits
  } catch (error) {
    logger.error(`Stage 1 failed for Ocean.io lookup on '${seedDomain}'`, error);
    // If live API fails, throw error so pipeline can decide to halt or handle gracefully
    throw error;
  }
}

module.exports = {
  findSimilarCompanies
};
