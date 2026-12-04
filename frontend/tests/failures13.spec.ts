import { test, expect } from '@playwright/test';

// 13 Specific Benchmark Failure Queries to Debug & Re-test
const failureTestCases = [
  { query: "Harry Potter", expectedCategory: "MEDIA", expectedSubcategory: "3B", previousGot: "3A" },
  { query: "TED", expectedCategory: "BRAND", expectedSubcategory: "2J", previousGot: "3B" },
  { query: "Vintage Rolex collection", expectedCategory: "ASSETS", expectedSubcategory: "4F", previousGot: "2A" },
  { query: "Empty nest phase", expectedCategory: "ERA", expectedSubcategory: "7F", previousGot: "11P" },
  { query: "Postmodernism", expectedCategory: "THEORY", expectedSubcategory: "8F", previousGot: "7A" },
  { query: "Coachella", expectedCategory: "EVENT", expectedSubcategory: "10A", previousGot: "10B" },
  { query: "Marathon training", expectedCategory: "PURSUIT", expectedSubcategory: "11A", previousGot: "11T" },
  { query: "Playing an open-world RPG", expectedCategory: "PURSUIT", expectedSubcategory: "11M", previousGot: "3E" },
  { query: "Herbal tea remedies", expectedCategory: "PURSUIT", expectedSubcategory: "11EE", previousGot: "3A" },
  { query: "NASA", expectedCategory: "FIELD", expectedSubcategory: "12G", previousGot: "2D" },
  { query: "Smartwatch", expectedCategory: "TECHNOLOGY", expectedSubcategory: "13B", previousGot: "2K" },
  { query: "AWS cloud infrastructure", expectedCategory: "TECHNOLOGY", expectedSubcategory: "13D", previousGot: "2K" },
  { query: "NFT collection", expectedCategory: "TECHNOLOGY", expectedSubcategory: "13G", previousGot: "4D" }
];

test.describe('13 Specific Failures Focused UI Suite', () => {
  test('Runs Playwright UI test on the 13 benchmark failure queries', async ({ page }) => {
    test.setTimeout(180000); // 3 minutes timeout

    await page.goto('http://localhost:5173');

    const inputSelector = 'input[placeholder="Enter query..."]';
    const submitBtnSelector = 'button[type="submit"]';

    let passed = 0;
    let failed = 0;
    const failureLog: Array<{ query: string; expected: string; got: string; previousGot: string }> = [];

    console.log(`\n==============================================`);
    console.log(`STARTING UI TEST FOR 13 KNOWN FAILURES`);
    console.log(`==============================================\n`);

    for (let i = 0; i < failureTestCases.length; i++) {
      const tc = failureTestCases[i];

      await page.fill(inputSelector, tc.query);
      await page.click(submitBtnSelector);

      // Wait for completion toast
      await page.waitForSelector('text=Classification completed', { timeout: 30000 });

      // Read UI output
      const subcategoryText = await page.locator('span.text-sm.font-bold.text-blue-800').innerText();
      const predictedCode = subcategoryText.split(' ')[0].trim();

      const validSubcategories = tc.expectedSubcategory.split('/');
      const isCorrect = validSubcategories.includes(predictedCode);

      if (isCorrect) {
        passed++;
        console.log(`[${i + 1}/13] ✅ FIXED: "${tc.query}" -> ${predictedCode} (Expected: ${tc.expectedSubcategory} | Was: ${tc.previousGot})`);
      } else {
        failed++;
        console.log(`[${i + 1}/13] ❌ STILL FAILING: "${tc.query}" -> ${predictedCode} (Expected: ${tc.expectedSubcategory} | Was: ${tc.previousGot})`);
        failureLog.push({ query: tc.query, expected: tc.expectedSubcategory, got: predictedCode, previousGot: tc.previousGot });
      }
    }

    console.log(`\n==============================================`);
    console.log(`13-QUERY FAILURE TEST RESULTS:`);
    console.log(`  Fixed/Passed: ${passed} / ${failureTestCases.length}`);
    console.log(`  Still Failing: ${failed} / ${failureTestCases.length}`);
    if (failureLog.length > 0) {
      console.log(`\nREMAINING FAILURES BREAKDOWN:`);
      failureLog.forEach((f, idx) => {
        console.log(`  ${idx + 1}. "${f.query}" | Got: ${f.got} | Expected: ${f.expected}`);
      });
    }
    console.log(`==============================================\n`);
  });
});
