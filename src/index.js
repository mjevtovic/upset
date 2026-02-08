#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  getLiveFootball,
  getScheduledEvents,
  getEventDetails,
  getEventStatistics,
  getEventIncidents,
  getEventLineups,
  getTournamentStandings,
  searchTeamOrPlayer,
  getTeamNextEvents,
  getTeamLastEvents,
  getTrendingEvents,
  getEventOdds,
  getUpsetMatches,
  getXgLeaderboard,
  TOURNAMENTS,
} from "./football-client.js";

const server = new McpServer({
  name: "upset-mcp",
  version: "1.0.0",
  description: "Live football scores, upset detection, xG leaderboard and match data",
});

// --- Tools ---

server.tool(
  "get_live_matches",
  "Get all currently live football matches with scores and status",
  {},
  async () => {
    try {
      const result = await getLiveFootball();
      return { content: [{ type: "text", text: result.text }] };
    } catch (error) {
      return { content: [{ type: "text", text: `Error fetching live matches: ${error.message}` }], isError: true };
    }
  }
);

server.tool(
  "get_matches_by_date",
  "Get all football matches scheduled for a specific date",
  { date: z.string().describe("Date in YYYY-MM-DD format (e.g. 2026-02-08)") },
  async ({ date }) => {
    try {
      const result = await getScheduledEvents(date);
      return { content: [{ type: "text", text: result.text }] };
    } catch (error) {
      return { content: [{ type: "text", text: `Error fetching matches: ${error.message}` }], isError: true };
    }
  }
);

server.tool(
  "get_match_details",
  "Get detailed information about a specific match by event ID",
  { event_id: z.number().describe("Event ID") },
  async ({ event_id }) => {
    try {
      const result = await getEventDetails(event_id);
      return { content: [{ type: "text", text: result.text }] };
    } catch (error) {
      return { content: [{ type: "text", text: `Error fetching match details: ${error.message}` }], isError: true };
    }
  }
);

server.tool(
  "get_match_statistics",
  "Get match statistics (possession, shots, corners, etc.)",
  { event_id: z.number().describe("Event ID") },
  async ({ event_id }) => {
    try {
      const result = await getEventStatistics(event_id);
      return { content: [{ type: "text", text: result.text }] };
    } catch (error) {
      return { content: [{ type: "text", text: `Error fetching statistics: ${error.message}` }], isError: true };
    }
  }
);

server.tool(
  "get_match_incidents",
  "Get match incidents (goals, cards, substitutions, VAR decisions)",
  { event_id: z.number().describe("Event ID") },
  async ({ event_id }) => {
    try {
      const result = await getEventIncidents(event_id);
      return { content: [{ type: "text", text: result.text }] };
    } catch (error) {
      return { content: [{ type: "text", text: `Error fetching incidents: ${error.message}` }], isError: true };
    }
  }
);

server.tool(
  "get_match_lineups",
  "Get lineups for a match (starting XI, substitutes, formations, ratings)",
  { event_id: z.number().describe("Event ID") },
  async ({ event_id }) => {
    try {
      const result = await getEventLineups(event_id);
      return { content: [{ type: "text", text: result.text }] };
    } catch (error) {
      return { content: [{ type: "text", text: `Error fetching lineups: ${error.message}` }], isError: true };
    }
  }
);

server.tool(
  "get_standings",
  "Get league/tournament standings table",
  {
    tournament: z
      .string()
      .describe(
        `Tournament slug. Available: ${Object.entries(TOURNAMENTS)
          .map(([slug, t]) => `"${slug}" (${t.name})`)
          .join(", ")}`
      ),
  },
  async ({ tournament }) => {
    try {
      const result = await getTournamentStandings(tournament);
      return { content: [{ type: "text", text: result.text }] };
    } catch (error) {
      return { content: [{ type: "text", text: `Error fetching standings: ${error.message}` }], isError: true };
    }
  }
);

server.tool(
  "search",
  "Search for teams or players by name",
  { query: z.string().describe("Search query (team or player name)") },
  async ({ query }) => {
    try {
      const result = await searchTeamOrPlayer(query);
      return { content: [{ type: "text", text: result.text }] };
    } catch (error) {
      return { content: [{ type: "text", text: `Error searching: ${error.message}` }], isError: true };
    }
  }
);

server.tool(
  "get_team_next_matches",
  "Get upcoming matches for a team (use 'search' tool first to find team ID)",
  { team_id: z.number().describe("Team ID") },
  async ({ team_id }) => {
    try {
      const result = await getTeamNextEvents(team_id);
      return { content: [{ type: "text", text: result.text }] };
    } catch (error) {
      return { content: [{ type: "text", text: `Error fetching next matches: ${error.message}` }], isError: true };
    }
  }
);

server.tool(
  "get_team_last_matches",
  "Get recent match results for a team (use 'search' tool first to find team ID)",
  { team_id: z.number().describe("Team ID") },
  async ({ team_id }) => {
    try {
      const result = await getTeamLastEvents(team_id);
      return { content: [{ type: "text", text: result.text }] };
    } catch (error) {
      return { content: [{ type: "text", text: `Error fetching last matches: ${error.message}` }], isError: true };
    }
  }
);

server.tool(
  "get_trending_matches",
  "Get currently trending/popular football matches",
  {},
  async () => {
    try {
      const result = await getTrendingEvents();
      return { content: [{ type: "text", text: result.text }] };
    } catch (error) {
      return { content: [{ type: "text", text: `Error fetching trending matches: ${error.message}` }], isError: true };
    }
  }
);

server.tool(
  "get_match_odds",
  "Get pre-match and live betting odds for a match (1X2, double chance, etc.)",
  { event_id: z.number().describe("Event ID") },
  async ({ event_id }) => {
    try {
      const result = await getEventOdds(event_id);
      return { content: [{ type: "text", text: result.text }] };
    } catch (error) {
      return { content: [{ type: "text", text: `Error fetching odds: ${error.message}` }], isError: true };
    }
  }
);

server.tool(
  "get_upset_matches",
  "Find live matches where the pre-match favorite is NOT leading. Checks odds, scores, and red cards. By default scans ALL in-progress matches (including 1st half). Set halftime_only=true to only show HT or later.",
  {
    max_favorite_odds: z
      .number()
      .optional()
      .default(1.5)
      .describe("Maximum decimal odds to consider a team as favorite (default: 1.5). Lower = stronger favorites only."),
    halftime_only: z
      .boolean()
      .optional()
      .default(false)
      .describe("If true, only show matches at halftime or later. If false (default), show all in-progress matches including 1st half."),
  },
  async ({ max_favorite_odds, halftime_only }) => {
    try {
      const result = await getUpsetMatches(max_favorite_odds, halftime_only);
      return { content: [{ type: "text", text: result.text }] };
    } catch (error) {
      return { content: [{ type: "text", text: `Error finding upsets: ${error.message}` }], isError: true };
    }
  }
);

server.tool(
  "get_xg_leaderboard",
  "Get expected goals (xG) leaderboard across all live matches. Shows which matches have the highest xG and whether teams are over/under-performing their xG.",
  {
    limit: z
      .number()
      .optional()
      .default(15)
      .describe("Max number of matches to show (default: 15, sorted by highest total xG)"),
  },
  async ({ limit }) => {
    try {
      const result = await getXgLeaderboard(limit);
      return { content: [{ type: "text", text: result.text }] };
    } catch (error) {
      return { content: [{ type: "text", text: `Error fetching xG data: ${error.message}` }], isError: true };
    }
  }
);

// --- Start server ---

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Upset MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
