# Upset MCP Server

MCP server for live football scores, upset detection, xG leaderboard, red card alerts, and match data.

## Tools

| Tool | Description |
|------|-------------|
| `get_live_matches` | All currently live football matches |
| `get_matches_by_date` | Matches for a specific date (YYYY-MM-DD) |
| `get_match_details` | Match details by event ID |
| `get_match_statistics` | Possession, shots, corners, etc. |
| `get_match_incidents` | Goals, cards, substitutions, VAR |
| `get_match_lineups` | Starting XI, subs, formations, ratings |
| `get_standings` | League table for major tournaments |
| `search` | Search teams or players by name |
| `get_team_next_matches` | Upcoming matches for a team |
| `get_team_last_matches` | Recent results for a team |
| `get_trending_matches` | Popular/trending matches |
| `get_match_odds` | Pre-match and live betting odds |
| `get_upset_matches` | Favorites not leading + red card alerts |
| `get_xg_leaderboard` | xG leaderboard with over/under performance |

## Supported Tournaments (for standings)

`premier-league`, `la-liga`, `bundesliga`, `serie-a`, `ligue-1`, `champions-league`, `europa-league`, `eredivisie`, `liga-portugal`, `mls`, `world-cup`

## Setup

```bash
npm install
```

## Claude Desktop Config

```json
{
  "mcpServers": {
    "upset": {
      "command": "node",
      "args": ["/path/to/upset-mcp/src/index.js"]
    }
  }
}
```

## Usage Examples

- "What football matches are live right now?"
- "Show me today's Premier League matches"
- "Get the Premier League standings"
- "Search for Arsenal and show their upcoming matches"
- "Show me current upsets — favorites not leading"
- "Give me the xG leaderboard for live matches"
