import { MAX_TWEET_LENGTH } from "./bot-config.js";

/**
 * Format an upset alert tweet.
 * 🚨 UPSET ALERT: Girona leading Barcelona 2-1 (67') | Barca had odds of 1.20 | La Liga
 */
export function formatUpsetTweet(upset) {
  const {
    home,
    away,
    homeScore,
    awayScore,
    matchMinute,
    favorite,
    favoritePosition,
    favoriteOdds,
    tournament,
  } = upset;

  const underdog = favoritePosition === "home" ? away : home;
  const favIsLosing =
    favoritePosition === "home" ? homeScore < awayScore : awayScore < homeScore;

  const verb = favIsLosing ? "leading" : "drawing with";
  const score = `${homeScore}-${awayScore}`;

  return truncate(
    `🚨 UPSET ALERT: ${underdog} ${verb} ${favorite} ${score} (${matchMinute}) | ${favorite} had odds of ${favoriteOdds} | ${tournament}`
  );
}

/**
 * Format a red card alert tweet.
 * 🟥 RED CARD: Sergio Ramos (Sevilla) sent off at 34' | Sevilla vs Real Madrid 0-1 | La Liga
 */
export function formatRedCardTweet(redCard) {
  const {
    player,
    teamName,
    cardTime,
    home,
    away,
    homeScore,
    awayScore,
    tournament,
    cardType,
  } = redCard;

  const cardEmoji = cardType === "2nd Yellow" ? "🟨🟥" : "🟥";
  const cardLabel = cardType === "2nd Yellow" ? "2ND YELLOW" : "RED CARD";

  return truncate(
    `${cardEmoji} ${cardLabel}: ${player} (${teamName}) sent off at ${cardTime} | ${home} vs ${away} ${homeScore}-${awayScore} | ${tournament}`
  );
}

/**
 * Format an xG overperformer tweet.
 * 📊 xG WATCH: Liverpool scoring 3 from just 0.85 xG (+2.15) vs Man City | Premier League
 */
export function formatXgTweet(xgEntry) {
  const {
    home,
    away,
    homeScore,
    awayScore,
    homeXg,
    awayXg,
    homeXgDiff,
    awayXgDiff,
    tournament,
  } = xgEntry;

  const homeDiff = parseFloat(homeXgDiff);
  const awayDiff = parseFloat(awayXgDiff);

  let team, goals, xg, diff, opponent;
  if (homeDiff >= awayDiff) {
    team = home;
    goals = homeScore;
    xg = homeXg.toFixed(2);
    diff = homeDiff.toFixed(2);
    opponent = away;
  } else {
    team = away;
    goals = awayScore;
    xg = awayXg.toFixed(2);
    diff = awayDiff.toFixed(2);
    opponent = home;
  }

  return truncate(
    `📊 xG WATCH: ${team} scoring ${goals} from just ${xg} xG (+${diff}) vs ${opponent} | ${tournament}`
  );
}

function truncate(tweet) {
  if (tweet.length <= MAX_TWEET_LENGTH) return tweet;
  return tweet.slice(0, MAX_TWEET_LENGTH - 1) + "…";
}
