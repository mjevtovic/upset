#!/usr/bin/env node

import "dotenv/config";
import { TwitterApi } from "twitter-api-v2";
import { getUpsetMatches, getXgLeaderboard } from "./football-client.js";
import {
  formatUpsetTweet,
  formatRedCardTweet,
  formatXgTweet,
} from "./tweet-formatter.js";
import {
  TOP_TOURNAMENTS,
  POLL_INTERVAL_MS,
  UPSET_MAX_FAVORITE_ODDS,
  XG_MIN_OVERPERFORMANCE,
  XG_MIN_GOALS,
  MAX_TWEETS_PER_CYCLE,
  TWEET_DELAY_MS,
} from "./bot-config.js";

// --- Mode ---
const DRY_RUN =
  process.env.DRY_RUN === "true" || process.argv.includes("--dry-run");

// --- Twitter client ---
function createTwitterClient() {
  if (DRY_RUN) {
    console.log("[DRY RUN] Twitter client not initialized — tweets will be logged only\n");
    return null;
  }

  const {
    TWITTER_API_KEY,
    TWITTER_API_SECRET,
    TWITTER_ACCESS_TOKEN,
    TWITTER_ACCESS_SECRET,
  } = process.env;

  if (
    !TWITTER_API_KEY ||
    !TWITTER_API_SECRET ||
    !TWITTER_ACCESS_TOKEN ||
    !TWITTER_ACCESS_SECRET
  ) {
    console.error(
      "Missing Twitter credentials in .env — need TWITTER_API_KEY, TWITTER_API_SECRET, TWITTER_ACCESS_TOKEN, TWITTER_ACCESS_SECRET"
    );
    process.exit(1);
  }

  const client = new TwitterApi({
    appKey: TWITTER_API_KEY,
    appSecret: TWITTER_API_SECRET,
    accessToken: TWITTER_ACCESS_TOKEN,
    accessSecret: TWITTER_ACCESS_SECRET,
  });

  return client.readWrite;
}

// --- Dedup ---
// Keys: "upset:eventId", "red:eventId:player", "xg:eventId:team"
const posted = new Set();

function dedupKey(type, ...parts) {
  return `${type}:${parts.join(":")}`;
}

// --- Tournament filter ---
function isTopTournament(tournament, category) {
  if (!tournament) return false;
  return TOP_TOURNAMENTS.has(`${tournament}:${category || ""}`);
}

// --- Post tweet ---
async function postTweet(client, tweet) {
  if (DRY_RUN) {
    console.log(`  [DRY RUN] Would tweet (${tweet.length} chars):`);
    console.log(`    ${tweet}\n`);
    return true;
  }

  try {
    await client.v2.tweet(tweet);
    console.log(`  [POSTED] (${tweet.length} chars): ${tweet}`);
    return true;
  } catch (err) {
    console.error(`  [ERROR] Failed to post: ${err.message}`);
    if (err.rateLimit) {
      const reset = err.rateLimit.reset;
      if (reset) {
        console.error(
          `  Rate limit resets at: ${new Date(reset * 1000).toISOString()}`
        );
      }
    }
    return false;
  }
}

