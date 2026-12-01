import { SportsGame } from "../api/sports-games";
import { TeamSlug, findLocalTeam, teamsMentionedIn } from "./localTeams";

export type SportsEventKind = "game" | "watch-party" | "tailgate";
export type GameSide = "home" | "away";

export interface SportsFacets {
  teams: TeamSlug[];
  kind: SportsEventKind | null;
  side: GameSide | null;
}

export interface SportsFilter {
  team: TeamSlug | null;
  // Hides away games only; watch parties and tailgates stay visible.
  homeOnly: boolean;
}

export const EMPTY_SPORTS_FACETS: SportsFacets = { teams: [], kind: null, side: null };
export const DEFAULT_SPORTS_FILTER: SportsFilter = { team: null, homeOnly: false };

const TAILGATE = /\btailgat(e|es|ing)\b/i;
const WATCH_PARTY = /\b(watch|viewing)\s+part(y|ies)\b|\bgame\s+watch\b|\bwatch\s+the\s+game\b/i;
// Keeps generic "watch party" listings (TV premieres, award shows) out of sports.
const SPORTS_CONTEXT =
  /\b(game|super bowl|football|basketball|hockey|baseball|soccer|playoffs?|nfl|nba|nhl|mlb|mls|usl|march madness|world cup|draft day)\b/i;

export function sportsFacetsForGame(game: SportsGame): SportsFacets {
  const home = findLocalTeam(game.sport, game.homeTeam);
  const away = findLocalTeam(game.sport, game.awayTeam);
  const teams = [home, away].filter((team): team is NonNullable<typeof team> => team != null).map((team) => team.slug);
  return {
    teams,
    kind: "game",
    side: home ? "home" : away ? "away" : null,
  };
}

export function sportsFacetsFromText(text: string | null | undefined): SportsFacets {
  if (!text) return EMPTY_SPORTS_FACETS;
  const teams = teamsMentionedIn(text);
  let kind: SportsEventKind | null = null;
  if (TAILGATE.test(text)) {
    kind = "tailgate";
  } else if (WATCH_PARTY.test(text) && (teams.length > 0 || SPORTS_CONTEXT.test(text))) {
    kind = "watch-party";
  }
  if (!teams.length && !kind) return EMPTY_SPORTS_FACETS;
  return { teams, kind, side: null };
}

export function isSportsRelated(facets: SportsFacets | null | undefined): boolean {
  return !!facets && (facets.teams.length > 0 || facets.kind !== null);
}

export function matchesSportsFilter(facets: SportsFacets | null | undefined, filter: SportsFilter): boolean {
  const value = facets || EMPTY_SPORTS_FACETS;
  if (filter.team && !value.teams.includes(filter.team)) return false;
  if (filter.homeOnly && value.kind === "game" && value.side !== "home") return false;
  return true;
}
