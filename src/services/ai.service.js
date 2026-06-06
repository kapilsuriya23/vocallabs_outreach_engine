const axios = require('axios');
const env = require('../config/env');
const constants = require('../config/constants');
const logger = require('../utils/logger');
const promptBuilder = require('../prompts/coldEmailPrompt');
const withRetry = require('../utils/retry');

/**
 * Generates local fallback email copy if OpenAI API fails or is disabled
 */
function getLocalFallbackTemplate(contact, senderName, seedCompany) {
  const companyName = contact.domain.replace(/\.[a-z]{2,}$/i, '');
  const formattedCompanyName = companyName.charAt(0).toUpperCase() + companyName.slice(1);
  
  const seedName = seedCompany.replace(/\.[a-z]{2,}$/i, '');
  const formattedSeedName = seedName.charAt(0).toUpperCase() + seedName.slice(1);
  
  const firstName = contact.name.split(' ')[0];

  const subject = `Automating customer support for ${formattedCompanyName}`;
  const body = `Hi ${firstName},\n\nI noticed ${formattedCompanyName} is growing rapidly in the AI space.\n\nSince you lead operations as ${contact.title}, I wanted to reach out. We help organizations similar to ${formattedSeedName} automate customer service workflows using custom voice agents—cutting support resolution times by 60%.\n\nWould you be open to a brief 10-minute demo next week to see if this could help scale operations at ${formattedCompanyName}?\n\nRegards,\n${senderName}`;

  return { subject, body };
}

/**
 * Generates personalized cold email copy using OpenAI or a local template fallback
 * @param {Object} contact - The decision maker contact details
 * @param {string} seedCompany - The original domain entered by the user
 * @returns {Promise<{subject: string, body: string}>}
 */
async function generateOutreachEmail(contact, seedCompany) {
  logger.info(`Generating personalized email copy for '${contact.name}' at '${contact.domain}'...`);

  // Dry Run / Missing Key -> Fallback to template
  if (env.DRY_RUN || !env.OPENAI_API_KEY) {
    logger.debug('Using high-quality local copy template (Dry Run or missing OpenAI key).');
    return getLocalFallbackTemplate(contact, env.SENDER_NAME, seedCompany);
  }

  // Live Mode with OpenAI
  const prompt = promptBuilder.createPrompt(contact, env.SENDER_NAME, seedCompany);

  const fnCall = async () => {
    return await axios.post(
      constants.OPENAI_API_URL,
      {
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a professional B2B copywriter. You respond strictly with valid JSON conforming to the requested schema. No markdown formatting.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 300
      },
      {
        headers: {
          'Authorization': `Bearer ${env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 15000 // 15s timeout
      }
    );
  };

  try {
    const response = await withRetry(fnCall, constants.MAX_RETRIES, constants.INITIAL_RETRY_DELAY_MS);
    
    if (response.data && response.data.choices && response.data.choices[0]) {
      const content = response.data.choices[0].message.content.trim();
      
      // Clean any potential markdown wrapping (just in case LLM ignored rules)
      const jsonString = content.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
      
      const emailData = JSON.parse(jsonString);
      if (emailData.subject && emailData.body) {
        logger.success('Personalized email copy successfully generated via OpenAI.');
        return {
          subject: emailData.subject,
          body: emailData.body
        };
      }
    }
    
    throw new Error('OpenAI returned invalid or empty choice format.');
  } catch (error) {
    logger.warning(`Failed to generate email copy via OpenAI, falling back to local template. Details: ${error.message}`);
    return getLocalFallbackTemplate(contact, env.SENDER_NAME, seedCompany);
  }
}

module.exports = {
  generateOutreachEmail
};
