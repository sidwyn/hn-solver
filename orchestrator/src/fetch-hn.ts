import { z } from "zod";

const HN_API_BASE = "https://hacker-news.firebaseio.com/v0";

const HNItemSchema = z.object({
  id: z.number(),
  type: z.enum(["story", "comment", "job", "poll", "pollopt"]),
  by: z.string().optional(),
  time: z.number().optional(),
  title: z.string().optional(),
  url: z.string().optional(),
  text: z.string().optional(),
  score: z.number().optional(),
  descendants: z.number().optional(),
  kids: z.array(z.number()).optional(),
});

export type HNItem = z.infer<typeof HNItemSchema>;

export interface HNStory {
  id: number;
  title: string;
  url: string | null;
  text: string | null;
  score: number;
  commentCount: number;
  topComments: string[];
  hnUrl: string;
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.statusText}`);
  }
  return response.json() as Promise<T>;
}

async function fetchItem(id: number): Promise<HNItem | null> {
  try {
    const item = await fetchJson<unknown>(`${HN_API_BASE}/item/${id}.json`);
    if (!item) return null;
    return HNItemSchema.parse(item);
  } catch (error) {
    console.error(`Failed to fetch item ${id}:`, error);
    return null;
  }
}

async function fetchTopComments(
  kids: number[] | undefined,
  limit: number = 3
): Promise<string[]> {
  if (!kids || kids.length === 0) return [];

  const comments: string[] = [];
  for (const kid of kids.slice(0, limit)) {
    const comment = await fetchItem(kid);
    if (comment?.text) {
      // Strip HTML tags for cleaner text
      const cleanText = comment.text
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (cleanText.length > 0) {
        comments.push(cleanText.slice(0, 500)); // Limit comment length
      }
    }
  }
  return comments;
}

export async function fetchHNFrontpage(count: number = 30): Promise<HNStory[]> {
  console.log(`Fetching top ${count} stories from Hacker News...`);

  // Get top story IDs
  const topStoryIds = await fetchJson<number[]>(
    `${HN_API_BASE}/topstories.json`
  );

  // Fetch details for top stories
  const stories: HNStory[] = [];

  for (const id of topStoryIds.slice(0, count)) {
    const item = await fetchItem(id);

    if (item && item.type === "story" && item.title) {
      const topComments = await fetchTopComments(item.kids);

      stories.push({
        id: item.id,
        title: item.title,
        url: item.url || null,
        text: item.text || null,
        score: item.score || 0,
        commentCount: item.descendants || 0,
        topComments,
        hnUrl: `https://news.ycombinator.com/item?id=${item.id}`,
      });

      console.log(`  Fetched: ${item.title.slice(0, 50)}...`);
    }
  }

  console.log(`Fetched ${stories.length} stories from HN frontpage.\n`);
  return stories;
}
