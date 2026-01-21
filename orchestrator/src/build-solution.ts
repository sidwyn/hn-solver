import { execSync, spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";
import type { SelectionResult } from "./select-problem.js";
import type { HNStory } from "./fetch-hn.js";

export interface SolutionMetadata {
  date: string;
  problemTitle: string;
  problemSummary: string;
  proposedSolution: string;
  whyInteresting: string;
  hnStory: {
    id: number;
    title: string;
    url: string | null;
    hnUrl: string;
    score: number;
    commentCount: number;
  };
  buildStarted: string;
  buildCompleted: string | null;
  buildSuccess: boolean;
  buildLogs: string[];
}

function getDateString(): string {
  const now = new Date();
  return now.toISOString().split("T")[0];
}

function createBuildPrompt(
  selection: SelectionResult,
  story: HNStory
): string {
  return `Build a Next.js web application that solves this problem:

PROBLEM: ${selection.problemTitle}

CONTEXT: This problem was identified from a Hacker News discussion.
Original HN Post: "${story.title}"
HN Link: ${story.hnUrl}

PROBLEM DESCRIPTION:
${selection.problemSummary}

PROPOSED SOLUTION:
${selection.proposedSolution}

REQUIREMENTS:
1. Create a complete, working Next.js application
2. Use Tailwind CSS for styling with a clean, modern design
3. The app should be a single-page application (no complex routing needed)
4. Include clear UI instructions so users know how to use it
5. Make it deployable to Vercel without any additional configuration
6. No external APIs requiring authentication
7. All functionality should work client-side when possible
8. Include proper error handling and loading states

STRUCTURE:
- Create the app in the current directory
- Use the App Router (app/ directory)
- Include a README.md explaining:
  - What problem this solves
  - How to use the application
  - Link back to the original HN discussion

Please build this application now. Start by creating the necessary files.`;
}

export async function buildSolution(
  selection: SelectionResult & { story: HNStory },
  projectRoot: string
): Promise<SolutionMetadata> {
  const dateStr = getDateString();
  const solutionDir = path.join(projectRoot, "solutions", dateStr);

  console.log(`\nBuilding solution in: ${solutionDir}\n`);

  // Create the solution directory
  fs.mkdirSync(solutionDir, { recursive: true });

  // Initialize metadata
  const metadata: SolutionMetadata = {
    date: dateStr,
    problemTitle: selection.problemTitle,
    problemSummary: selection.problemSummary,
    proposedSolution: selection.proposedSolution,
    whyInteresting: selection.whyInteresting,
    hnStory: {
      id: selection.story.id,
      title: selection.story.title,
      url: selection.story.url,
      hnUrl: selection.story.hnUrl,
      score: selection.story.score,
      commentCount: selection.story.commentCount,
    },
    buildStarted: new Date().toISOString(),
    buildCompleted: null,
    buildSuccess: false,
    buildLogs: [],
  };

  const buildPrompt = createBuildPrompt(selection, selection.story);

  // Save the prompt for reference
  fs.writeFileSync(
    path.join(solutionDir, "build-prompt.txt"),
    buildPrompt,
    "utf-8"
  );

  console.log("Invoking Claude Code to build the solution...\n");
  console.log("=".repeat(60));

  try {
    // Run Claude Code CLI
    const claudeProcess = spawn(
      "claude",
      [
        "--dangerously-skip-permissions",
        "-p",
        buildPrompt,
      ],
      {
        cwd: solutionDir,
        stdio: ["inherit", "pipe", "pipe"],
        env: {
          ...process.env,
          // Ensure Claude Code uses the same API key
          ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
        },
      }
    );

    let stdout = "";
    let stderr = "";

    claudeProcess.stdout?.on("data", (data) => {
      const text = data.toString();
      stdout += text;
      process.stdout.write(text);
    });

    claudeProcess.stderr?.on("data", (data) => {
      const text = data.toString();
      stderr += text;
      process.stderr.write(text);
    });

    await new Promise<void>((resolve, reject) => {
      claudeProcess.on("close", (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`Claude Code exited with code ${code}`));
        }
      });

      claudeProcess.on("error", reject);
    });

    metadata.buildLogs = [stdout, stderr].filter(Boolean);
    metadata.buildSuccess = true;
    metadata.buildCompleted = new Date().toISOString();

    console.log("\n" + "=".repeat(60));
    console.log("\nSolution built successfully!");

  } catch (error) {
    console.error("\nBuild failed:", error);
    metadata.buildLogs.push(`Error: ${error}`);
    metadata.buildCompleted = new Date().toISOString();
    metadata.buildSuccess = false;
  }

  // Save metadata
  fs.writeFileSync(
    path.join(solutionDir, "metadata.json"),
    JSON.stringify(metadata, null, 2),
    "utf-8"
  );

  return metadata;
}
