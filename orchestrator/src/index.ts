import * as path from "path";
import { fileURLToPath } from "url";
import { fetchHNFrontpage } from "./fetch-hn.js";
import { selectProblem } from "./select-problem.js";
import { buildSolution } from "./build-solution.js";
import { updateDocs } from "./update-docs.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Project root is two levels up from src/index.ts
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");

async function main() {
  console.log("=".repeat(60));
  console.log("  HN SOLVER - Daily Hacker News Problem Solver");
  console.log("=".repeat(60));
  console.log();

  // Check for API key
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("Error: ANTHROPIC_API_KEY environment variable is required");
    process.exit(1);
  }

  try {
    // Step 1: Fetch HN frontpage
    console.log("STEP 1: Fetching Hacker News frontpage...\n");
    const stories = await fetchHNFrontpage(30);

    if (stories.length === 0) {
      console.error("No stories found on HN frontpage");
      process.exit(1);
    }

    // Step 2: Select the best problem
    console.log("STEP 2: Selecting the most interesting problem...\n");
    const selection = await selectProblem(stories);

    // Step 3: Build the solution
    console.log("STEP 3: Building the solution with Claude Code...\n");
    const metadata = await buildSolution(selection, PROJECT_ROOT);

    // Step 4: Update documentation
    console.log("\nSTEP 4: Updating documentation...\n");
    updateDocs(PROJECT_ROOT);

    // Summary
    console.log("\n" + "=".repeat(60));
    console.log("  BUILD COMPLETE");
    console.log("=".repeat(60));
    console.log();
    console.log(`Date: ${metadata.date}`);
    console.log(`Problem: ${metadata.problemTitle}`);
    console.log(`Success: ${metadata.buildSuccess ? "Yes" : "No"}`);
    console.log(`Solution: solutions/${metadata.date}/`);
    console.log();

    if (!metadata.buildSuccess) {
      console.error("Build failed - check logs for details");
      process.exit(1);
    }

  } catch (error) {
    console.error("Fatal error:", error);
    process.exit(1);
  }
}

main();
