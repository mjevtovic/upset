// --- Bot Configuration ---

// Only tweet about matches from these tournaments.
// Uses "tournament:category" format to disambiguate (e.g. French Ligue 1 vs Tunisian Ligue 1)
export const TOP_TOURNAMENTS = new Map([
  // --- Tier 1: Top 5 leagues ---
  ["Premier League:England", true],
  ["LaLiga:Spain", true],
  ["Bundesliga:Germany", true],
  ["Serie A:Italy", true],
  ["Ligue 1:France", true],

  // --- Tier 2: Major European leagues ---
  ["VriendenLoterij Eredivisie:Netherlands", true],
  ["Liga Portugal Betclic:Portugal", true],
  ["Pro League:Belgium", true],
  ["Swiss Super League:Switzerland", true],
  ["Austrian Bundesliga:Austria", true],
  ["Danish Superliga:Denmark", true],
  ["Ekstraklasa:Poland", true],
  ["Stoiximan Super League:Greece", true],
  ["Trendyol Süper Lig:Turkey", true],
  ["Mozzart Bet Superliga:Serbia", true],
  ["HNL:Croatia", true],
  ["NB I:Hungary", true],
  ["PrvaLiga:Slovenia", true],
  ["Czech First League:Czech Republic", true],
  ["Scottish Premiership:Scotland", true],
  ["Niké Liga:Slovakia", true],
  ["Superliga:Romania", true],
  ["Parva Liga:Bulgaria", true],
  ["Premier Division:Ireland", true],

  // --- Second divisions ---
  ["Championship:England", true],
  ["2. Bundesliga:Germany", true],
  ["LaLiga 2:Spain", true],
  ["Serie B:Italy", true],
  ["Ligue 2:France", true],
  ["Eerste Divisie:Netherlands", true],
  ["Challenge League:Switzerland", true],
  ["Liga Portugal 2:Portugal", true],
  ["Challenger Pro League:Belgium", true],
  ["1. Lig:Turkey", true],
  ["Championship:Scotland", true],

  // --- Domestic cups ---
  ["FA Cup:England", true],
  ["Copa del Rey:Spain", true],
  ["DFB Pokal:Germany", true],
  ["Coppa Italia:Italy", true],
  ["Scottish Cup:Scotland", true],
  ["Beker van Belgie:Belgium", true],
  ["Oddset Pokalen:Denmark", true],

  // --- European cups ---
  ["Champions League:Europe", true],
  ["Europa League:Europe", true],
  ["Conference League:Europe", true],

  // --- International ---
  ["World Cup:International", true],

  // --- South America ---
  ["Liga Profesional de Fútbol, Apertura:Argentina", true],
  ["Brasileirão Betano:Brazil", true],
  ["Liga AUF Uruguaya, Apertura:Uruguay", true],
  ["Liga DIMAYOR, Apertura:Colombia", true],
  ["Liga de Primera:Chile", true],
  ["División de Honor, Apertura:Paraguay", true],
  ["CONMEBOL Libertadores, Qualification:South America", true],

  // --- North & Central America ---
  ["MLS:USA", true],
  ["Liga MX, Clausura:Mexico", true],
  ["CONCACAF Champions Cup:North & Central America", true],

  // --- Africa ---
  ["CAF Champions League, Group A:Africa", true],
  ["CAF Champions League, Group B:Africa", true],
  ["CAF Champions League, Group C:Africa", true],
  ["CAF Champions League, Group D:Africa", true],
  ["CAF Confederations Cup, Group A:Africa", true],
  ["CAF Confederations Cup, Group B:Africa", true],
  ["CAF Confederations Cup, Group C:Africa", true],
  ["CAF Confederations Cup, Group D:Africa", true],

  // --- Asia ---
  ["Saudi Pro League:Saudi Arabia", true],
  ["AFC Champions League Elite, East Region:Asia", true],
  ["AFC Champions League Elite, West Region:Asia", true],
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
