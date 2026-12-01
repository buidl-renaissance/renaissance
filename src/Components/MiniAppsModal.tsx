import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SectionList,
  Image,
  ActivityIndicator,
} from "react-native";
import { DismissibleScrollModal } from "./DismissibleScrollModal";
import { theme } from "../colors";
import { useRegistryApps } from "../hooks/useRegistryApps";
import { CatalogApp, CatalogSection } from "../api/registry";

const AppIcon = ({ app }: { app: CatalogApp }) => {
  const [imageError, setImageError] = React.useState(false);
  const showImage = !!app.iconUrl && !imageError;

  return (
    <View style={[styles.appIconContainer, { backgroundColor: app.color }]}>
      {showImage ? (
        <Image
          source={{ uri: app.iconUrl as string }}
          style={styles.appImage}
          onError={() => setImageError(true)}
        />
      ) : (
        <Text style={styles.appIcon}>{app.icon}</Text>
      )}
    </View>
  );
};

interface MiniAppsModalProps {
  isVisible: boolean;
  onClose: () => void;
  onOpenApp: (app: CatalogApp) => void;
}

export const MiniAppsModal: React.FC<MiniAppsModalProps> = ({
  isVisible,
  onClose,
  onOpenApp,
}) => {
  const { sections, loading, error, refresh } = useRegistryApps();

  React.useEffect(() => {
    if (isVisible) {
      refresh(false);
    }
  }, [isVisible, refresh]);

  const renderSectionHeader = ({ section }: { section: CatalogSection }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{section.title}</Text>
    </View>
  );

  const renderItem = ({ item }: { item: CatalogApp }) => (
    <TouchableOpacity
      style={styles.appCard}
      onPress={() => onOpenApp(item)}
      activeOpacity={0.7}
    >
      <AppIcon app={item} />
      <View style={styles.appInfo}>
        <Text style={styles.appName}>{item.name}</Text>
        {!!item.description && (
          <Text style={styles.appDescription} numberOfLines={2}>
            {item.description}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <DismissibleScrollModal
      isVisible={isVisible}
      onClose={onClose}
      title="App Blocks"
    >
      {({ onScroll, scrollEnabled }) => {
        if (loading && sections.length === 0) {
          return (
            <View style={styles.status}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={styles.statusText}>Loading apps…</Text>
            </View>
          );
        }

        if (error && sections.length === 0) {
          return (
            <View style={styles.status}>
              <Text style={styles.statusText}>Couldn’t load the registry.</Text>
              <TouchableOpacity onPress={() => refresh()} activeOpacity={0.7}>
                <Text style={styles.retry}>Try again</Text>
              </TouchableOpacity>
            </View>
          );
        }

        return (
          <SectionList
            sections={sections}
            onScroll={onScroll}
            scrollEnabled={scrollEnabled}
            scrollEventThrottle={16}
            contentContainerStyle={styles.listContent}
            stickySectionHeadersEnabled={false}
            renderSectionHeader={renderSectionHeader}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={
              <Text style={styles.statusText}>No apps in the registry yet.</Text>
            }
          />
        );
      }}
    </DismissibleScrollModal>
  );
};

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },
  sectionHeader: {
    paddingTop: 16,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  appCard: {
    backgroundColor: theme.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  appIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  appIcon: {
    fontSize: 28,
  },
  appImage: {
    width: 56,
    height: 56,
    borderRadius: 14,
    resizeMode: "cover",
  },
  appInfo: {
    flex: 1,
    marginLeft: 14,
  },
  appName: {
    fontSize: 18,
    fontWeight: "600",
    color: theme.text,
  },
  appDescription: {
    fontSize: 13,
    color: theme.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  status: {
    paddingHorizontal: 24,
    paddingTop: 48,
    alignItems: "center",
    gap: 12,
  },
  statusText: {
    fontSize: 15,
    color: theme.textSecondary,
    textAlign: "center",
  },
  retry: {
    fontSize: 15,
    fontWeight: "600",
    color: theme.primary ?? "#8B5CF6",
  },
});
