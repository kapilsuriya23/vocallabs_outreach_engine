const env = require('./config/env');
const cli = require('./cli/input');
const validator = require('./utils/validator');
const pipeline = require('./pipeline/outreach.pipeline');
const logger = require('./utils/logger');
const formatter = require('./utils/formatter');

async function main() {
  const args = process.argv.slice(2);
  
  // Check if --live flag is passed to run real API calls
  if (args.includes('--live')) {
    env.DRY_RUN = false;
    const idx = args.indexOf('--live');
    args.splice(idx, 1);
  }
  
  let domainInput = args[0];
  
  console.log(`\n${formatter.colors.bright}${formatter.colors.magenta}=======================================`);
  console.log(`*    VOCALLABS OUTREACH ENGINE CLI    *`);
  console.log(`=======================================${formatter.colors.reset}`);
  console.log(`Pipeline Mode: ${env.DRY_RUN ? formatter.highlight('DRY_RUN / SIMULATED') : formatter.colors.bright + formatter.colors.red + 'LIVE OUTBOUND'}${formatter.colors.reset}`);
  console.log(`Log File: C:\\Users\\kapil\\.gemini\\antigravity-ide\\scratch\\vocallabs-outreach-engine\\logs\\outreach.log`);
  console.log(`---------------------------------------`);

  if (!domainInput) {
    domainInput = await cli.askQuestion('Enter company domain (e.g. openai.com): ');
  }
  
  if (!domainInput) {
    logger.error('No company domain provided. Exiting.');
    process.exit(1);
  }
  
  const normalizedDomain = validator.normalizeDomain(domainInput);
  
  if (!validator.isValidDomain(normalizedDomain)) {
    logger.error(`Invalid domain format: '${domainInput}'. Expected formats like 'openai.com' or 'stripe.com'.`);
    process.exit(1);
  }
  
  try {
    await pipeline.runOutreachPipeline(normalizedDomain);
    process.exit(0);
  } catch (error) {
    logger.error('Fatal error occurred in outreach engine execution', error);
    process.exit(1);
  }
}

// Handle unhandled exceptions so process exits cleanly
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection', reason);
  process.exit(1);
});

main();
