const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:123.0) Gecko/20100101 Firefox/123.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.3 Safari/605.1.15",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:123.0) Gecko/20100101 Firefox/123.0",
];

const BASE_URL = "https://api.sofascore.com/api/v1";

function getRandomUserAgent() {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

function getHeaders() {
  return {
    "User-Agent": getRandomUserAgent(),
    Accept: "application/json",
    "Accept-Language": "en-US,en;q=0.9",
    "Accept-Encoding": "gzip, deflate, br",
    "Cache-Control": "no-cache",
    Referer: "https://www.sofascore.com/",
    Origin: "https://www.sofascore.com",
  };
}

async function fetchApi(endpoint) {
  const url = `${BASE_URL}${endpoint}`;
  const response = await fetch(url, { headers: getHeaders() });

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText} for ${url}`);
  }

  return response.json();
}

// --- Status helpers ---

const STATUS_MAP = {
  0: "Not Started",
  6: "1st Half",
  7: "2nd Half",
  31: "Halftime",
  100: "Ended",
  120: "Extra Time",
  110: "After Extra Time",
  80: "Penalties",
  70: "Cancelled",
  60: "Postponed",
  90: "Abandoned",
  91: "Interrupted",
  93: "Awarded",
};

function formatStatus(status) {
  if (!status) return "Unknown";
  const desc = status.description || STATUS_MAP[status.code] || `Code ${status.code}`;
  return desc;
}

function getMatchMinute(event) {
  const status = event.status;
  if (!status) return "?";
  if (status.code === 0) return "-";
  if (status.code === 31) return "HT";
  if (status.code === 100 || status.code === 110) return "FT";

  const time = event.time;
  if (!time || !time.currentPeriodStartTimestamp) return "?";

  const now = Math.floor(Date.now() / 1000);
  const elapsed = now - time.currentPeriodStartTimestamp;
  const baseMinutes = Math.floor(time.initial / 60);
  const minute = baseMinutes + Math.floor(elapsed / 60);

  // Cap at reasonable values
  if (status.code === 6) return Math.min(minute, 45) + "'"; // 1st half
  if (status.code === 7) return Math.min(minute, 90) + "'"; // 2nd half
  if (status.code === 120) return Math.min(minute, 120) + "'"; // extra time
  return minute + "'";
}

// --- Tournament IDs ---

export const TOURNAMENTS = {
  "premier-league": { id: 17, name: "Premier League", country: "England" },
  "la-liga": { id: 8, name: "La Liga", country: "Spain" },
  bundesliga: { id: 35, name: "Bundesliga", country: "Germany" },
  "serie-a": { id: 23, name: "Serie A", country: "Italy" },
  "ligue-1": { id: 34, name: "Ligue 1", country: "France" },
  "champions-league": { id: 7, name: "Champions League", country: "Europe" },
  "europa-league": { id: 679, name: "Europa League", country: "Europe" },
  eredivisie: { id: 37, name: "Eredivisie", country: "Netherlands" },
  "liga-portugal": { id: 238, name: "Liga Portugal", country: "Portugal" },
  mls: { id: 242, name: "MLS", country: "USA" },
  "world-cup": { id: 16, name: "World Cup", country: "International" },
};

// --- Format helpers ---

function formatEvent(event) {
  const home = event.homeTeam?.name || "Unknown";
  const away = event.awayTeam?.name || "Unknown";
  const homeScore = event.homeScore?.current ?? "-";
  const awayScore = event.awayScore?.current ?? "-";
  const status = formatStatus(event.status);
  const tournament = event.tournament?.name || "Unknown";
  const category = event.tournament?.category?.name || "";
  const startTime = event.startTimestamp
    ? new Date(event.startTimestamp * 1000).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : "";

  return {
    id: event.id,
    homeTeam: home,
    awayTeam: away,
    homeScore,
    awayScore,
    status,
    statusType: event.status?.type || "unknown",
    tournament,
    category,
    startTime,
    slug: event.slug || "",
  };
}

function formatEventText(event) {
  const e = formatEvent(event);
  const scoreLine =
    e.statusType === "notstarted"
      ? `${e.homeTeam} vs ${e.awayTeam}`
      : `${e.homeTeam} ${e.homeScore} - ${e.awayScore} ${e.awayTeam}`;
  return `${scoreLine}  [${e.status}]  (${e.tournament} - ${e.category})  ${e.startTime ? "KO: " + e.startTime : ""}`;
}

// --- API methods ---

export async function getLiveFootball() {
  const data = await fetchApi("/sport/football/events/live");
  const events = data.events || [];

  if (events.length === 0) {
    return { text: "No live football matches at the moment.", events: [] };
  }

  // Group by tournament
  const grouped = {};
  for (const event of events) {
    const key = `${event.tournament?.category?.name || "Other"} - ${event.tournament?.name || "Unknown"}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(event);
  }

  let text = `## Live Football Matches (${events.length} matches)\n\n`;
  for (const [tournament, matches] of Object.entries(grouped)) {
    text += `### ${tournament}\n`;
    for (const match of matches) {
      const e = formatEvent(match);
      const scoreLine = `${e.homeTeam} ${e.homeScore} - ${e.awayScore} ${e.awayTeam}`;
      text += `- ${scoreLine}  **[${e.status}]**  (ID: ${e.id})\n`;
    }
    text += "\n";
  }

  return { text, events: events.map(formatEvent) };
}

