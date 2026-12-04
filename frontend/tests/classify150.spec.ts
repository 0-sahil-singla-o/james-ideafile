import { test, expect } from '@playwright/test';

// 13 Queries for Failure Analysis
const testCases = [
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
];,

  // 6. Full Subcategory Coverage (114 queries)
  { query: "Cape Town", expectedCategory: "PLACE", expectedSubcategory: "1A" },
  { query: "Victoria Falls", expectedCategory: "PLACE", expectedSubcategory: "1B" },
  { query: "Penthouse suite", expectedCategory: "PLACE", expectedSubcategory: "1C" },
  { query: "Antarctica", expectedCategory: "PLACE", expectedSubcategory: "1D" },
  { query: "Neptune", expectedCategory: "PLACE", expectedSubcategory: "1E" },
  { query: "The Getty Center", expectedCategory: "PLACE", expectedSubcategory: "1F" },
  { query: "Tiffany & Co.", expectedCategory: "BRAND", expectedSubcategory: "2A" },
  { query: "Lamborghini", expectedCategory: "BRAND", expectedSubcategory: "2C" },
  { query: "Goldman Sachs", expectedCategory: "BRAND", expectedSubcategory: "2D" },
  { query: "Reebok", expectedCategory: "BRAND", expectedSubcategory: "2E" },
  { query: "Emirates (airline)", expectedCategory: "BRAND", expectedSubcategory: "2H" },
  { query: "Domino's Pizza", expectedCategory: "BRAND", expectedSubcategory: "2I" },
  { query: "HBO", expectedCategory: "BRAND", expectedSubcategory: "2J" },
  { query: "Sony", expectedCategory: "BRAND", expectedSubcategory: "2K" },
  { query: "Legoland", expectedCategory: "BRAND", expectedSubcategory: "2L" },
  { query: "MAC Cosmetics", expectedCategory: "BRAND", expectedSubcategory: "2M" },
  { query: "Le Creuset", expectedCategory: "BRAND", expectedSubcategory: "2N" },
  { query: "Chicco", expectedCategory: "BRAND", expectedSubcategory: "2O" },
  { query: "The Great Gatsby", expectedCategory: "MEDIA", expectedSubcategory: "3A" },
  { query: "The Crown", expectedCategory: "MEDIA", expectedSubcategory: "3B" },
  { query: "The Dark Side of the Moon", expectedCategory: "MEDIA", expectedSubcategory: "3C" },
  { query: "The Witcher 3", expectedCategory: "MEDIA", expectedSubcategory: "3E" },
  { query: "Lex Fridman Podcast", expectedCategory: "MEDIA", expectedSubcategory: "3F" },
  { query: "Loch Ness Monster", expectedCategory: "MEDIA", expectedSubcategory: "3G" },
  { query: "Municipal bond", expectedCategory: "ASSETS", expectedSubcategory: "4A" },
  { query: "Commercial office lease", expectedCategory: "ASSETS", expectedSubcategory: "4B" },
  { query: "Crude oil barrel", expectedCategory: "ASSETS", expectedSubcategory: "4C" },
  { query: "Solana", expectedCategory: "ASSETS", expectedSubcategory: "4D" },
  { query: "Software patent", expectedCategory: "ASSETS", expectedSubcategory: "4E" },
  { query: "Vintage Rolex collection", expectedCategory: "ASSETS", expectedSubcategory: "4F" },
  { query: "Quartzite", expectedCategory: "MATTER", expectedSubcategory: "5A" },
  { query: "Beeswax", expectedCategory: "MATTER", expectedSubcategory: "5B" },
  { query: "Sodium chloride", expectedCategory: "MATTER", expectedSubcategory: "5C" },
  { query: "Carbon fiber", expectedCategory: "MATTER", expectedSubcategory: "5D" },
  { query: "Fog bank", expectedCategory: "MATTER", expectedSubcategory: "5E" },
  { query: "Pollen grain", expectedCategory: "MATTER", expectedSubcategory: "5F" },
  { query: "Art Nouveau", expectedCategory: "ERA", expectedSubcategory: "7A" },
  { query: "Edo period", expectedCategory: "ERA", expectedSubcategory: "7B" },
  { query: "Holocene epoch", expectedCategory: "ERA", expectedSubcategory: "7C" },
  { query: "Post-apocalyptic future", expectedCategory: "ERA", expectedSubcategory: "7D" },
  { query: "Emo subculture", expectedCategory: "ERA", expectedSubcategory: "7E" },
  { query: "Empty nest phase", expectedCategory: "ERA", expectedSubcategory: "7F" },
  { query: "Information Age", expectedCategory: "ERA", expectedSubcategory: "7G" },
  { query: "Utilitarianism", expectedCategory: "THEORY", expectedSubcategory: "8A" },
  { query: "Due process", expectedCategory: "THEORY", expectedSubcategory: "8B" },
  { query: "Library cataloging system", expectedCategory: "THEORY", expectedSubcategory: "8C" },
  { query: "Contentment", expectedCategory: "THEORY", expectedSubcategory: "8D" },
  { query: "Morse code", expectedCategory: "THEORY", expectedSubcategory: "8E" },
  { query: "Postmodernism", expectedCategory: "THEORY", expectedSubcategory: "8F" },
  { query: "Break a leg", expectedCategory: "THEORY", expectedSubcategory: "8G" },
  { query: "Master electrician", expectedCategory: "PERSONA", expectedSubcategory: "9A" },
  { query: "The chosen one (trope)", expectedCategory: "PERSONA", expectedSubcategory: "9B" },
  { query: "Museum curator", expectedCategory: "PERSONA", expectedSubcategory: "9C" },
  { query: "Meryl Streep", expectedCategory: "PERSONA", expectedSubcategory: "9F" },
  { query: "Beyoncé", expectedCategory: "PERSONA", expectedSubcategory: "9G" },
  { query: "Lionel Messi", expectedCategory: "PERSONA", expectedSubcategory: "9H" },
  { query: "Elon Musk", expectedCategory: "PERSONA", expectedSubcategory: "9I" },
  { query: "A sitting senator", expectedCategory: "PERSONA", expectedSubcategory: "9J" },
  { query: "Malala Yousafzai", expectedCategory: "PERSONA", expectedSubcategory: "9K" },
  { query: "Marie Curie", expectedCategory: "PERSONA", expectedSubcategory: "9N" },
  { query: "The Dalai Lama", expectedCategory: "PERSONA", expectedSubcategory: "9O" },
  { query: "PewDiePie", expectedCategory: "PERSONA", expectedSubcategory: "9P" },
  { query: "Haruki Murakami", expectedCategory: "PERSONA", expectedSubcategory: "9Q" },
  { query: "Gigi Hadid", expectedCategory: "PERSONA", expectedSubcategory: "9R" },
  { query: "Coachella", expectedCategory: "EVENT", expectedSubcategory: "10A" },
  { query: "A baby shower", expectedCategory: "EVENT", expectedSubcategory: "10B" },
  { query: "Disaster relief operation", expectedCategory: "EVENT", expectedSubcategory: "10C" },
  { query: "Tsunami", expectedCategory: "EVENT", expectedSubcategory: "10E" },
  { query: "Chernobyl disaster", expectedCategory: "EVENT", expectedSubcategory: "10F" },
  { query: "The Cold War", expectedCategory: "EVENT", expectedSubcategory: "10G" },
  { query: "Marathon training", expectedCategory: "PURSUIT", expectedSubcategory: "11A" },
  { query: "Weekend hiking trip", expectedCategory: "PURSUIT", expectedSubcategory: "11B" },
  { query: "Pottery class", expectedCategory: "PURSUIT", expectedSubcategory: "11C" },
  { query: "Home coffee roasting", expectedCategory: "PURSUIT", expectedSubcategory: "11D" },
  { query: "Daily meditation practice", expectedCategory: "PURSUIT", expectedSubcategory: "11E" },
  { query: "Learning the violin", expectedCategory: "PURSUIT", expectedSubcategory: "11F" },
  { query: "Vinyl record collecting", expectedCategory: "PURSUIT", expectedSubcategory: "11G" },
  { query: "Backyard vegetable garden", expectedCategory: "PURSUIT", expectedSubcategory: "11H" },
  { query: "Weekly poker night", expectedCategory: "PURSUIT", expectedSubcategory: "11I" },
  { query: "Binge-watching a series", expectedCategory: "PURSUIT", expectedSubcategory: "11J" },
  { query: "Learning Japanese", expectedCategory: "PURSUIT", expectedSubcategory: "11K" },
  { query: "Curating Spotify playlists", expectedCategory: "PURSUIT", expectedSubcategory: "11L" },
  { query: "Playing an open-world RPG", expectedCategory: "PURSUIT", expectedSubcategory: "11M" },
  { query: "Keeping a daily journal", expectedCategory: "PURSUIT", expectedSubcategory: "11N" },
  { query: "Nightly skincare routine", expectedCategory: "PURSUIT", expectedSubcategory: "11O" },
  { query: "Co-parenting schedule", expectedCategory: "PURSUIT", expectedSubcategory: "11P" },
  { query: "Budgeting app usage", expectedCategory: "PURSUIT", expectedSubcategory: "11Q" },
  { query: "Filming YouTube vlogs", expectedCategory: "PURSUIT", expectedSubcategory: "11R" },
  { query: "Dog agility training", expectedCategory: "PURSUIT", expectedSubcategory: "11S" },
  { query: "Meal prepping for the week", expectedCategory: "PURSUIT", expectedSubcategory: "11T" },
  { query: "Restoring a classic Mustang", expectedCategory: "PURSUIT", expectedSubcategory: "11BB" },
  { query: "DIY kitchen remodel", expectedCategory: "PURSUIT", expectedSubcategory: "11CC" },
  { query: "Herbal tea remedies", expectedCategory: "PURSUIT", expectedSubcategory: "11EE" },
  { query: "Organic chemistry", expectedCategory: "FIELD", expectedSubcategory: "12A" },
  { query: "Behavioral economics", expectedCategory: "FIELD", expectedSubcategory: "12B" },
  { query: "Graph theory", expectedCategory: "FIELD", expectedSubcategory: "12C" },
  { query: "Comparative literature", expectedCategory: "FIELD", expectedSubcategory: "12D" },
  { query: "Civil engineering", expectedCategory: "FIELD", expectedSubcategory: "12E" },
  { query: "Military strategy studies", expectedCategory: "FIELD", expectedSubcategory: "12F" },
  { query: "NASA", expectedCategory: "FIELD", expectedSubcategory: "12G" },
  { query: "Curriculum design", expectedCategory: "FIELD", expectedSubcategory: "12H" },
  { query: "Volcanology", expectedCategory: "FIELD", expectedSubcategory: "12I" },
  { query: "Crop rotation science", expectedCategory: "FIELD", expectedSubcategory: "12J" },
  { query: "Media ethics", expectedCategory: "FIELD", expectedSubcategory: "12K" },
  { query: "GDP growth rate", expectedCategory: "FIELD", expectedSubcategory: "12L" },
  { query: "React framework", expectedCategory: "TECHNOLOGY", expectedSubcategory: "13A" },
  { query: "Smartwatch", expectedCategory: "TECHNOLOGY", expectedSubcategory: "13B" },
  { query: "Self-driving car system", expectedCategory: "TECHNOLOGY", expectedSubcategory: "13C" },
  { query: "AWS cloud infrastructure", expectedCategory: "TECHNOLOGY", expectedSubcategory: "13D" },
  { query: "Humanoid robot", expectedCategory: "TECHNOLOGY", expectedSubcategory: "13E" },
  { query: "REST API", expectedCategory: "TECHNOLOGY", expectedSubcategory: "13F" },
  { query: "NFT collection", expectedCategory: "TECHNOLOGY", expectedSubcategory: "13G" }
];

