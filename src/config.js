require('dotenv').config();

module.exports = {
    // Poll-Specific Data (Must be provided in .env)
    POLLING_URL: process.env.POLLING_URL || null,
    TARGET_VOTE_ID: process.env.TARGET_VOTE_ID || null,
    POLL_ID: process.env.POLL_ID || (process.env.POLLING_URL ? process.env.POLLING_URL.split('/poll/')[1]?.split('/')[0]?.split('?')[0] : null),

    // System Settings (Sensible numeric fallbacks)
    PROXY_CSV_FILE: process.env.PROXY_CSV_FILE || 'proxies.csv',
    PROXY_HOST: process.env.PROXY_HOST || null,
    PROXY_PORT: process.env.PROXY_PORT || null,
    PROXY_PASSWORD: process.env.PROXY_PASSWORD || null,
    NUMBER_OF_BOTS: parseInt(process.env.NUMBER_OF_BOTS) || 1,
    VOTES_PER_PROXY: parseInt(process.env.VOTES_PER_PROXY) || 25,
    ACTION_DELAY_MS: parseInt(process.env.ACTION_DELAY_MS) || 200,
};