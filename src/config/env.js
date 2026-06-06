const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from .env relative to the project root
dotenv.config({ path: path.join(__dirname, '../../.env') });

const config = {
  DRY_RUN: process.env.DRY_RUN === 'true',
  
  OCEAN_API_KEY: process.env.OCEAN_API_KEY || '',
  PROSPEO_API_KEY: process.env.PROSPEO_API_KEY || '',
  EAZYREACH_API_KEY: process.env.EAZYREACH_API_KEY || '',
  BREVO_API_KEY: process.env.BREVO_API_KEY || '',
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  
  SENDER_NAME: process.env.SENDER_NAME || 'Kapil',
  SENDER_EMAIL: process.env.SENDER_EMAIL || 'kapil@yourdomain.com'
};

// If not dry run, check what keys are missing
if (!config.DRY_RUN) {
  const missingKeys = [];
  if (!config.OCEAN_API_KEY) missingKeys.push('OCEAN_API_KEY');
  if (!config.PROSPEO_API_KEY) missingKeys.push('PROSPEO_API_KEY');
  if (!config.EAZYREACH_API_KEY) missingKeys.push('EAZYREACH_API_KEY');
  if (!config.BREVO_API_KEY) missingKeys.push('BREVO_API_KEY');
  
  if (missingKeys.length > 0) {
    console.warn(`\x1b[33m[WARNING] Missing critical live API keys in .env: ${missingKeys.join(', ')}.\nRunning in live mode without these keys will cause pipeline failures when calls are executed.\x1b[0m\n`);
  }
}

module.exports = config;
