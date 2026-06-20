const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(`Console Error: ${msg.text()}`);
      console.log(`[Browser Error]: ${msg.text()}`);
    }
  });

  page.on('pageerror', exception => {
    errors.push(`Uncaught Exception: ${exception.message}`);
    console.log(`[Uncaught Exception]: ${exception.message}`);
  });

  await page.goto('http://localhost:5173');

  // Attempt login
  await page.fill('input[type="text"]', 'testuser');
  await page.fill('input[type="password"]', 'p');
  await page.click('button:has-text("Authenticate")');

  // Wait 2 seconds for login to succeed
  await page.waitForTimeout(2000);

  // Click Dataset Generator tab
  console.log("Navigating to Dataset Generator...");
  try {
    await page.click('text=Dataset Generator');
  } catch(e) {
    console.log("Could not find Dataset Generator tab", e);
  }
  
  // Click Generate
  console.log("Clicking Initiate Generation...");
  try {
    await page.click('button:has-text("Initiate Generation")');
  } catch(e) {
    console.log("Could not find Generate button", e);
  }

  // Wait 3 seconds to see if error occurs
  await page.waitForTimeout(3000);

  console.log("=== FINAL ERRORS DETECTED ===");
  errors.forEach(e => console.log(e));
  
  await browser.close();
})();
