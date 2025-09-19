/**
 * Description:
 * This Node.js script is designed to be run locally to prefetch quiz data from the Open Trivia Database (OpenTDB) API.
 *
 * Purpose:
 * Due to strict API rate-limiting enforced by OpenTDB — which allows only **one request every 5 seconds per IP** —
 * loading quiz data dynamically in a mobile app (e.g., React Native using Expo Snack) becomes **impractical and slow**,
 * especially when trying to preload content from multiple categories and difficulty levels.
 *
 * To overcome this, this script automates the process of fetching and saving quiz data as local `.json` files. These
 * can later be uploaded into your Expo project under `/assets/` and used as offline data sources or fallbacks.
 *
 * What it does:
 * - Attempts to extract **30 quiz questions** for **each category** and **each difficulty level** (easy, medium, hard)
 *   – totaling **90 questions per category**, which can be split into **9 quiz sets** (3 sets per difficulty).
 *
 * - Categories are identified by shortened keys (e.g., "Gen", "Film", "Gadget") mapped to OpenTDB’s category IDs.
 *
 * Rate Limit & Retry Handling:
 * - The script first tries to fetch 30 questions.
 * - If fewer than 30 are available, it retries up to 3 times with delays in between (to respect rate limits).
 * - If still unsuccessful, it falls back to request 20, then 10 questions — again with retries.
 *
 * Quiz Set Acceptance Criteria:
 * - If **at least 5 questions** are available after all retries and fallbacks, the script saves them as a quiz set.
 * - This ensures categories with limited questions (e.g., 6 or 8) are still usable in your app.
 *
 * Skipped Cases:
 * - If **fewer than 5 questions** are available for a category-difficulty combination (e.g., "Gadget - Hard" only has 2),
 *   the script logs a warning and skips saving it as it cannot form a meaningful quiz set.
 *
 * Summary:
 * - This script allows you to prepare quiz sets **efficiently**, respect API limits, and avoid real-time fetch delays.
 * - The downloaded `.json` files are reusable, cacheable, and ideal for offline-first apps or testing environments like Snack.
 */

// const fs = require("fs");
// const path = require("path");
// const https = require("https");

// const BASE_URL = "https://opentdb.com/api.php";
// const DIFFICULTIES = ["easy", "medium", "hard"];
// const CATEGORIES = {
//   Gen: 9,
//   Books: 10,
//   Film: 11,
//   Music: 12,
//   Theat: 13,
//   TV: 14,
//   Games: 15,
//   Board: 16,
//   Sci: 17,
//   Comp: 18,
//   Math: 19,
//   Myth: 20,
//   Sport: 21,
//   Geo: 22,
//   Hist: 23,
//   Pol: 24,
//   Art: 25,
//   Fame: 26,
//   Animal: 27,
//   Cars: 28,
//   Comic: 29,
//   Gadget: 30,
//   Anime: 31,
//   Cartoon: 32,
// };

// function fetchQuiz(categoryName, categoryId, difficulty, amount = 30) {
//   const url = `${BASE_URL}?amount=${amount}&category=${categoryId}&difficulty=${difficulty}&type=multiple`;

//   return new Promise((resolve, reject) => {
//     https
//       .get(url, (res) => {
//         let data = "";
//         res.on("data", (chunk) => (data += chunk));
//         res.on("end", () => {
//           try {
//             const json = JSON.parse(data);
//             if (json.response_code === 0 && Array.isArray(json.results)) {
//               resolve(json.results);
//             } else {
//               resolve([]);
//             }
//           } catch (err) {
//             reject(`❌ JSON parse error: ${err}`);
//           }
//         });
//       })
//       .on("error", (err) => {
//         reject(`❌ HTTPS error: ${err}`);
//       });
//   });
// }

// async function saveToFile(category, difficulty, questions) {
//   const folderPath = path.join(__dirname, "assets", "data");
//   await fs.promises.mkdir(folderPath, { recursive: true });

//   const shortCategory = category.toLowerCase().replace(/\s/g, "");
//   const filename = `${shortCategory}-${difficulty}.json`;
//   const filePath = path.join(folderPath, filename);

//   const output = { results: questions };
//   await fs.promises.writeFile(filePath, JSON.stringify(output, null, 2));
//   console.log(`✅ Saved: ${filePath}`);
// }

// async function fetchWithRetries(categoryName, categoryId, difficulty) {
//   const attempts = [
//     { amount: 30, retries: 3 },
//     { amount: 20, retries: 2 },
//     { amount: 10, retries: 1 },
//   ];

//   for (const { amount, retries } of attempts) {
//     for (let i = 0; i < retries; i++) {
//       console.log(
//         `📡 Attempt ${
//           i + 1
//         }: ${categoryName} - ${difficulty} (${amount} questions)`
//       );

//       try {
//         const questions = await fetchQuiz(
//           categoryName,
//           categoryId,
//           difficulty,
//           amount
//         );

//         if (questions.length >= 5) {
//           console.log(`✅ Retrieved ${questions.length} questions`);
//           return questions;
//         } else if (questions.length > 0) {
//           console.warn(
//             `⚠️ Only got ${questions.length}, too few (min 5 required)`
//           );
//         } else {
//           console.warn(`⚠️ No results (amount=${amount}), retrying...`);
//         }
//       } catch (err) {
//         console.error(`❌ Error:`, err);
//       }
//       await new Promise((r) => setTimeout(r, 5000));
//     }
//   }
//   return [];
// }

// async function run() {
//   for (const [categoryName, categoryId] of Object.entries(CATEGORIES)) {
//     for (const difficulty of DIFFICULTIES) {
//       console.log(`\n🔍 Fetching: ${categoryName} - ${difficulty}`);
//       const questions = await fetchWithRetries(
//         categoryName,
//         categoryId,
//         difficulty
//       );

//       if (questions.length >= 5) {
//         await saveToFile(categoryName, difficulty, questions);
//       } else {
//         console.warn(
//           `⚠️ Skipping ${categoryName} - ${difficulty}: Only got ${questions.length} questions`
//         );
//       }
//     }
//   }
//   console.log("\n🎉 All done!");
// }

// run();