test.describe('150 Queries Classification UI Test Suite', () => {
  test('Executes UI searches for all 150 benchmark queries', async ({ page }) => {
    // Timeout for running all 150 UI queries
    test.setTimeout(600000); 

    await page.goto('http://localhost:5173');

    const inputSelector = 'input[placeholder="Enter query..."]';
    const submitBtnSelector = 'button[type="submit"]';

    console.log(`Starting UI test run for ${testCases.length} queries...`);

    let passed = 0;
    let failed = 0;
    const failures: Array<{ query: string; expected: string; got: string }> = [];

    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];

      // Fill form and submit
      await page.fill(inputSelector, tc.query);
      await page.click(submitBtnSelector);

      // Wait for completion toast
      await page.waitForSelector('text=Classification completed', { timeout: 30000 });

      // Read UI output (extract subcategory code like "3B" from "3B — TV Shows & Web Series")
      const subcategoryText = await page.locator('span.text-sm.font-bold.text-blue-800').innerText();
      const predictedCode = subcategoryText.split(' ')[0].trim();

      // Check if predicted subcategory matches expected options (supports multi-label slash formats e.g. "3F/9P")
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
    console.log(`TEST RUN SUMMARY:`);
    console.log(`  Total: ${testCases.length}`);
    console.log(`  Passed: ${passed} (${((passed / testCases.length) * 100).toFixed(1)}%)`);
    console.log(`  Failed: ${failed} (${((failed / testCases.length) * 100).toFixed(1)}%)`);
    if (failures.length > 0) {
      console.log(`\nFAILURES DETAILED:`);
      failures.forEach((f, idx) => console.log(`  ${idx + 1}. "${f.query}" | Got: ${f.got} | Expected: ${f.expected}`));
    }
    console.log(`==============================================\n`);
  });
});