export async function getScheduledEvents(date) {
  const data = await fetchApi(`/sport/football/scheduled-events/${date}`);
  const events = data.events || [];

  if (events.length === 0) {
    return { text: `No football matches scheduled for ${date}.`, events: [] };
  }

  const grouped = {};
  for (const event of events) {
    const key = `${event.tournament?.category?.name || "Other"} - ${event.tournament?.name || "Unknown"}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(event);
  }

  let text = `## Football Matches for ${date} (${events.length} matches)\n\n`;
  for (const [tournament, matches] of Object.entries(grouped)) {
    text += `### ${tournament}\n`;
    for (const match of matches) {
      text += `- ${formatEventText(match)}  (ID: ${match.id})\n`;
    }
    text += "\n";
  }

  return { text, events: events.map(formatEvent) };
}

export async function getEventDetails(eventId) {
  const data = await fetchApi(`/event/${eventId}`);
  const event = data.event || data;
  const e = formatEvent(event);

  let text = `## Match Details\n\n`;
  text += `**${e.homeTeam}** ${e.homeScore} - ${e.awayScore} **${e.awayTeam}**\n`;
  text += `- Status: ${e.status}\n`;
  text += `- Tournament: ${e.tournament} (${e.category})\n`;
  text += `- Kick-off: ${e.startTime}\n`;

  if (event.venue) {
    text += `- Venue: ${event.venue.stadium?.name || event.venue.name || "N/A"}, ${event.venue.city?.name || ""}\n`;
  }

  if (event.homeScore) {
    const hs = event.homeScore;
    const as = event.awayScore;
    if (hs.period1 !== undefined) {
      text += `- Half-time: ${hs.period1 ?? "-"} - ${as.period1 ?? "-"}\n`;
    }
    if (hs.period2 !== undefined) {
      text += `- 2nd Half: ${hs.period2 ?? "-"} - ${as.period2 ?? "-"}\n`;
    }
  }

  if (event.roundInfo) {
    text += `- Round: ${event.roundInfo.round || event.roundInfo.name || "N/A"}\n`;
  }

  text += `- Event ID: ${event.id}\n`;

  return { text, event: e, raw: event };
}

export async function getEventStatistics(eventId) {
  const data = await fetchApi(`/event/${eventId}/statistics`);
  const allStats = data.statistics || [];

  if (allStats.length === 0) {
    return { text: "No statistics available for this match.", statistics: [] };
  }

  let text = `## Match Statistics (Event ${eventId})\n\n`;

  for (const period of allStats) {
    text += `### ${period.period || "All"}\n`;
    for (const group of period.groups || []) {
      text += `\n**${group.groupName}**\n`;
      for (const item of group.statisticsItems || []) {
        text += `- ${item.name}: ${item.home ?? "-"} | ${item.away ?? "-"}\n`;
      }
    }
    text += "\n";
  }

  return { text, statistics: allStats };
}

export async function getEventIncidents(eventId) {
  const data = await fetchApi(`/event/${eventId}/incidents`);
  const incidents = data.incidents || [];

  if (incidents.length === 0) {
    return { text: "No incidents recorded for this match.", incidents: [] };
  }

  let text = `## Match Incidents (Event ${eventId})\n\n`;

  for (const inc of incidents) {
    const time = inc.time ? `${inc.time}'` : "";
    const addedTime = inc.addedTime ? `+${inc.addedTime}` : "";

    if (inc.incidentType === "goal") {
      const scorer = inc.player?.name || "Unknown";
      const assist = inc.assist1?.name ? ` (assist: ${inc.assist1.name})` : "";
      const side = inc.isHome ? "HOME" : "AWAY";
      text += `- **GOAL** ${time}${addedTime} - ${scorer}${assist} [${side}]\n`;
    } else if (inc.incidentType === "card") {
      const player = inc.player?.name || "Unknown";
      const cardType = inc.incidentClass === "yellow" ? "Yellow Card" : "Red Card";
      text += `- ${cardType} ${time}${addedTime} - ${player}\n`;
    } else if (inc.incidentType === "substitution") {
      const playerIn = inc.playerIn?.name || "Unknown";
      const playerOut = inc.playerOut?.name || "Unknown";
      text += `- Substitution ${time}${addedTime} - IN: ${playerIn} / OUT: ${playerOut}\n`;
    } else if (inc.incidentType === "period") {
      text += `\n**--- ${inc.text || "Period"} ---**\n\n`;
    } else if (inc.incidentType === "varDecision") {
      text += `- VAR Decision ${time}${addedTime} - ${inc.incidentClass || ""}\n`;
    }
  }

  return { text, incidents };
}

export async function getEventLineups(eventId) {
  const data = await fetchApi(`/event/${eventId}/lineups`);

  if (!data.home && !data.away) {
    return { text: "No lineups available for this match.", lineups: null };
  }

  let text = `## Match Lineups (Event ${eventId})\n\n`;

  for (const side of ["home", "away"]) {
    const lineup = data[side];
    if (!lineup) continue;

    const teamName = side === "home" ? "Home Team" : "Away Team";
    text += `### ${teamName}\n`;

    if (lineup.formation) {
      text += `Formation: ${lineup.formation}\n`;
    }

    const starters = lineup.players?.filter((p) => !p.substitute) || [];
    const subs = lineup.players?.filter((p) => p.substitute) || [];

    if (starters.length > 0) {
      text += "\n**Starting XI:**\n";
      for (const p of starters) {
        const name = p.player?.name || "Unknown";
        const number = p.shirtNumber ? `#${p.shirtNumber}` : "";
        const pos = p.position ? ` (${p.position})` : "";
        const rating = p.statistics?.rating ? ` - Rating: ${Number(p.statistics.rating).toFixed(1)}` : "";
        text += `- ${number} ${name}${pos}${rating}\n`;
      }
    }

    if (subs.length > 0) {
      text += "\n**Substitutes:**\n";
      for (const p of subs) {
        const name = p.player?.name || "Unknown";
        const number = p.shirtNumber ? `#${p.shirtNumber}` : "";
        text += `- ${number} ${name}\n`;
      }
    }

    text += "\n";
  }

  return { text, lineups: data };
}

export async function getTournamentStandings(tournamentSlug) {
  const tournament = TOURNAMENTS[tournamentSlug];
  if (!tournament) {
    const available = Object.entries(TOURNAMENTS)
      .map(([slug, t]) => `- ${slug}: ${t.name} (${t.country})`)
      .join("\n");
    return {
      text: `Unknown tournament: "${tournamentSlug}". Available tournaments:\n${available}`,
      standings: null,
    };
  }

  // Get current season
  const seasonsData = await fetchApi(`/unique-tournament/${tournament.id}/seasons`);
  const currentSeason = seasonsData.seasons?.[0];
  if (!currentSeason) {
    return { text: `No seasons found for ${tournament.name}.`, standings: null };
  }

  const data = await fetchApi(
    `/unique-tournament/${tournament.id}/season/${currentSeason.id}/standings/total`
  );
  const standings = data.standings?.[0];

  if (!standings?.rows) {
    return { text: `No standings available for ${tournament.name}.`, standings: null };
  }

  let text = `## ${tournament.name} Standings (${currentSeason.name || currentSeason.year})\n\n`;
  text += `| Pos | Team | P | W | D | L | GF | GA | GD | Pts |\n`;
  text += `|-----|------|---|---|---|---|----|----|-----|-----|\n`;

  for (const row of standings.rows) {
    const gd = (row.scoresFor || 0) - (row.scoresAgainst || 0);
    const gdStr = gd > 0 ? `+${gd}` : `${gd}`;
    text += `| ${row.position} | ${row.team?.name || "?"} | ${row.matches || 0} | ${row.wins || 0} | ${row.draws || 0} | ${row.losses || 0} | ${row.scoresFor || 0} | ${row.scoresAgainst || 0} | ${gdStr} | ${row.points || 0} |\n`;
  }

  return { text, standings: standings.rows };
}

export async function searchTeamOrPlayer(query) {
  const data = await fetchApi(`/search/all?q=${encodeURIComponent(query)}`);

  let text = `## Search Results for "${query}"\n\n`;

  if (data.teams?.length) {
    text += `### Teams\n`;
    for (const team of data.teams.slice(0, 10)) {
      text += `- ${team.name} (ID: ${team.id}) - ${team.country?.name || "N/A"}\n`;
    }
    text += "\n";
  }

  if (data.players?.length) {
    text += `### Players\n`;
    for (const player of data.players.slice(0, 10)) {
      text += `- ${player.name} (ID: ${player.id}) - ${player.team?.name || "N/A"}\n`;
    }
    text += "\n";
  }

  if (!data.teams?.length && !data.players?.length) {
    text += "No results found.\n";
  }

  return { text, teams: data.teams || [], players: data.players || [] };
}

export async function getTeamNextEvents(teamId) {
  const data = await fetchApi(`/team/${teamId}/events/next/0`);
  const events = data.events || [];

  if (events.length === 0) {
    return { text: `No upcoming matches found for team ${teamId}.`, events: [] };
  }

  let text = `## Upcoming Matches (Team ${teamId})\n\n`;
  for (const event of events) {
    text += `- ${formatEventText(event)}  (ID: ${event.id})\n`;
  }

  return { text, events: events.map(formatEvent) };
}

export async function getTeamLastEvents(teamId) {
  const data = await fetchApi(`/team/${teamId}/events/last/0`);
  const events = data.events || [];

  if (events.length === 0) {
    return { text: `No recent matches found for team ${teamId}.`, events: [] };
  }

  let text = `## Recent Matches (Team ${teamId})\n\n`;
  for (const event of events.slice(-15)) {
    text += `- ${formatEventText(event)}  (ID: ${event.id})\n`;
  }

  return { text, events: events.map(formatEvent) };
}

export async function getTrendingEvents() {
  const data = await fetchApi("/sport/football/trending-events");
  const events = data.events || [];

  if (events.length === 0) {
    return { text: "No trending football events right now.", events: [] };
  }

  let text = `## Trending Football Matches\n\n`;
  for (const event of events) {
    text += `- ${formatEventText(event)}  (ID: ${event.id})\n`;
  }

  return { text, events: events.map(formatEvent) };
}

// --- Odds helpers ---

function fractionalToDecimal(frac) {
  if (!frac) return null;
  const parts = frac.split("/");
  if (parts.length !== 2) return parseFloat(frac) || null;
  return parseFloat(parts[0]) / parseFloat(parts[1]) + 1;
}

export async function getEventOdds(eventId) {
  const data = await fetchApi(`/event/${eventId}/odds/1/all`);
  const markets = data.markets || [];

  if (markets.length === 0) {
    return { text: `No odds available for event ${eventId}.`, odds: null };
  }

  // Find pre-match 1x2 market
  const preMatch = markets.find((m) => m.marketId === 1 && m.isLive === false);
  // Find live 1x2 market
  const live = markets.find((m) => m.marketId === 1 && m.isLive === true);

  let text = `## Odds (Event ${eventId})\n\n`;

  for (const [label, market] of [["Pre-match", preMatch], ["Live", live]]) {
    if (!market?.choices) continue;
    text += `**${label} 1X2:**\n`;
    for (const c of market.choices) {
      const opening = fractionalToDecimal(c.initialFractionalValue);
      const current = fractionalToDecimal(c.fractionalValue);
      const name = c.name === "1" ? "Home" : c.name === "2" ? "Away" : "Draw";
      text += `- ${name}: ${opening?.toFixed(2) || "?"} → ${current?.toFixed(2) || "?"}\n`;
    }
    text += "\n";
  }

  // Include other markets summary
  const otherMarkets = markets.filter((m) => m.marketId !== 1);
  if (otherMarkets.length > 0) {
    text += `**Other markets available:** ${[...new Set(otherMarkets.map((m) => m.marketName))].join(", ")}\n`;
  }

  return { text, markets };
}

export async function getUpsetMatches(maxFavoriteOdds = 1.5, halftimeOnly = false) {
  // Step 1: Get all live matches
  const data = await fetchApi("/sport/football/events/live");
  const events = data.events || [];

  // Step 2: Filter by match stage
  const inProgressCodes = halftimeOnly
    ? new Set([31, 7, 120, 80]) // HT or later only
    : new Set([6, 31, 7, 120, 80]); // All in-progress including 1st half
  const filtered = events.filter((e) => inProgressCodes.has(e.status?.code));

  if (filtered.length === 0) {
    return { text: "No live in-progress matches found.", upsets: [] };
  }

  // Step 3: Fetch odds + incidents in parallel batches
  const batchSize = 10;
  const combinedResults = [];

  for (let i = 0; i < filtered.length; i += batchSize) {
    const batch = filtered.slice(i, i + batchSize);
    const promises = batch.map(async (event) => {
      const [oddsResult, incidentsResult] = await Promise.all([
        fetchApi(`/event/${event.id}/odds/1/all`).catch(() => null),
        fetchApi(`/event/${event.id}/incidents`).catch(() => null),
      ]);
      return { event, odds: oddsResult, incidents: incidentsResult };
    });
    combinedResults.push(...(await Promise.all(promises)));
    if (i + batchSize < filtered.length) await new Promise((r) => setTimeout(r, 300));
  }

  // Step 4: Collect ALL red cards + find upsets
  const upsets = [];
  const allRedCards = [];

  for (const { event, odds, incidents } of combinedResults) {
    const homeScore = event.homeScore?.current ?? 0;
    const awayScore = event.awayScore?.current ?? 0;

    const matchMinute = getMatchMinute(event);

    // Extract red cards from every match (independent of odds/favorite)
    for (const inc of incidents?.incidents || []) {
      if (inc.incidentType === "card" && (inc.incidentClass === "red" || inc.incidentClass === "yellowRed")) {
        allRedCards.push({
          eventId: event.id,
          home: event.homeTeam?.name,
          away: event.awayTeam?.name,
          homeScore,
          awayScore,
          matchMinute,
          status: formatStatus(event.status),
          tournament: event.tournament?.name,
          category: event.tournament?.category?.name,
          player: inc.player?.name || "Unknown",
          cardTime: `${inc.time ? inc.time + "'" : ""}${inc.addedTime ? "+" + inc.addedTime : ""}`,
          side: inc.isHome ? "HOME" : "AWAY",
          teamName: inc.isHome ? event.homeTeam?.name : event.awayTeam?.name,
          cardType: inc.incidentClass === "yellowRed" ? "2nd Yellow" : "Red",
        });
      }
    }

    // Upset detection (needs odds)
    if (!odds?.markets) continue;

    const preMatchMarket = odds.markets.find((m) => m.marketId === 1 && m.isLive === false);
    if (!preMatchMarket?.choices) continue;

    let homeOdds = null;
    let awayOdds = null;
    let drawOdds = null;

    for (const choice of preMatchMarket.choices) {
      const dec = fractionalToDecimal(choice.initialFractionalValue);
      if (choice.name === "1") homeOdds = dec;
      if (choice.name === "2") awayOdds = dec;
      if (choice.name === "X") drawOdds = dec;
    }

    if (!homeOdds && !awayOdds) continue;

    let favorite = null;
    let favoriteOdds = null;
    let favoriteScore = null;
    let opponentScore = null;
    let favoriteName = null;

    if (homeOdds && homeOdds < maxFavoriteOdds) {
      favorite = "home";
      favoriteOdds = homeOdds;
      favoriteName = event.homeTeam?.name;
      favoriteScore = homeScore;
      opponentScore = awayScore;
    } else if (awayOdds && awayOdds < maxFavoriteOdds) {
      favorite = "away";
      favoriteOdds = awayOdds;
      favoriteName = event.awayTeam?.name;
      favoriteScore = awayScore;
      opponentScore = homeScore;
    }

    if (!favorite) continue;

    // Favorite NOT leading
    if (favoriteScore <= opponentScore) {
      upsets.push({
        id: event.id,
        home: event.homeTeam?.name,
        away: event.awayTeam?.name,
        homeScore,
        awayScore,
        matchMinute,
        status: formatStatus(event.status),
        tournament: event.tournament?.name,
        category: event.tournament?.category?.name,
        favorite: favoriteName,
        favoritePosition: favorite,
        favoriteOdds: favoriteOdds?.toFixed(2),
        opponentOdds: (favorite === "home" ? awayOdds : homeOdds)?.toFixed(2),
        drawOdds: drawOdds?.toFixed(2),
      });
    }
  }

  // Sort upsets by strongest favorite first
  upsets.sort((a, b) => parseFloat(a.favoriteOdds) - parseFloat(b.favoriteOdds));

  // Build output
  const stageLabel = halftimeOnly ? "at HT or later" : "all in-progress";
  let text = "";

  // --- Red Cards section ---
  if (allRedCards.length > 0) {
    text += `## Red Card Alert (${allRedCards.length} red cards across all live matches)\n\n`;
    text += `| Match | Score | Match Min | Player | Card | Team | Card Min | Tournament |\n`;
    text += `|-------|-------|-----------|--------|------|------|----------|------------|\n`;
    for (const rc of allRedCards) {
      text += `| ${rc.home} vs ${rc.away} | ${rc.homeScore}-${rc.awayScore} | ${rc.matchMinute} | ${rc.player} | ${rc.cardType} | ${rc.teamName} (${rc.side}) | ${rc.cardTime} | ${rc.tournament} |\n`;
    }
    text += "\n---\n\n";
  } else {
    text += `## Red Card Alert\nNo red cards in any live match right now.\n\n---\n\n`;
  }

  // --- Upsets section ---
  if (upsets.length > 0) {
    text += `## Upset Alert: Favorites Not Leading (${upsets.length} matches)\n`;
    text += `*Checked ${filtered.length} live matches (${stageLabel}). Favorite = pre-match odds < ${maxFavoriteOdds}*\n\n`;
    text += `| Match | Score | Min | Favorite | Fav Odds | Opp Odds | Tournament |\n`;
    text += `|-------|-------|-----|----------|----------|----------|------------|\n`;

    for (const u of upsets) {
      const losing =
        (u.favoritePosition === "home" && u.homeScore < u.awayScore) ||
        (u.favoritePosition === "away" && u.awayScore < u.homeScore);
      const indicator = losing ? " LOSING" : " DRAWING";
      text += `| ${u.home} vs ${u.away} | ${u.homeScore}-${u.awayScore} | ${u.matchMinute} | ${u.favorite} (${u.favoritePosition})${indicator} | ${u.favoriteOdds} | ${u.opponentOdds || "?"} | ${u.tournament} |\n`;
    }
  } else {
    text += `## Upset Alert\nNo upsets found. Checked ${filtered.length} live matches (${stageLabel}, favorite threshold: odds < ${maxFavoriteOdds}).\n`;
  }

  return { text, upsets, redCards: allRedCards };
}

export async function getXgLeaderboard(limit = 15) {
  // Step 1: Get all live matches
  const data = await fetchApi("/sport/football/events/live");
  const events = data.events || [];

  // Step 2: Filter in-progress matches only
  const inProgressCodes = new Set([6, 31, 7, 120, 80]);
  const filtered = events.filter((e) => inProgressCodes.has(e.status?.code));

  if (filtered.length === 0) {
    return { text: "No live in-progress matches found.", xgData: [] };
  }

  // Step 3: Fetch statistics for all matches in parallel batches
  const batchSize = 10;
  const statsResults = [];

  for (let i = 0; i < filtered.length; i += batchSize) {
    const batch = filtered.slice(i, i + batchSize);
    const promises = batch.map(async (event) => {
      try {
        const statsData = await fetchApi(`/event/${event.id}/statistics`);
        return { event, stats: statsData };
      } catch {
        return { event, stats: null };
      }
    });
    statsResults.push(...(await Promise.all(promises)));
    if (i + batchSize < filtered.length) await new Promise((r) => setTimeout(r, 300));
  }

  // Step 4: Extract xG from each match
  const xgData = [];

  for (const { event, stats } of statsResults) {
    if (!stats?.statistics) continue;

    // Find "Expected goals" in ALL period
    for (const period of stats.statistics) {
      if (period.period !== "ALL") continue;
      for (const group of period.groups || []) {
        for (const item of group.statisticsItems || []) {
          if (item.name === "Expected goals") {
            const homeXg = parseFloat(item.home) || 0;
            const awayXg = parseFloat(item.away) || 0;
            const homeScore = event.homeScore?.current ?? 0;
            const awayScore = event.awayScore?.current ?? 0;
            const matchMinute = getMatchMinute(event);
            const totalXg = homeXg + awayXg;

            xgData.push({
              id: event.id,
              home: event.homeTeam?.name,
              away: event.awayTeam?.name,
              homeScore,
              awayScore,
              homeXg,
              awayXg,
              totalXg,
              matchMinute,
              status: formatStatus(event.status),
              tournament: event.tournament?.name,
              category: event.tournament?.category?.name,
              homeXgDiff: (homeScore - homeXg).toFixed(2),
              awayXgDiff: (awayScore - awayXg).toFixed(2),
            });
          }
        }
      }
    }
  }

  if (xgData.length === 0) {
    return {
      text: `No xG data available. Checked ${filtered.length} live matches (many lower leagues don't have xG).`,
      xgData: [],
    };
  }

  // Sort by total xG descending
  xgData.sort((a, b) => b.totalXg - a.totalXg);
  const top = xgData.slice(0, limit);

  let text = `## Expected Goals (xG) Leaderboard - Live Matches\n`;
  text += `*Found xG data for ${xgData.length} out of ${filtered.length} live matches*\n\n`;
  text += `| Match | Score | Min | Home xG | Away xG | Total xG | Home Over/Under | Away Over/Under | Tournament |\n`;
  text += `|-------|-------|-----|---------|---------|----------|-----------------|-----------------|------------|\n`;

  for (const x of top) {
    const homeDiff = parseFloat(x.homeXgDiff);
    const awayDiff = parseFloat(x.awayXgDiff);
    const homeIndicator = homeDiff > 0 ? `+${x.homeXgDiff}` : x.homeXgDiff;
    const awayIndicator = awayDiff > 0 ? `+${x.awayXgDiff}` : x.awayXgDiff;
    text += `| ${x.home} vs ${x.away} | ${x.homeScore}-${x.awayScore} | ${x.matchMinute} | ${x.homeXg.toFixed(2)} | ${x.awayXg.toFixed(2)} | ${x.totalXg.toFixed(2)} | ${homeIndicator} | ${awayIndicator} | ${x.tournament} |\n`;
  }

  return { text, xgData };
}
