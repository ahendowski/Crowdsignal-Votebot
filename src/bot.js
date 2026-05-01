const puppeteer = require('puppeteer');
const proxyChain = require('proxy-chain');
const { sleep } = require('./utils');
const config = require('./config');

async function runBot(proxyConfig, botId) {
    let browser;
    let anonymizedProxy;

    try {
        if (!proxyConfig || !proxyConfig.host || !proxyConfig.port || !proxyConfig.username || !proxyConfig.password) {
            console.error(`Bot ${botId}: Incomplete proxy configuration. Skipping.`);
            return { botId, status: 'failed', reason: 'incomplete_proxy_config', proxy: proxyConfig };
        }

        const authenticatedProxy = `http://${proxyConfig.username}:${proxyConfig.password}@${proxyConfig.host}:${proxyConfig.port}`;
        anonymizedProxy = await proxyChain.anonymizeProxy(authenticatedProxy);

        browser = await puppeteer.launch({
            headless: true,
            args: [
                `--proxy-server=${anonymizedProxy}`,
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-gpu',
                '--disable-dev-shm-usage',
                '--incognito'
            ],
            timeout: 60000
        });

        const page = await browser.newPage();
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36');
        page.setDefaultNavigationTimeout(60000);

        for (let i = 1; i <= config.VOTES_PER_PROXY; i++) {
            console.log(`Bot ${botId}: Proxy ${proxyConfig.host}:${proxyConfig.port} - Vote ${i}/${config.VOTES_PER_PROXY}.`);

            await page.goto(config.POLLING_URL, { waitUntil: 'networkidle2' });

            // 1. Select the button
            const voteOptionSelector = `input#PDI_answer${config.TARGET_VOTE_ID}`;
            await page.waitForSelector(voteOptionSelector, { timeout: 10000, visible: true });
            await page.click(voteOptionSelector);
            await sleep(config.ACTION_DELAY_MS);

            // 2. Press Vote button
            const voteButtonSelector = `#pd-vote-button${config.POLL_ID}`;
            await page.waitForSelector(voteButtonSelector, { timeout: 10000, visible: true });
            await page.click(voteButtonSelector);
            await sleep(config.ACTION_DELAY_MS);

            // 3. Navigate back
            await page.goBack();
            await sleep(config.ACTION_DELAY_MS);

            // 4. Click the Vote button again
            try {
                await page.waitForSelector(voteButtonSelector, { timeout: 5000, visible: true });
                await page.click(voteButtonSelector);
                await sleep(config.ACTION_DELAY_MS);
            } catch (clickError) {
                console.warn(`Bot ${botId}: Could not click vote button again (Vote ${i}): ${clickError.message}`);
            }
        }

        console.log(`Bot ${botId}: Completed ${config.VOTES_PER_PROXY} votes successfully with proxy ${proxyConfig.host}:${proxyConfig.port}.`);
        return { botId, status: 'completed', proxy: proxyConfig, votes: config.VOTES_PER_PROXY };

    } catch (error) {
        console.error(`Bot ${botId}: Error for proxy ${proxyConfig ? proxyConfig.host + ':' + proxyConfig.port : 'N/A'}: ${error.message}`);
        return { botId, status: 'failed', reason: error.message, proxy: proxyConfig };
    } finally {
        if (browser) {
            console.log(`Bot ${botId}: Closing browser.`);
            await browser.close();
        }
        if (anonymizedProxy) {
            console.log(`Bot ${botId}: Closing anonymized proxy.`);
            await proxyChain.closeAnonymizedProxy(anonymizedProxy, true);
        }
    }
}

module.exports = {
    runBot
};
