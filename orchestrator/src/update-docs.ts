import * as fs from "fs";
import * as path from "path";
import type { SolutionMetadata } from "./build-solution.js";

export interface SolutionEntry {
  date: string;
  problemTitle: string;
  problemSummary: string;
  hnTitle: string;
  hnUrl: string;
  hnScore: number;
  buildSuccess: boolean;
  solutionPath: string;
}

export function updateDocs(projectRoot: string): SolutionEntry[] {
  const solutionsDir = path.join(projectRoot, "solutions");
  const docsDir = path.join(projectRoot, "docs");

  // Ensure docs directory exists
  fs.mkdirSync(docsDir, { recursive: true });

  // Scan all solution directories
  const entries: SolutionEntry[] = [];

  if (fs.existsSync(solutionsDir)) {
    const dirs = fs.readdirSync(solutionsDir).filter((d) => {
      const fullPath = path.join(solutionsDir, d);
      return fs.statSync(fullPath).isDirectory();
    });

    for (const dir of dirs) {
      const metadataPath = path.join(solutionsDir, dir, "metadata.json");
      if (fs.existsSync(metadataPath)) {
        try {
          const metadata: SolutionMetadata = JSON.parse(
            fs.readFileSync(metadataPath, "utf-8")
          );

          entries.push({
            date: metadata.date,
            problemTitle: metadata.problemTitle,
            problemSummary: metadata.problemSummary,
            hnTitle: metadata.hnStory.title,
            hnUrl: metadata.hnStory.hnUrl,
            hnScore: metadata.hnStory.score,
            buildSuccess: metadata.buildSuccess,
            solutionPath: `solutions/${dir}`,
          });
        } catch (error) {
          console.error(`Failed to read metadata for ${dir}:`, error);
        }
      }
    }
  }

  // Sort by date descending
  entries.sort((a, b) => b.date.localeCompare(a.date));

  // Write solutions.json
  fs.writeFileSync(
    path.join(docsDir, "solutions.json"),
    JSON.stringify(entries, null, 2),
    "utf-8"
  );

  console.log(`Updated docs/solutions.json with ${entries.length} entries.`);

  return entries;
}
