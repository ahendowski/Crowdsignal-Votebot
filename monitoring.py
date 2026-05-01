import asyncio
import os
import smtplib
from email.mime.text import MIMEText
from playwright.async_api import async_playwright
from datetime import datetime
from dotenv import load_dotenv

# Load environment variables from .env
load_dotenv()

# --- CONFIGURATION ---
URL = os.getenv("POLLING_URL")
TARGETS_STR = os.getenv("MONITOR_TARGETS", "")
TARGETS = [name.strip() for name in TARGETS_STR.split(",") if name.strip()]
EMAIL_SENDER = os.getenv("EMAIL_SENDER")
EMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD")
RECEIVERS_STR = os.getenv("EMAIL_RECEIVERS", "")
EMAIL_RECEIVERS = [email.strip() for email in RECEIVERS_STR.split(",") if email.strip()]
STALL_THRESHOLD = int(os.getenv("STALL_THRESHOLD", 3))

# State tracking
previous_votes = {name: 0 for name in TARGETS}
no_change_counter = 0

def send_email(subject, body):
    msg = MIMEText(body)
    msg['Subject'] = subject
    msg['From'] = EMAIL_SENDER
    msg['To'] = ", ".join(EMAIL_RECEIVERS)

    try:
        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as server:
            server.login(EMAIL_SENDER, EMAIL_PASSWORD)
            server.sendmail(EMAIL_SENDER, EMAIL_RECEIVERS, msg.as_string())
        print(f"[{datetime.now()}] Email sent: {subject}")
    except Exception as e:
        print(f"Error sending email: {e}")

async def monitor_votes():
    global no_change_counter, previous_votes
    
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        
        while True:
            try:
                await page.goto(URL, wait_until="networkidle")
                # Wait for elements containing the target names/votes
                current_votes = {}
                changed = False

                for name in TARGETS:
                    # Adjust the selector based on the specific site structure
                    element = await page.get_by_text(name).locator("xpath=..").inner_text()
                    # Logic to parse the number from the text (e.g., "Juju Hernandez: 1,200")
                    count = int(''.join(filter(str.isdigit, element)))
                    current_votes[name] = count

                    if count > previous_votes[name]:
                        diff = count - previous_votes[name]
                        print(f"[{datetime.now()}] {name} +{diff} (Total: {count})")
                        changed = True

                if not changed:
                    no_change_counter += 1
                else:
                    no_change_counter = 0
                    previous_votes = current_votes.copy()

                # Trigger: Voting has stalled
                if no_change_counter >= STALL_THRESHOLD:
                    send_email("Voting Stalled", f"No changes detected in {STALL_THRESHOLD} refreshes. Final counts: {current_votes}")
                    no_change_counter = 0 # Reset or break depending on preference

                await asyncio.sleep(60) # Wait 1 minute before next scrape

            except Exception as e:
                print(f"Scrape error: {e}")
                await asyncio.sleep(10)

if __name__ == "__main__":
    asyncio.run(monitor_votes())