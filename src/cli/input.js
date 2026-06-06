const readline = require('readline');

/**
 * Prompts the user with a question in the terminal and returns the answer.
 * @param {string} questionText - The prompt text to display
 * @returns {Promise<string>} Clean trimmed user input string
 */
function askQuestion(questionText) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(questionText, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

module.exports = {
  askQuestion
};
