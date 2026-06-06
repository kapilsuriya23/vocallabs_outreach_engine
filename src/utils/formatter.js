const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  underline: '\x1b[4m',
  
  black: '\x1b[30m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m'
};

module.exports = {
  colors,
  
  header: (title) => {
    console.log(`\n${colors.bright}${colors.cyan}=== ${title.toUpperCase()} ===${colors.reset}\n`);
  },
  
  subheader: (title) => {
    console.log(`${colors.bright}${colors.white}${title}${colors.reset}`);
  },
  
  listItem: (text, num = null) => {
    const prefix = num !== null ? `${num}. ` : '- ';
    console.log(`  ${colors.green}${prefix}${colors.reset}${text}`);
  },
  
  divider: () => {
    console.log(`\n${colors.dim}------------------------------------------------${colors.reset}\n`);
  },
  
  successMsg: (msg) => {
    console.log(`${colors.bright}${colors.green}✔ ${msg}${colors.reset}`);
  },
  
  errorMsg: (msg) => {
    console.log(`${colors.bright}${colors.red}✘ ${msg}${colors.reset}`);
  },
  
  highlight: (text) => {
    return `${colors.bright}${colors.yellow}${text}${colors.reset}`;
  }
};
