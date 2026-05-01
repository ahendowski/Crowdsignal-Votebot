# Autoscaling Crowdsignal Votebot

A modular, concurrent voting bot for Crowdsignal (formerly Polldaddy) polls. This project uses Puppeteer to simulate real browser behavior and supports automated proxy rotation to handle high-volume voting tasks safely.

## Key Features

- **Concurrent Bots:** Run multiple browser instances in parallel to speed up voting.
- **Smart Proxy Rotation:** Uses `proxy-chain` to anonymize and rotate proxies.
- **Hybrid Config:** Centralize shared proxy credentials in `.env` or define unique ones per-row in `proxies.csv`.
- **Live Monitoring:** Includes a Python-based monitor to track poll results and alert you via email if voting stalls.

## Setup

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v16+)
- [Python 3.10+](https://www.python.org/) (for the monitoring script)

### 2. Install Dependencies
```bash
# Install Node dependencies
npm install

# Install Python dependencies
pip install -r requirements.txt
```

### 3. Configuration
Copy `.env.example` to `.env` and fill in your poll details.

```bash
cp .env.example .env
```

**Proxy Logic:**
You have two ways to handle proxies:
1. **The Easy Way:** If you use a provider like BrightData where the `host`, `port`, and `password` are the same for every connection, put them in your `.env`. Then, just list your unique `username`s in `proxies.csv`.
2. **The Custom Way:** If you have a list of totally different proxies, leave the proxy fields in `.env` blank and put everything (host, port, user, pass) into `proxies.csv`.

### 4. The Proxy List
Create a `proxies.csv` in the root directory:
```csv
host,port,username,password
,,user_01,
,,user_02,
```

## Usage

### Start the Voting Bot
```bash
node index.js
```

### Start the Monitor
The monitor watches the poll results and sends an email if the vote count hasn't moved for a specified amount of time.
```bash
python monitoring.py
```

## Technical Details
- **Browser:** Headless Puppeteer with custom delays to mimic human interaction.
- **Proxy Handling:** Every bot instance gets its own anonymized tunnel via `proxy-chain`.
- **Monitoring:** Scrapes result pages using Playwright and sends notifications via SMTP.

---
*Disclaimer: This tool was built for use in a specific contest where automated voting was permitted. It is intended for educational or personal use only.  Always respect the Terms of Service of the platforms you interact with, the author is not responsible for any misuse of this code.*