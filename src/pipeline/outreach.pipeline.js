const oceanService = require('../services/ocean.service');
const prospeoService = require('../services/prospeo.service');
const eazyreachService = require('../services/eazyreach.service');
const aiService = require('../services/ai.service');
const brevoService = require('../services/brevo.service');

const formatter = require('../utils/formatter');
const logger = require('../utils/logger');

/**
 * Main pipeline orchestration
 * @param {string} seedDomain - Input domain from the CLI
 * @returns {Promise<Object>} Statistics summary of the execution
 */
async function runOutreachPipeline(seedDomain) {
  logger.divider();
  logger.info(`Starting Vocallabs Outreach Pipeline for seed company: '${seedDomain}'`);
  
  const stats = {
    totalCompanies: 0,
    totalContacts: 0,
    totalEmailsSent: 0
  };

  try {
    // ==========================================
    // STAGE 1: Find Similar Companies
    // ==========================================
    const similarCompanies = await oceanService.findSimilarCompanies(seedDomain);
    
    formatter.divider();
    formatter.subheader('Similar Companies Found:');
    if (similarCompanies.length === 0) {
      console.log('  No similar companies found.');
      // Handle fallback: Use the seed domain itself as the only target company
      logger.warning('Pipeline fallback: Adding the seed company domain itself for outreach.');
      similarCompanies.push(seedDomain);
    }
    
    similarCompanies.forEach((domain, idx) => {
      formatter.listItem(domain, idx + 1);
    });
    
    stats.totalCompanies = similarCompanies.length;

    // ==========================================
    // STAGE 2: Find Decision Makers
    // ==========================================
    formatter.divider();
    formatter.subheader('Decision Makers:\n');
    
    const allContacts = [];
    
    for (const company of similarCompanies) {
      const companyName = company.replace(/\.[a-z]{2,}$/i, '');
      const formattedCompanyName = companyName.charAt(0).toUpperCase() + companyName.slice(1);
      
      console.log(`${formattedCompanyName}`);
      
      try {
        const dms = await prospeoService.findDecisionMakers(company);
        if (dms.length === 0) {
          console.log('  - No targeted decision makers found.');
        } else {
          dms.forEach(dm => {
            formatter.listItem(dm.name);
            allContacts.push(dm);
          });
        }
      } catch (err) {
        logger.error(`Error loading decision makers for '${company}'`, err);
        console.log('  - Error fetching decision makers.');
      }
      console.log(''); // Blank line between companies
    }
    
    stats.totalContacts = allContacts.length;

    if (allContacts.length === 0) {
      formatter.divider();
      logger.warning('No decision makers found across any lookalike companies. Pipeline completed with 0 contacts.');
      return stats;
    }

    // ==========================================
    // STAGE 3: Find Work Emails
    // ==========================================
    formatter.divider();
    formatter.subheader('Verified Emails:\n');
    
    const contactsWithEmails = [];
    
    for (const contact of allContacts) {
      try {
        const email = await eazyreachService.findVerifiedEmail(contact);
        if (email) {
          formatter.listItem(email);
          contactsWithEmails.push({
            ...contact,
            email: email
          });
        }
      } catch (err) {
        logger.error(`Error resolving email for '${contact.name}'`, err);
      }
    }
    
    if (contactsWithEmails.length === 0) {
      console.log('  No verified emails found.');
      formatter.divider();
      logger.warning('Zero verified emails resolved. Pipeline completed with 0 outreach emails sent.');
      return stats;
    }

    // ==========================================
    // STAGE 4: Generate Copy & Send Emails
    // ==========================================
    formatter.divider();
    formatter.subheader('Email Outreach Executions:\n');
    
    for (const target of contactsWithEmails) {
      try {
        // Generate copy using AI (or fallback template)
        const emailCopy = await aiService.generateOutreachEmail(target, seedDomain);
        
        // Send email via Brevo
        const sent = await brevoService.sendOutreachEmail(
          target.name,
          target.email,
          emailCopy.subject,
          emailCopy.body
        );
        
        if (sent) {
          stats.totalEmailsSent++;
        }
      } catch (err) {
        logger.error(`Error processing email outreach for '${target.name}'`, err);
      }
    }
    
    formatter.divider();
    formatter.successMsg('Outreach Campaign Processed Successfully!');
    console.log('');
    console.log(`Total Companies: ${stats.totalCompanies}`);
    console.log(`Total Contacts: ${stats.totalContacts}`);
    console.log(`Total Emails Sent: ${stats.totalEmailsSent}`);
    formatter.divider();
    
    return stats;

  } catch (error) {
    logger.error('Outreach pipeline failed during orchestration', error);
    throw error;
  }
}

module.exports = {
  runOutreachPipeline
};
