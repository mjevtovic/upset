// --- Bot Configuration ---

// Only tweet about matches from these top tournaments.
// Uses "tournament:category" format to disambiguate (e.g. French Ligue 1 vs Tunisian Ligue 1)
export const TOP_TOURNAMENTS = new Map([
  ["Premier League:England", true],
  ["La Liga:Spain", true],
  ["Bundesliga:Germany", true],
  ["Serie A:Italy", true],
  ["Ligue 1:France", true],
  ["Champions League:Europe", true],
  ["Europa League:Europe", true],
  ["Eredivisie:Netherlands", true],
  ["Liga Portugal:Portugal", true],
  ["MLS:USA", true],
  ["World Cup:International", true],
  // Add more as needed
]);

// Polling interval in milliseconds
export const POLL_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

// Upset detection: favorite must have had pre-match odds below this threshold
export const UPSET_MAX_FAVORITE_ODDS = 1.5;

// xG: minimum overperformance (goals minus xG) to be tweet-worthy
export const XG_MIN_OVERPERFORMANCE = 1.0;

// xG: minimum goals scored by the overperforming team
export const XG_MIN_GOALS = 2;

// Maximum tweets posted per polling cycle (rate limit safety)
export const MAX_TWEETS_PER_CYCLE = 3;

// Delay between tweets in milliseconds (be polite to the API)
export const TWEET_DELAY_MS = 2000;

// Maximum tweet length
export const MAX_TWEET_LENGTH = 280;