// --- Main polling cycle ---
async function pollAndTweet(client) {
  const now = new Date().toISOString();
  console.log(`\n[${now}] Polling for new content...`);

  const tweetQueue = [];

  // 1. Fetch upsets + red cards
  try {
    const { upsets, redCards } = await getUpsetMatches(
      UPSET_MAX_FAVORITE_ODDS,
      false
    );

    // Process upsets (priority 1 — highest)
    for (const upset of upsets) {
      if (!isTopTournament(upset.tournament, upset.category)) continue;

      const key = dedupKey("upset", upset.id);
      if (posted.has(key)) continue;

      tweetQueue.push({
        key,
        tweet: formatUpsetTweet(upset),
        priority: 1,
        label: "UPSET",
      });
    }

    // Process red cards (priority 2)
    for (const rc of redCards) {
      if (!isTopTournament(rc.tournament, rc.category)) continue;

      const key = dedupKey("red", rc.eventId, rc.player);
      if (posted.has(key)) continue;

      tweetQueue.push({
        key,
        tweet: formatRedCardTweet(rc),
        priority: 2,
        label: "RED CARD",
      });
    }

    console.log(
      `  Upsets: ${upsets.length} total, ${tweetQueue.filter((t) => t.label === "UPSET").length} new top-league`
    );
    console.log(
      `  Red cards: ${redCards.length} total, ${tweetQueue.filter((t) => t.label === "RED CARD").length} new top-league`
    );
  } catch (err) {
    console.error(`  [ERROR] Failed to fetch upsets: ${err.message}`);
  }

  // 2. Fetch xG data
  try {
    const { xgData } = await getXgLeaderboard(50);
    let xgCount = 0;

    for (const entry of xgData) {
      if (!isTopTournament(entry.tournament, entry.category)) continue;

      // Quality filter
      const homeDiff = parseFloat(entry.homeXgDiff);
      const awayDiff = parseFloat(entry.awayXgDiff);
      const maxDiff = Math.max(homeDiff, awayDiff);
      const maxGoals = Math.max(entry.homeScore, entry.awayScore);

      if (maxDiff < XG_MIN_OVERPERFORMANCE) continue;
      if (maxGoals < XG_MIN_GOALS) continue;

      const overperformer = homeDiff >= awayDiff ? entry.home : entry.away;
      const key = dedupKey("xg", entry.id, overperformer);
      if (posted.has(key)) continue;

      tweetQueue.push({
        key,
        tweet: formatXgTweet(entry),
        priority: 3,
        label: "xG",
      });
      xgCount++;
    }

    console.log(
      `  xG: ${xgData.length} with data, ${xgCount} new tweet-worthy`
    );
  } catch (err) {
    console.error(`  [ERROR] Failed to fetch xG data: ${err.message}`);
  }

  // 3. Sort by priority and post
  tweetQueue.sort((a, b) => a.priority - b.priority);

  if (tweetQueue.length === 0) {
    console.log("  Nothing new to tweet this cycle.");
    return;
  }

  console.log(
    `\n  Tweet queue: ${tweetQueue.length} items (posting up to ${MAX_TWEETS_PER_CYCLE})`
  );

  let tweeted = 0;

  for (const item of tweetQueue) {
    if (tweeted >= MAX_TWEETS_PER_CYCLE) break;

    const success = await postTweet(client, item.tweet);
    if (success) {
      posted.add(item.key);
      tweeted++;

      // Delay between tweets
      if (tweeted < MAX_TWEETS_PER_CYCLE && tweeted < tweetQueue.length) {
        await new Promise((r) => setTimeout(r, TWEET_DELAY_MS));
      }
    }
  }

  console.log(
    `[${new Date().toISOString()}] Cycle done. Posted ${tweeted}/${tweetQueue.length}. Dedup set: ${posted.size} items.`
  );
}

// --- Entry point ---
async function main() {
  console.log("=== Upset MCP Twitter Bot ===");
  console.log(`Mode: ${DRY_RUN ? "🔸 DRY RUN" : "🟢 LIVE"}`);
  console.log(`Poll interval: ${POLL_INTERVAL_MS / 1000}s`);
  console.log(`Upset threshold: odds < ${UPSET_MAX_FAVORITE_ODDS}`);
  console.log(
    `xG threshold: +${XG_MIN_OVERPERFORMANCE} overperformance, min ${XG_MIN_GOALS} goals`
  );
  console.log(`Max tweets/cycle: ${MAX_TWEETS_PER_CYCLE}`);
  console.log(`Tournaments: ${[...TOP_TOURNAMENTS.keys()].join(", ")}`);

  const client = createTwitterClient();

  // Run immediately, then on interval
  await pollAndTweet(client);

  setInterval(() => {
    pollAndTweet(client).catch((err) => {
      console.error(`[FATAL] Poll cycle crashed: ${err.message}`);
    });
  }, POLL_INTERVAL_MS);
}

main().catch((err) => {
  console.error(`[FATAL] Bot failed to start: ${err.message}`);
  process.exit(1);
});
