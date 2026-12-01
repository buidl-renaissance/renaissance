export type TeamSlug = "lions" | "pistons" | "red-wings" | "tigers" | "detroit-city-fc";

export interface LocalTeam {
  slug: TeamSlug;
  name: string;
  short: string;
  league: "nfl" | "nba" | "nhl" | "mlb" | "usl";
  // ESPN team ids collide across leagues (Lions and Pistons are both "8"), so always match on league + id.
  espnTeamId?: string;
  color: string;
  logo: string;
  keywords: RegExp[];
}

const mentions = (short: string, full: string): RegExp[] => [
  new RegExp(`\\b${full}\\b`, "i"),
  new RegExp(`\\b${short}\\s+(game|games|watch|viewing|tailgate|tailgating|fans?|vs\\.?|v\\.?|kickoff|playoffs?|home opener|opening day)\\b`, "i"),
  new RegExp(`\\b(vs\\.?|v\\.?|versus)\\s+(the\\s+)?${short}\\b`, "i"),
  new RegExp(`\\bgo\\s+${short}\\b`, "i"),
];

export const LOCAL_TEAMS: LocalTeam[] = [
  {
    slug: "lions",
    name: "Detroit Lions",
    short: "Lions",
    league: "nfl",
    espnTeamId: "8",
    color: "#0076B6",
    logo: "https://a.espncdn.com/i/teamlogos/nfl/500/det.png",
    keywords: mentions("lions", "detroit lions"),
  },
  {
    slug: "pistons",
    name: "Detroit Pistons",
    short: "Pistons",
    league: "nba",
    espnTeamId: "8",
    color: "#C8102E",
    logo: "https://a.espncdn.com/i/teamlogos/nba/500/det.png",
    keywords: [/\bpistons\b/i],
  },
  {
    slug: "red-wings",
    name: "Detroit Red Wings",
    short: "Red Wings",
    league: "nhl",
    espnTeamId: "5",
    color: "#CE1126",
    logo: "https://a.espncdn.com/i/teamlogos/nhl/500/det.png",
    keywords: [/\bred\s?wings\b/i],
  },
  {
    slug: "tigers",
    name: "Detroit Tigers",
    short: "Tigers",
    league: "mlb",
    espnTeamId: "6",
    color: "#0C2340",
    logo: "https://a.espncdn.com/i/teamlogos/mlb/500/det.png",
    keywords: mentions("tigers", "detroit tigers"),
  },
  {
    // The sports games feed has no USL games yet, so this team is only matched from event text.
    slug: "detroit-city-fc",
    name: "Detroit City FC",
    short: "City FC",
    league: "usl",
    espnTeamId: "19179",
    color: "#7A1F2B",
    logo: "https://a.espncdn.com/i/teamlogos/soccer/500/19179.png",
    keywords: [/\bdetroit city f\.?c\.?\b/i, /\bdcfc\b/i, /\bcity fc\b/i],
  },
];

export const LOCAL_TEAMS_BY_SLUG: Record<TeamSlug, LocalTeam> = LOCAL_TEAMS.reduce(
  (acc, team) => ({ ...acc, [team.slug]: team }),
  {} as Record<TeamSlug, LocalTeam>,
);

export function findLocalTeam(
  league: string | null | undefined,
  team: { teamId?: string | null; displayName?: string | null } | null | undefined,
): LocalTeam | null {
  if (!team) return null;
  const sport = (league || "").toLowerCase();
  const byId = LOCAL_TEAMS.find(
    (local) => local.league === sport && local.espnTeamId != null && String(team.teamId) === local.espnTeamId,
  );
  if (byId) return byId;
  const name = (team.displayName || "").toLowerCase();
  return LOCAL_TEAMS.find((local) => name === local.name.toLowerCase()) || null;
}

export function teamsMentionedIn(text: string | null | undefined): TeamSlug[] {
  if (!text) return [];
  return LOCAL_TEAMS.filter((team) => team.keywords.some((pattern) => pattern.test(text))).map((team) => team.slug);
}
