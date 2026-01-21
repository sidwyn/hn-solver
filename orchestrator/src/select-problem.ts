import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { HNStory } from "./fetch-hn.js";

const client = new Anthropic();

const SelectionResultSchema = z.object({
  selectedStoryId: z.number(),
  problemTitle: z.string(),
  problemSummary: z.string(),
  proposedSolution: z.string(),
  whyInteresting: z.string(),
});

export type SelectionResult = z.infer<typeof SelectionResultSchema>;

const SELECTION_PROMPT = `You are an expert at identifying interesting, solvable programming problems from Hacker News discussions.

Analyze the following HN stories and select ONE that represents an interesting problem that can be solved by building a web application.

SELECTION CRITERIA (in order of importance):
1. CLEAR PROBLEM: The post describes or implies a specific problem that needs solving
2. WEB APP SOLVABLE: The solution can be built as a standalone single-page web application
3. ACHIEVABLE SCOPE: Can be reasonably built in a single coding session (hours, not days)
4. DEVELOPER INTEREST: Would be useful or interesting to developers/tech community
5. SELF-CONTAINED: Doesn't require external APIs with authentication, databases, or complex backend infrastructure

GOOD CANDIDATES:
- "I wish there was a tool that..." posts
- Developer tools and utilities
- Data visualization or transformation tools
- Text/code processing utilities
- Productivity tools
- Educational/learning tools

AVOID:
- News articles without a clear actionable problem
- Problems requiring extensive data or training
- Mobile-only solutions
- Problems requiring proprietary APIs or data
- Vague or philosophical discussions
- Hardware-related problems

STORIES TO ANALYZE:
{stories}

Respond with a JSON object containing:
- selectedStoryId: The ID of the chosen story
- problemTitle: A clear, concise title for the problem (not the HN title)
- problemSummary: 2-3 sentences describing the problem to solve
- proposedSolution: 2-3 sentences describing what web app we'll build
- whyInteresting: 1-2 sentences on why this is worth building

IMPORTANT: Your response must be valid JSON only, with no markdown formatting or explanation.`;

export async function selectProblem(
  stories: HNStory[]
): Promise<SelectionResult & { story: HNStory }> {
  console.log("Analyzing stories to find the best problem to solve...\n");

  // Format stories for the prompt
  const storiesText = stories
    .map(
      (s, i) => `
STORY ${i + 1} (ID: ${s.id}):
Title: ${s.title}
Score: ${s.score} | Comments: ${s.commentCount}
URL: ${s.url || "N/A"}
HN Link: ${s.hnUrl}
${s.text ? `Text: ${s.text.slice(0, 500)}...` : ""}
${s.topComments.length > 0 ? `Top Comments:\n${s.topComments.map((c) => `  - ${c.slice(0, 200)}...`).join("\n")}` : ""}
`
    )
    .join("\n---\n");

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: SELECTION_PROMPT.replace("{stories}", storiesText),
      },
    ],
  });

  // Extract the text content
  const textContent = message.content.find((c) => c.type === "text");
  if (!textContent || textContent.type !== "text") {
    throw new Error("No text response from Claude");
  }

  // Parse the JSON response
  let result: SelectionResult;
  try {
    result = SelectionResultSchema.parse(JSON.parse(textContent.text));
  } catch (error) {
    console.error("Failed to parse Claude response:", textContent.text);
    throw new Error(`Invalid response format: ${error}`);
  }

  // Find the selected story
  const selectedStory = stories.find((s) => s.id === result.selectedStoryId);
  if (!selectedStory) {
    throw new Error(`Selected story ID ${result.selectedStoryId} not found`);
  }

  console.log(`Selected Problem: ${result.problemTitle}`);
  console.log(`From HN: ${selectedStory.title}`);
  console.log(`Summary: ${result.problemSummary}\n`);

  return { ...result, story: selectedStory };
}
