const logger = require('./logger');

/**
 * Retries a function with exponential backoff on failure.
 * @param {Function} fn - Async function to run (must return a Promise)
 * @param {number} maxRetries - Maximum retry attempts
 * @param {number} delayMs - Initial delay in milliseconds
 * @returns {Promise<any>}
 */
async function withRetry(fn, maxRetries = 3, delayMs = 1000) {
  let attempt = 0;
  
  while (true) {
    try {
      return await fn();
    } catch (error) {
      attempt++;
      
      const isRateLimit = error.response && error.response.status === 429;
      const isServerError = error.response && error.response.status >= 500;
      const isNetworkError = !error.response; // e.g. DNS failure or connection drop
      
      const isTransient = isRateLimit || isServerError || isNetworkError;
      
      if (attempt > maxRetries || !isTransient) {
        throw error;
      }
      
      // Calculate delay with exponential backoff
      let currentDelay = delayMs * Math.pow(2, attempt - 1);
      
      // If server provides a Retry-After header, respect it (convert seconds to ms)
      if (isRateLimit && error.response.headers && error.response.headers['retry-after']) {
        const retryAfter = parseInt(error.response.headers['retry-after'], 10);
        if (!isNaN(retryAfter)) {
          // Retry-After can be in seconds or a date string. If it's a number, assume seconds.
          currentDelay = retryAfter * 1000;
        }
      }
      
      const statusMsg = error.response ? `HTTP ${error.response.status}` : 'Network issue';
      logger.warning(`Attempt ${attempt} failed (${statusMsg}). Retrying in ${currentDelay}ms...`);
      
      await new Promise(resolve => setTimeout(resolve, currentDelay));
    }
  }
}

module.exports = withRetry;
