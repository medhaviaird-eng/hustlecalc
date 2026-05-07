// Reads src/data/investment-rules.json
// Updates the lastUpdated field to current UTC ISO timestamp
// The marketSignal fields (bull/bear/neutral + description) stay as-is
// (In a real version, this would fetch from an API — for now just update timestamp)

import { readFileSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const rulesPath = join(__dirname, "..", "src", "data", "investment-rules.json");

const data = JSON.parse(readFileSync(rulesPath, "utf8"));

data.lastUpdated = new Date().toISOString();

writeFileSync(rulesPath, JSON.stringify(data, null, 2) + "\n");

console.log(`Updated lastUpdated to: ${data.lastUpdated}`);