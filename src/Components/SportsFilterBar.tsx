import React from "react";
import { Image, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { theme } from "../colors";
import { LOCAL_TEAMS, LocalTeam, TeamSlug } from "../utils/localTeams";
import { SportsFilter } from "../utils/eventFacets";

const LEAGUE_ICONS: Record<LocalTeam["league"], React.ComponentProps<typeof MaterialCommunityIcons>["name"]> = {
  nfl: "football",
  nba: "basketball",
  nhl: "hockey-puck",
  mlb: "baseball",
  usl: "soccer",
};

const LOGO_SIZE = 60;

interface SportsFilterBarProps {
  filter: SportsFilter;
  counts: { all: number; byTeam: Partial<Record<TeamSlug, number>> };
  onChange: (filter: SportsFilter) => void;
}

const countLabel = (count: number) => (count === 1 ? "1 event" : `${count} events`);

const TeamLogo = ({ team }: { team: LocalTeam }) => {
  const [failed, setFailed] = React.useState(false);
  if (failed) {
    return (
      <View style={[styles.monogram, { backgroundColor: team.color }]}>
        <Text style={styles.monogramText}>{team.short.slice(0, 1)}</Text>
      </View>
    );
  }
  return (
    <Image
      source={{ uri: team.logo }}
      style={styles.logoImage}
      resizeMode="contain"
      onError={() => setFailed(true)}
      accessibilityIgnoresInvertColors
    />
  );
};

interface TileProps {
  label: string;
  count: number;
  selected: boolean;
  color: string;
  onPress: () => void;
  accessibilityLabel: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}

const Tile = ({ label, count, selected, color, onPress, accessibilityLabel, badge, children }: TileProps) => (
  <TouchableOpacity
    style={[styles.tile, selected && { borderColor: color, backgroundColor: `${color}33` }]}
    onPress={onPress}
    activeOpacity={0.8}
    accessibilityRole="button"
    accessibilityState={{ selected }}
    accessibilityLabel={accessibilityLabel}
  >
    <View style={[styles.logoCircle, count === 0 && !selected && styles.logoDimmed]}>
      {children}
      {badge}
      {selected && (
        <View style={[styles.check, { backgroundColor: color }]}>
          <Ionicons name="checkmark" size={12} color="#fff" />
        </View>
      )}
    </View>
    <Text style={[styles.tileLabel, selected && styles.tileLabelOn]} numberOfLines={1}>
      {label}
    </Text>
    <Text style={styles.tileCount}>{countLabel(count)}</Text>
  </TouchableOpacity>
);

export const SportsFilterBar = ({ filter, counts, onChange }: SportsFilterBarProps) => {
  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        <Tile
          label="All teams"
          count={counts.all}
          selected={filter.team === null}
          color={theme.primary}
          onPress={() => onChange({ ...filter, team: null })}
          accessibilityLabel={`All teams, ${countLabel(counts.all)}`}
        >
          <MaterialCommunityIcons name="trophy" size={30} color={theme.primary} />
        </Tile>
        {LOCAL_TEAMS.map((team) => {
          const selected = filter.team === team.slug;
          const count = counts.byTeam[team.slug] ?? 0;
          return (
            <Tile
              key={team.slug}
              label={team.short}
              count={count}
              selected={selected}
              color={team.color}
              onPress={() => onChange({ ...filter, team: selected ? null : team.slug })}
              accessibilityLabel={`${team.name}, ${countLabel(count)}`}
              badge={
                <View style={[styles.leagueBadge, { backgroundColor: team.color }]}>
                  <MaterialCommunityIcons name={LEAGUE_ICONS[team.league]} size={11} color="#fff" />
                </View>
              }
            >
              <TeamLogo team={team} />
            </Tile>
          );
        })}
      </ScrollView>
      <View style={styles.toggleRow}>
        <Ionicons name="home" size={16} color={filter.homeOnly ? theme.primaryLight : theme.textSecondary} />
        <View style={styles.toggleText}>
          <Text style={styles.toggleLabel}>{filter.homeOnly ? "Home games only" : "All games"}</Text>
          <Text style={styles.toggleHint}>
            {filter.homeOnly ? "Away games hidden · watch parties stay" : "Includes away games and watch parties"}
          </Text>
        </View>
        <Switch
          value={filter.homeOnly}
          onValueChange={(homeOnly) => onChange({ ...filter, homeOnly })}
          trackColor={{ false: theme.borderLight, true: theme.primary }}
          thumbColor="#fff"
          accessibilityLabel="Home games only"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    paddingTop: 12,
    gap: 10,
  },
  row: {
    paddingHorizontal: 16,
    gap: 10,
  },
  tile: {
    width: 88,
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: theme.border,
    backgroundColor: theme.surface,
  },
  logoCircle: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  logoDimmed: {
    opacity: 0.45,
  },
  logoImage: {
    width: LOGO_SIZE - 14,
    height: LOGO_SIZE - 14,
  },
  monogram: {
    width: LOGO_SIZE - 10,
    height: LOGO_SIZE - 10,
    borderRadius: (LOGO_SIZE - 10) / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  monogramText: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "800",
  },
  leagueBadge: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  check: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  tileLabel: {
    marginTop: 8,
    color: theme.text,
    fontSize: 13,
    fontWeight: "700",
  },
  tileLabelOn: {
    color: "#fff",
  },
  tileCount: {
    marginTop: 2,
    color: theme.textTertiary,
    fontSize: 11,
    fontWeight: "500",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  toggleText: {
    flex: 1,
  },
  toggleLabel: {
    color: theme.text,
    fontSize: 14,
    fontWeight: "600",
  },
  toggleHint: {
    color: theme.textTertiary,
    fontSize: 12,
    marginTop: 1,
  },
});
