const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const config = require('./src/config');
const { shuffleArray } = require('./src/utils');
const { runBot } = require('./src/bot');

async function main() {
    console.log("Starting Polldaddy voting project...");

    const proxyCsvPath = path.join(__dirname, config.PROXY_CSV_FILE);
    let allProxyConfigs = [];
    const availableProxyConfigs = [];

    try {
        console.log(`Reading proxies from ${config.PROXY_CSV_FILE}...`);
        await new Promise((resolve, reject) => {
            if (!fs.existsSync(proxyCsvPath)) {
                return reject(new Error(`Proxy CSV file not found at ${proxyCsvPath}`));
            }
            fs.createReadStream(proxyCsvPath)
                .pipe(csv())
                .on('data', (row) => {
                    allProxyConfigs.push({
                        // Prioritize .env config, fallback to CSV row if .env is null/empty
                        host: config.PROXY_HOST || row.host,
                        port: config.PROXY_PORT || row.port,
                        password: config.PROXY_PASSWORD || row.password,
                        
                        // Username always comes from the CSV
                        username: row.username
                    });
                })
                .on('end', () => {
                    console.log(`Loaded ${allProxyConfigs.length} proxy configurations.`);
                    shuffleArray(allProxyConfigs);
                    availableProxyConfigs.push(...allProxyConfigs);
                    resolve();
                })
                .on('error', (err) => {
                    reject(new Error(`Failed to parse CSV: ${err.message}`));
                });
        });

    } catch (err) {
        console.error(`Error loading proxies: ${err.message}`);
        console.error("Please ensure 'proxies.csv' exists and is correctly formatted with headers 'host,port,username,password'.");
        process.exit(1);
    }

    if (availableProxyConfigs.length === 0) {
        console.warn("No proxy configurations found in CSV. Please check the file.");
        return;
    }

    let activeBots = 0;
    let totalVotesCast = 0;
    let botCounter = 0;
    let successfulProxyUses = 0;
    let failedProxyUses = 0;

    console.log(`Attempting to run up to ${config.NUMBER_OF_BOTS} bots concurrently.`);

    const launchNewBot = async () => {
        if (availableProxyConfigs.length > 0 && activeBots < config.NUMBER_OF_BOTS) {
            const proxyToUse = availableProxyConfigs.shift();
            botCounter++;
            activeBots++;
            console.log(`Launching Bot ${botCounter} with proxy ${proxyToUse.host}:${proxyToUse.port}. Proxies remaining: ${availableProxyConfigs.length}`);

            runBot(proxyToUse, botCounter)
                .then(result => {
                    activeBots--;
                    if (result.status === 'completed') {
                        successfulProxyUses++;
                        totalVotesCast += result.votes;
                        console.log(`Bot ${result.botId} completed successfully with proxy ${result.proxy.host}:${result.proxy.port}. Total votes: ${totalVotesCast}`);
                    } else {
                        failedProxyUses++;
                        console.error(`Bot ${result.botId} failed with proxy ${result.proxy.host}:${result.proxy.port}. Reason: ${result.reason}`);
                    }
                    launchNewBot();
                })
                .catch(error => {
                    activeBots--;
                    failedProxyUses++;
                    console.error(`Unhandled error for bot ${botCounter}: ${error.message}`);
                    launchNewBot();
                });
        }
    };

    for (let i = 0; i < config.NUMBER_OF_BOTS; i++) {
        launchNewBot();
    }

    const monitorInterval = setInterval(() => {
        if (activeBots === 0 && availableProxyConfigs.length === 0) {
            console.log(`\nAll voting attempts finished.`);
            console.log(`Proxies successfully used: ${successfulProxyUses}`);
            console.log(`Proxies that failed: ${failedProxyUses}`);
            console.log(`Total votes cast: ${totalVotesCast}`);
            clearInterval(monitorInterval);
            console.log("Program finished.");
            process.exit(0);
        } else {
            console.log(`\n--- Current Status ---`);
            console.log(`Active Bots: ${activeBots}`);
            console.log(`Proxies Remaining in Pool: ${availableProxyConfigs.length}`);
            console.log(`Successful Proxy Uses: ${successfulProxyUses}`);
            console.log(`Failed Proxy Uses: ${failedProxyUses}`);
            console.log(`Total Votes Cast So Far: ${totalVotesCast}`);
            console.log(`----------------------\n`);
        }
    }, 10 * 1000);
}

main();
