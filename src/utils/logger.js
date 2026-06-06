const fs = require('fs');
const path = require('path');

const LOGS_DIR = path.join(__dirname, '../../logs');
const LOG_FILE = path.join(LOGS_DIR, 'outreach.log');

// Ensure directory exists
if (!fs.existsSync(LOGS_DIR)) {
  fs.mkdirSync(LOGS_DIR, { recursive: true });
}

const colors = {
  reset: '\x1b[0m',
  info: '\x1b[36m',    // Cyan
  success: '\x1b[32m', // Green
  warning: '\x1b[33m', // Yellow
  error: '\x1b[31m',   // Red
  debug: '\x1b[90m',   // Grey
  bold: '\x1b[1m'
};

function writeLog(level, message, meta = null) {
  const timestamp = new Date().toISOString();
  const logMsg = `[${timestamp}] [${level.toUpperCase()}] ${message}${meta ? ' | ' + JSON.stringify(meta) : ''}\n`;
  
  try {
    fs.appendFileSync(LOG_FILE, logMsg);
  } catch (err) {
    // If log file writing fails, gracefully ignore to prevent CLI crashing
  }
}

module.exports = {
  info: (msg, meta) => {
    writeLog('info', msg, meta);
    console.log(`${colors.info}${colors.bold}[INFO]${colors.reset} ${msg}`);
  },
  success: (msg, meta) => {
    writeLog('success', msg, meta);
    console.log(`${colors.success}${colors.bold}[SUCCESS]${colors.reset} ${msg}`);
  },
  warning: (msg, meta) => {
    writeLog('warning', msg, meta);
    console.warn(`${colors.warning}${colors.bold}[WARNING]${colors.reset} ${msg}`);
  },
  error: (msg, error, meta) => {
    const errorDetails = error instanceof Error ? { message: error.message, stack: error.stack } : error;
    writeLog('error', msg, { error: errorDetails, ...meta });
    console.error(`${colors.error}${colors.bold}[ERROR]${colors.reset} ${msg}`);
    if (error) {
      const errMsg = error.message || String(error);
      console.error(`${colors.error}  -> ${errMsg}${colors.reset}`);
    }
  },
  debug: (msg, meta) => {
    writeLog('debug', msg, meta);
    if (process.env.DEBUG === 'true' || process.env.DRY_RUN === 'true') {
      console.log(`${colors.debug}[DEBUG] ${msg}${colors.reset}`);
    }
  },
  divider: () => {
    console.log(`${colors.bold}------------------------------------------------${colors.reset}`);
  }
};
