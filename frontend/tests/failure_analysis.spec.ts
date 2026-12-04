import { test, expect } from '@playwright/test';

// All 41 Test Cases synchronized directly from Backend/run_failure_analysis.ts
const testCases = [
  { query: "niagara falls", expectedCategory: "PLACE", expectedSubcategory: "1B" },
  { query: "galaxy", expectedCategory: "PLACE", expectedSubcategory: "1E" },
  { query: "marvel cinematic universe", expectedCategory: "MEDIA", expectedSubcategory: "3B" },
  { query: "pokemon", expectedCategory: "MEDIA", expectedSubcategory: "3E" },
  { query: "currency", expectedCategory: "ASSETS", expectedSubcategory: "4A" },
  { query: "gothic", expectedCategory: "ERA", expectedSubcategory: "7A/3E" },
  { query: "philosophy", expectedCategory: "ACADEMIA", expectedSubcategory: "8A" },
  { query: "artisan", expectedCategory: "PROFESSION", expectedSubcategory: "9A" },
  { query: "Peloton", expectedCategory: "BRAND", expectedSubcategory: "2E" },
  { query: "Dead or Alive", expectedCategory: "MEDIA", expectedSubcategory: "3B/3C/3E" },
  { query: "Grunge", expectedCategory: "PURSUIT", expectedSubcategory: "11L/7E" },
  { query: "penguin books", expectedCategory: "MEDIA", expectedSubcategory: "3A/2J/2D" },
  { query: "natural resources", expectedCategory: "ASSETS", expectedSubcategory: "4C" },
  { query: "grain futures", expectedCategory: "ASSETS", expectedSubcategory: "4C/4A" },
  { query: "bauhaus", expectedCategory: "ERA", expectedSubcategory: "7A" },
  { query: "empire", expectedCategory: "ERA", expectedSubcategory: "7B" },
  { query: "Garmin", expectedCategory: "BRAND", expectedSubcategory: "2E" },
  { query: "Duolingo", expectedCategory: "BRAND", expectedSubcategory: "2K" },
  { query: "Headspace", expectedCategory: "BRAND", expectedSubcategory: "2K/2E" },
  { query: "Calm", expectedCategory: "BRAND", expectedSubcategory: "2K/2E" },
  { query: "Steampunk", expectedCategory: "ERA", expectedSubcategory: "7D" },
  { query: "ibm", expectedCategory: "BRAND", expectedSubcategory: "2D" },
  { query: "call of duty", expectedCategory: "MEDIA", expectedSubcategory: "3E" },
  { query: "disney", expectedCategory: "BRAND", expectedSubcategory: "2J/2L" },
  { query: "Cyberpunk", expectedCategory: "MEDIA", expectedSubcategory: "3E/7D" },
  { query: "Twilight", expectedCategory: "MEDIA", expectedSubcategory: "3A/3B/3C/3E/3F/3G" },
  { query: "Woodstock", expectedCategory: "EVENT/PLACE", expectedSubcategory: "10B/1A" },
  { query: "ted", expectedCategory: "BRAND/MEDIA", expectedSubcategory: "2J/2K/3B" },
  { query: "Harry Potter", expectedCategory: "MEDIA", expectedSubcategory: "3B" },
  { query: "TED", expectedCategory: "BRAND", expectedSubcategory: "2J" },
  { query: "Vintage Rolex collection", expectedCategory: "ASSETS", expectedSubcategory: "4F" },
  { query: "Empty nest phase", expectedCategory: "ERA", expectedSubcategory: "7F" },
  { query: "Postmodernism", expectedCategory: "THEORY", expectedSubcategory: "8F" },
  { query: "Coachella", expectedCategory: "EVENT", expectedSubcategory: "10A" },
  { query: "Marathon training", expectedCategory: "PURSUIT", expectedSubcategory: "11A" },
  { query: "Playing an open-world RPG", expectedCategory: "PURSUIT", expectedSubcategory: "11M" },
  { query: "Herbal tea remedies", expectedCategory: "PURSUIT", expectedSubcategory: "11EE" },
  { query: "NASA", expectedCategory: "FIELD", expectedSubcategory: "12G" },
  { query: "Smartwatch", expectedCategory: "TECHNOLOGY", expectedSubcategory: "13B" },
  { query: "AWS cloud infrastructure", expectedCategory: "TECHNOLOGY", expectedSubcategory: "13D" },
  { query: "NFT collection", expectedCategory: "TECHNOLOGY", expectedSubcategory: "13G" }
];

test.describe('Failure Analysis Script UI Playwright Suite', () => {
  test('Runs Playwright UI test for all queries in Backend/run_failure_analysis.ts', async ({ page }) => {
    test.setTimeout(300000); // 5 minutes

    await page.goto('http://localhost:5173');

    const inputSelector = 'input[placeholder="Enter query..."]';
    const submitBtnSelector = 'button[type="submit"]';

    let passed = 0;
    let failed = 0;
    const failures: Array<{ query: string; expected: string; got: string }> = [];

    console.log(`Starting Playwright UI test for ${testCases.length} failure analysis queries...\n`);

    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];

      // Fill form and submit
      await page.fill(inputSelector, tc.query);
      await page.click(submitBtnSelector);

      // Wait for response status toast
      await page.waitForSelector('text=Classification completed', { timeout: 30000 });

      // Read subcategory code from UI
      const subcategoryText = await page.locator('span.text-sm.font-bold.text-blue-800').innerText();
      const predictedCode = subcategoryText.split(' ')[0].trim();

      // Check against expected subcategory (handles multi-label slash formats e.g. "7A/3E")
      const validSubcategories = tc.expectedSubcategory.split('/');
      const isCorrect = tc.expectedSubcategory === "N/A" || validSubcategories.includes(predictedCode);

      if (isCorrect) {
        passed++;
        console.log(`[${i + 1}/${testCases.length}] PASS: "${tc.query}" -> ${predictedCode} (Expected: ${tc.expectedSubcategory})`);
      } else {
        failed++;
        console.log(`[${i + 1}/${testCases.length}] FAIL: "${tc.query}" -> ${predictedCode} (Expected: ${tc.expectedSubcategory})`);
        failures.push({ query: tc.query, expected: tc.expectedSubcategory, got: predictedCode });
      }
    }

    console.log(`\n==============================================`);
    console.log(`FAILURE ANALYSIS PLAYWRIGHT SUMMARY:`);
    console.log(`  Total Queries Tested: ${testCases.length}`);
    console.log(`  Passed: ${passed} (${((passed / testCases.length) * 100).toFixed(1)}%)`);
    console.log(`  Failed: ${failed} (${((failed / testCases.length) * 100).toFixed(1)}%)`);
    if (failures.length > 0) {
      console.log(`\nFAILURES DETAILED:`);
      failures.forEach((f, idx) => console.log(`  ${idx + 1}. "${f.query}" | Got: ${f.got} | Expected: ${f.expected}`));
    }
    console.log(`==============================================\n`);
  });
});
