const axios = require('axios');
const env = require('../config/env');
const constants = require('../config/constants');
const logger = require('../utils/logger');
const withRetry = require('../utils/retry');

/**
 * Stage 2: Find decision makers using Prospeo API
 * @param {string} companyDomain - Domain of the company to query
 * @returns {Promise<Array<{name: string, title: string, linkedin: string, domain: string}>>}
 */
async function findDecisionMakers(companyDomain) {
  logger.info(`Stage 2: Finding decision makers at '${companyDomain}'...`);

  // Dry Run / Mock Mode
  if (env.DRY_RUN) {
    logger.debug(`Running in DRY_RUN mode, returning mock decision makers for '${companyDomain}'.`);
    
    const cleanDomain = companyDomain.toLowerCase().replace(/www\./, '');
    
    // Provide specific realistic mocks
    if (cleanDomain.includes('anthropic.com')) {
      return [
        { name: 'Dario Amodei', title: 'CEO & Co-founder', linkedin: 'https://www.linkedin.com/in/darioamodei', domain: companyDomain },
        { name: 'Jared Kaplan', title: 'Co-founder & Chief Science Officer', linkedin: 'https://www.linkedin.com/in/jared-kaplan', domain: companyDomain },
        { name: 'Daniela Amodei', title: 'President & Co-founder', linkedin: 'https://www.linkedin.com/in/daniela-amodei', domain: companyDomain }
      ];
    }
    if (cleanDomain.includes('perplexity.ai')) {
      return [
        { name: 'Aravind Srinivas', title: 'CEO & Co-founder', linkedin: 'https://www.linkedin.com/in/aravindsrinivas', domain: companyDomain },
        { name: 'Denis Yarats', title: 'CTO & Co-founder', linkedin: 'https://www.linkedin.com/in/denisyarats', domain: companyDomain }
      ];
    }
    if (cleanDomain.includes('cohere.com')) {
      return [
        { name: 'Aidan Gomez', title: 'CEO & Co-founder', linkedin: 'https://www.linkedin.com/in/aidan-gomez', domain: companyDomain },
        { name: 'Ivan Zhang', title: 'Co-founder & Technology Lead', linkedin: 'https://www.linkedin.com/in/ivan-zhang', domain: companyDomain }
      ];
    }

    // Generic fallback mock
    const companyPrefix = cleanDomain.split('.')[0];
    const capitalizedPrefix = companyPrefix.charAt(0).toUpperCase() + companyPrefix.slice(1);
    
    return [
      {
        name: `Sarah ${capitalizedPrefix}son`,
        title: 'CEO & Founder',
        linkedin: `https://www.linkedin.com/in/sarah-${companyPrefix}-ceo`,
        domain: companyDomain
      },
      {
        name: `David Techman`,
        title: 'Chief Technology Officer',
        linkedin: `https://www.linkedin.com/in/david-techman-${companyPrefix}`,
        domain: companyDomain
      }
    ];
  }

  // Live Mode
  if (!env.PROSPEO_API_KEY) {
    throw new Error('PROSPEO_API_KEY is not defined in the environment config.');
  }

  const fnCall = async () => {
    return await axios.post(
      constants.PROSPEO_API_URL,
      { domain: companyDomain },
      {
        headers: {
          'X-KEY': env.PROSPEO_API_KEY,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      }
    );
  };

  try {
    const response = await withRetry(fnCall, constants.MAX_RETRIES, constants.INITIAL_RETRY_DELAY_MS);
    
    // Parse Prospeo response format: response.data.data.results
    let results = [];
    if (response.data && response.data.status === 'success' && response.data.data) {
      results = response.data.data.results || [];
    } else if (response.data && Array.isArray(response.data.results)) {
      results = response.data.results;
    }

    if (results.length === 0) {
      logger.warning(`Stage 2: No contacts found for company domain '${companyDomain}' via Prospeo.`);
      return [];
    }

    // Programmatically filter for targeted decision-maker roles
    const decisionMakers = results
      .map(contact => {
        const first = contact.first_name || '';
        const last = contact.last_name || '';
        const title = contact.job_title || contact.title || '';
        const linkedin = contact.linkedin_url || contact.linkedin || '';
        
        return {
          name: `${first} ${last}`.trim(),
          title: title,
          linkedin: linkedin,
          domain: companyDomain
        };
      })
      .filter(contact => {
        if (!contact.title) return false;
        const jobTitleLower = contact.title.toLowerCase();
        
        // Match against list of target decision maker titles
        return constants.DECISION_MAKER_TITLES.some(targetTitle => 
          jobTitleLower.includes(targetTitle)
        );
      });

    logger.success(`Stage 2: Found ${decisionMakers.length} decision makers at '${companyDomain}' (out of ${results.length} total contacts).`);
    
    // Log selected contacts
    decisionMakers.forEach(dm => {
      logger.debug(`  - Contact matched: ${dm.name} (${dm.title})`);
    });

    return decisionMakers;
  } catch (error) {
    logger.error(`Stage 2 failed for Prospeo lookup on domain '${companyDomain}'`, error);
    // Return empty array instead of failing the whole pipeline to ensure graceful execution
    return [];
  }
}

module.exports = {
  findDecisionMakers
};
