/**
 * Validator utilities
 */
module.exports = {
  /**
   * Validates if a string is a properly formatted domain name.
   * @param {string} domain - Domain string to validate
   * @returns {boolean}
   */
  isValidDomain: (domain) => {
    if (!domain || typeof domain !== 'string') return false;
    
    // Standard domain validation regex (handles subdomains and TLDs)
    const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9](?:\.[a-zA-Z]{2,})+$/;
    return domainRegex.test(domain.trim());
  },
  
  /**
   * Normalizes a URL/domain input, removing protocol (http, https), www prefix, and any path.
   * E.g. "https://www.openai.com/about" becomes "openai.com"
   * @param {string} input - Input string
   * @returns {string} Clean normalized domain
   */
  normalizeDomain: (input) => {
    if (!input || typeof input !== 'string') return '';
    
    let clean = input.trim().toLowerCase();
    
    // Remove protocol (http:// or https://)
    clean = clean.replace(/^(?:https?:\/\/)?(?:www\.)?/, '');
    
    // Split by slash to remove paths, queries, or fragments
    clean = clean.split('/')[0];
    
    // Split by colon to remove port numbers if any
    clean = clean.split(':')[0];
    
    return clean;
  }
};
