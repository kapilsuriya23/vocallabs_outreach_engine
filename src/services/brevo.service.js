const axios = require('axios');
const env = require('../config/env');
const constants = require('../config/constants');
const logger = require('../utils/logger');
const withRetry = require('../utils/retry');

/**
 * Stage 4: Send outreach email via Brevo API
 * @param {string} recipientName - Name of the recipient (e.g., Dario Amodei)
 * @param {string} recipientEmail - Verified email of the recipient (e.g., dario@anthropic.com)
 * @param {string} subject - The subject line
 * @param {string} body - The email message body
 * @returns {Promise<boolean>} True if sent successfully, false otherwise
 */
async function sendOutreachEmail(recipientName, recipientEmail, subject, body) {
  logger.info(`Stage 4: Sending email to '${recipientName}' <${recipientEmail}>...`);

  // Dry Run / Mock Mode
  if (env.DRY_RUN) {
    logger.debug(`Running in DRY_RUN mode, simulating email delivery to <${recipientEmail}>.`);
    logger.info(`[MOCK EMAIL SENT]`);
    logger.info(`  To: ${recipientName} <${recipientEmail}>`);
    logger.info(`  Subject: ${subject}`);
    logger.info(`  Body: \n${body.split('\n').map(line => '    ' + line).join('\n')}`);
    return true;
  }

  // Live Mode
  if (!env.BREVO_API_KEY) {
    throw new Error('BREVO_API_KEY is not defined in the environment config.');
  }

  const payload = {
    sender: {
      name: env.SENDER_NAME,
      email: env.SENDER_EMAIL
    },
    to: [
      {
        email: recipientEmail,
        name: recipientName
      }
    ],
    subject: subject,
    textContent: body
  };

  const fnCall = async () => {
    return await axios.post(
      constants.BREVO_API_URL,
      payload,
      {
        headers: {
          'api-key': env.BREVO_API_KEY,
          'Content-Type': 'application/json'
        },
        timeout: 10000 // 10s timeout
      }
    );
  };

  try {
    const response = await withRetry(fnCall, constants.MAX_RETRIES, constants.INITIAL_RETRY_DELAY_MS);
    
    // Brevo API returns a messageId in response.data on successful delivery
    if (response.status === 201 || (response.data && response.data.messageId)) {
      logger.success(`Stage 4: Email sent successfully to '${recipientName}' (MessageId: ${response.data.messageId || 'N/A'}).`);
      return true;
    } else {
      logger.warning(`Stage 4: Brevo returned status code ${response.status} but no messageId was present.`);
      return false;
    }
  } catch (error) {
    logger.error(`Stage 4 failed to send email to '${recipientName}' via Brevo`, error);
    // Return false so that statistics track the failure but the CLI continues gracefully
    return false;
  }
}

module.exports = {
  sendOutreachEmail
};
