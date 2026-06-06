/**
 * Builder for cold email generation prompts
 */
module.exports = {
  createPrompt: (contact, senderName, seedCompany) => {
    // Clean company name from domain (e.g., "anthropic.com" -> "Anthropic")
    const companyName = contact.domain.replace(/\.[a-z]{2,}$/i, '');
    const formattedCompanyName = companyName.charAt(0).toUpperCase() + companyName.slice(1);
    
    const seedName = seedCompany.replace(/\.[a-z]{2,}$/i, '');
    const formattedSeedName = seedName.charAt(0).toUpperCase() + seedName.slice(1);

    return `You are a professional B2B cold email copywriter. Write a highly personalized, short, and engaging outreach email.
We are reaching out to them because their company (${formattedCompanyName}) was identified as a lookalike to ${formattedSeedName}.

Recipient Details:
- Name: ${contact.name}
- Job Title: ${contact.title}
- Company: ${formattedCompanyName}

Sender Info:
- Name: ${senderName}
- Solution: Vocal Labs (AI-powered customer support and cold outreach voice agents that automate customer pipelines, saving 50% on operational costs).

Guidelines:
1. Subject line: Short, engaging, and professional (under 6 words). E.g., "Automating support for ${formattedCompanyName}" or similar.
2. Email Body: Keep it under 100 words. Short paragraphs (1-2 sentences each).
3. Hook: Reference their role as ${contact.title} at ${formattedCompanyName} and hook into their industry momentum.
4. Value: Explain how Vocal Labs helps companies similar to ${formattedSeedName} automate support operations seamlessly.
5. Call to Action: Low friction (e.g., "Would you be open to a quick 10-minute demo next Tuesday?").
6. Avoid generic spam words like "guarantee", "risk-free", or "revolutionize".

Response Format:
You MUST output a valid raw JSON object and absolutely nothing else. Do not wrap the JSON in markdown code fences (\`\`\`json).
JSON Structure:
{
  "subject": "Subject line goes here",
  "body": "Hi Recipient,\\n\\nFirst paragraph here.\\n\\nSecond paragraph here.\\n\\nRegards,\\n${senderName}"
}`;
  }
};
