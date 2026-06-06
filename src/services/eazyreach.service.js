const axios = require('axios');
const env = require('../config/env');
const constants = require('../config/constants');
const logger = require('../utils/logger');
const withRetry = require('../utils/retry');

/**
 * Stage 3: Find verified work emails from LinkedIn URLs using Eazyreach API
 * @param {Object} contact - The decision maker contact details
 * @param {string} contact.name - Contact name (e.g., Dario Amodei)
 * @param {string} contact.title - Contact job title (e.g., CEO)
 * @param {string} contact.linkedin - LinkedIn URL
 * @param {string} contact.domain - Company domain name
 * @returns {Promise<string|null>} Verified work email address or null if not found
 */
async function findVerifiedEmail(contact) {
  logger.info(`Stage 3: Finding verified email for '${contact.name}' (${contact.domain})...`);

  // Dry Run / Mock Mode
  if (env.DRY_RUN) {
    logger.debug(`Running in DRY_RUN mode, returning mock email for '${contact.name}'.`);
    
    // Construct realistic mocks based on common names/domains
    const cleanName = contact.name.toLowerCase().replace(/[^a-z]/g, '');
    const cleanDomain = contact.domain.toLowerCase().replace(/www\./, '');
    
    if (contact.name.includes('Dario Amodei')) {
      return 'dario@anthropic.com';
    }
    if (contact.name.includes('Aravind Srinivas')) {
      return 'aravind@perplexity.ai';
    }
    if (contact.name.includes('Aidan Gomez')) {
      return 'aidan@cohere.com';
    }

    // Default formatting rules: firstname@domain or firstlast@domain
    const nameParts = contact.name.toLowerCase().split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts[1] || '';
    
    // Return mock verified email
    return `${firstName}@${cleanDomain}`;
  }

  // Live Mode
  if (!contact.linkedin) {
    logger.warning(`Stage 3: Skipping email lookup for '${contact.name}' - LinkedIn URL is missing.`);
    return null;
  }

  if (!env.EAZYREACH_API_KEY) {
    throw new Error('EAZYREACH_API_KEY is not defined in the environment config.');
  }

  const fnCall = async () => {
    return await axios.post(
      constants.EAZYREACH_API_URL,
      {
        linkedin_url: contact.linkedin,
        first_name: contact.name.split(' ')[0],
        last_name: contact.name.split(' ').slice(1).join(' '),
        domain: contact.domain
      },
      {
        headers: {
          'X-API-KEY': env.EAZYREACH_API_KEY,
          'Content-Type': 'application/json'
        },
        timeout: 12000 // 12s timeout
      }
    );
  };

  try {
    const response = await withRetry(fnCall, constants.MAX_RETRIES, constants.INITIAL_RETRY_DELAY_MS);
    
    // Parse response data. Expecting fields like "email" and a verification status
    let email = null;
    let isVerified = false;

    if (response.data) {
      email = response.data.email || response.data.work_email || (response.data.data && response.data.data.email);
      
      const status = String(
        response.data.status || 
        response.data.verification_status || 
        (response.data.data && response.data.data.status) || 
        ''
      ).toLowerCase();
      
      const isDeliverable = response.data.deliverable || response.data.verified || (response.data.data && response.data.data.verified);

      // We only accept verified work emails
      isVerified = status === 'verified' || status === 'deliverable' || isDeliverable === true;
    }

    if (email && isVerified) {
      logger.success(`Stage 3: Successfully resolved verified email '${email}' for '${contact.name}'.`);
      return email;
    } else if (email) {
      logger.warning(`Stage 3: Found email '${email}' for '${contact.name}' but verification status was not 'verified' (Status: ${response.data.status || 'unknown'}). Skipping.`);
      return null;
    } else {
      logger.warning(`Stage 3: No verified email resolved for '${contact.name}'.`);
      return null;
    }
  } catch (error) {
    logger.error(`Stage 3 failed to find email for '${contact.name}' via Eazyreach`, error);
    // Return null so the pipeline skips this contact gracefully and continues with others
    return null;
  }
}

module.exports = {
  findVerifiedEmail
};
