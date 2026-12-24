import React from "react";
import {
  Dimensions,
  ScrollView,
  SectionList,
  StyleSheet,
  Image,
  Text,
  View,
  Platform,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import Svg, { Defs, LinearGradient, Stop, Rect } from "react-native-svg";

import { HeroBanner } from "../Components/HeroBanner";

import { getProvider } from "../utils/web3";

import Icon, { IconTypes } from "../Components/Icon";
import { Ionicons } from "@expo/vector-icons";
import { HeaderTitleImage } from "../Components/HeaderTitleImage";
import { SuggestedActivities } from "../Components/SuggestedActivities";
import { theme } from "../colors";
import { FloatingButton } from "../Components/FloatingButton";
import { FloatingProfileButton } from "../Components/FloatingProfileButton";
import { FloatingActionButtons } from "../Components/FloatingActionButtons";
import { SectionTitle } from "../Components/SectionTitle";
import { MiniAppsGrid } from "../Components/MiniAppsGrid";
import { MiniApp } from "../interfaces";
import { EventForecast } from "../Components/EventForecast";
import { getBookmarkStatusForWebEvent, getBookmarks } from "../utils/bookmarks";
import { getGoingStatusForWebEvent, getGoingEvents } from "../utils/rsvp";
import { EventRegister } from "react-native-event-listeners";
import { useFocusEffect } from "@react-navigation/native";

import moment, { weekdays } from "moment";
import EventPopup from "../Components/EventPopup";

import { DAArtwork, DAEvent, DAFlyer, Weather, RenaissanceEvent } from "../interfaces";
import { TouchableOpacity } from "react-native-gesture-handler";
import { getWallet } from "../utils/wallet";
import { Activities } from "../Components/Activities";
import { GrantOpportunities } from "../Components/GrantOpportunities";
import { Button } from "../Components/Button";
import { useAllEvents } from "../hooks/useAllEvents";
import { useEthDenverEvents } from "../hooks/useEthDenverEvents";
import { useDenverEvents, type DenverEvent } from "../hooks/useDenverEvents";
import { useWeather } from "../hooks/useWeather";
import { useContact } from "../hooks/useContact";
import { useFlyers } from "../hooks/useFlyers";
import { useFeaturedRAEvents } from "../hooks/useFeaturedRAEvents";
import { useAuth } from "../context/Auth";
import { useTenant } from "../context/TenantContext";
// Wallet functionality hidden for now
// import { useUSDCBalance } from "../hooks/useUSDCBalance";
import { FlyerCard } from "../Components/FlyerCard";
import { SectionHeader } from "../Components/SectionHeader";
import * as Linking from "expo-linking";
import { AudioRecorder } from "../Components/AudioRecorder";
import { ContentView } from "../Components/ContentView";
import { EventsSectionList } from "../Components/EventsSectionList";
import { InstagramPostModal } from "../Components/InstagramPostModal";
import { DAEventModal } from "../Components/DAEventModal";
import { EventWebModal } from "../Components/EventWebModal";
import { QRCodeModal } from "../Components/QRCodeModal";
import { BookmarksModal } from "../Components/BookmarksModal";
import { ConnectionsModal } from "../Components/ConnectionsModal";
import { MiniAppsModal } from "../Components/MiniAppsModal";
// Wallet functionality hidden for now
// import { WalletModal } from "../Components/WalletModal";
import { CreateFlyerModal } from "../Components/CreateFlyerModal";
import { LumaEvent, RAEvent, MeetupEvent, InstagramEvent, ConcertEvent, CultureEvent } from "../interfaces";
import { TasteFilterBar } from "../Components/TasteFilterBar";
import {
  Interest,
  TasteProfile,
  interestsFromDaCategories,
  interestsFromText,
  loadTasteProfile,
  matchesTaste,
  mergeInterests,
} from "../utils/tasteProfile";
import { collectArtists } from "../utils/artists";
import { useFollowedArtists } from "../context/FollowedArtists";
import { SportsGame } from "../api/sports-games";
import { SportsFilterBar } from "../Components/SportsFilterBar";
import {
  DEFAULT_SPORTS_FILTER,
  EMPTY_SPORTS_FACETS,
  SportsFacets,
  SportsFilter,
  isSportsRelated,
  matchesSportsFilter,
  sportsFacetsForGame,
  sportsFacetsFromText,
} from "../utils/eventFacets";
import { TeamSlug } from "../utils/localTeams";
import { Connection } from "../utils/connections";
import { useConnectionBookmarks } from "../hooks/useConnectionBookmarks";
import { BookmarkSource } from "../api/bookmarks";
import { RenaissanceEventsSection } from "../Components/RenaissanceEventsSection";
import { TenantBadge } from "../Components/TenantBadge";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { height, width } = Dimensions.get("window");

const SPACING = 8;
const ITEM_LENGTH = width * 0.9; // Item is a square. Therefore, its height and width are of the same length.
const EMPTY_ITEM_LENGTH = (width - ITEM_LENGTH) / 2;
const BORDER_RADIUS = 20;
const CURRENT_ITEM_TRANSLATE_Y = 0;


const CalendarScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { tenantId } = useTenant();
  const {
    events,
    lumaEvents,
    raEvents,
    meetupEvents,
    sportsGames,
    instagramEvents,
    renaissanceEvents,
    concertEvents,
    cultureEvents,
    loading: isLoadingEvents,
  } = useAllEvents();
  const { events: ethDenverEvents, loading: ethDenverLoading } = useEthDenverEvents();
  const { events: denverEvents, loading: denverLoading } = useDenverEvents();
  const { state: authState } = useAuth();
  // Wallet functionality hidden for now
  // const { balance: walletBalance } = useUSDCBalance();

  const { isFeatured, toggleFeatured } = useFeaturedRAEvents();
  
  // Load connection bookmarks (shared bookmarks from verified connections)
  const {
    bookmarks: connectionBookmarks,
    loading: connectionBookmarksLoading,
    getBookmarkCountForEvent,
    getConnectionsForEvent,
  } = useConnectionBookmarks();
  
  const [contact] = useContact();
  const [flyers] = useFlyers();

  const [selectedEvent, setSelectedEvent] = React.useState<DAEvent | null>(
    null
  );

  const sectionListRef = React.useRef<SectionList>(null);
  const pendingSectionIndex = React.useRef<number | null>(null);
  const scrollAttempts = React.useRef(0);

  // Mock flyer event for demonstration (hidden)
  // const mockFlyerEvent = React.useMemo(() => ({
  //   id: 'mock-flyer-1',
  //   title: 'Detroit Art Walk - Holiday Edition',
  //   start_date: moment().add(2, 'days').set({ hour: 18, minute: 0 }).toISOString(),
  //   end_date: moment().add(2, 'days').set({ hour: 21, minute: 0 }).toISOString(),
  //   venue: {
  //     id: 999,
  //     title: 'Eastern Market',
  //   },
  //   eventType: 'flyer',
  //   description: 'Join us for a festive art walk through Eastern Market',
  // }), []);

  const [weather] = useWeather();
  const [time, setTime] = React.useState<string>("");

  const [tasteProfile, setTasteProfile] = React.useState<TasteProfile | null>(null);
  const [forYou, setForYou] = React.useState(false);
  const [selectedInterests, setSelectedInterests] = React.useState<Interest[]>([]);
  const [sportsFilter, setSportsFilter] = React.useState<SportsFilter>(DEFAULT_SPORTS_FILTER);

  useFocusEffect(React.useCallback(() => {
    let cancelled = false;
    loadTasteProfile().then((stored) => {
      if (!cancelled) setTasteProfile(stored);
    });
    return () => {
      cancelled = true;
    };
  }, []));

  React.useEffect(() => {
    if (!route?.params?.showForYou) return;
    setForYou(true);
    setSelectedInterests([]);
    setSportsFilter(DEFAULT_SPORTS_FILTER);
    navigation.setParams({ showForYou: false });
  }, [navigation, route?.params?.showForYou]);

  const { artists: followedArtists } = useFollowedArtists();
  const [followingOnly, setFollowingOnly] = React.useState(false);
  React.useEffect(() => {
    if (!followedArtists.length) setFollowingOnly(false);
  }, [followedArtists.length]);

  const showAllEvents = React.useCallback(() => {
    setForYou(false);
    setSelectedInterests([]);
    setSportsFilter(DEFAULT_SPORTS_FILTER);
  }, []);

  const toggleInterest = React.useCallback((interest: Interest) => {
    setForYou(false);
    setSelectedInterests((current) =>
      current.includes(interest) ? current.filter((value) => value !== interest) : [...current, interest],
    );
  }, []);

  const sportsSelected = selectedInterests.includes("sports");
  React.useEffect(() => {
    if (!sportsSelected) setSportsFilter(DEFAULT_SPORTS_FILTER);
  }, [sportsSelected]);

  const showForYou = React.useCallback(() => {
    if (!tasteProfile) {
      navigation.navigate("TasteOnboarding");
      return;
    }
    setForYou(true);
    setSelectedInterests([]);
    setSportsFilter(DEFAULT_SPORTS_FILTER);
  }, [navigation, tasteProfile]);

  const openTasteSetup = React.useCallback(() => {
    navigation.navigate("TasteOnboarding");
  }, [navigation]);

  // State for web modal - batched for better performance
  const [webModalState, setWebModalState] = React.useState<{
    visible: boolean;
    url: string | null;
    title: string;
    eventType: 'ra' | 'luma' | 'da' | 'meetup' | 'sports' | 'instagram' | 'renaissance' | 'concert' | undefined;
    eventData: any;
  }>({
    visible: false,
    url: null,
    title: "",
    eventType: undefined,
    eventData: null,
  });

  // State for Instagram post modal
  const [instagramModalState, setInstagramModalState] = React.useState<{
    visible: boolean;
    event: InstagramEvent | null;
  }>({
    visible: false,
    event: null,
  });

  // State for DA event modal
  const [daModalState, setDaModalState] = React.useState<{
    visible: boolean;
    event: DAEvent | null;
  }>({
    visible: false,
    event: null,
  });

  // State for mini app modal

  // State for QR code modal
  const [qrCodeModalVisible, setQrCodeModalVisible] = React.useState<boolean>(false);

  // State for bookmarks modal
  const [bookmarksModalVisible, setBookmarksModalVisible] = React.useState<boolean>(false);

  // State for connections modal
  const [connectionsModalVisible, setConnectionsModalVisible] = React.useState<boolean>(false);

  // State for mini apps modal
  const [miniAppsModalVisible, setMiniAppsModalVisible] = React.useState<boolean>(false);


  // State for create flyer modal
  const [createFlyerModalVisible, setCreateFlyerModalVisible] = React.useState<boolean>(false);

  // Wallet functionality hidden for now
  // const [walletModalVisible, setWalletModalVisible] = React.useState<boolean>(false);

  // Set navigation options in useEffect to avoid setState during render
  React.useEffect(() => {
    navigation.setOptions({
      title: "Home",
      headerTitle: () => <HeaderTitleImage />,
      headerShown: false,
    });
  }, [navigation]);

  const handleToggleDisplay = React.useCallback(() => {
    navigation.push("BrowseMap");
  }, []);

  const handleActivity = React.useCallback((activity) => {
    navigation.push("Activity", {
      activity,
    });
  }, []);

  const handleSearchPress = React.useCallback(() => {
    navigation.push("Search");
  }, [navigation]);

  const handleBookmarkPress = React.useCallback(() => {
    setBookmarksModalVisible(true);
  }, []);

  const handleConnectionsPress = React.useCallback(() => {
    setConnectionsModalVisible(true);
  }, []);

  const handleQRCodePress = React.useCallback(() => {
    setQrCodeModalVisible(true);
  }, []);

  // Wallet functionality hidden for now
  // const handleWalletPress = React.useCallback(() => {
  //   setWalletModalVisible(true);
  // }, []);

  const handleMiniAppsPress = React.useCallback(() => {
    setMiniAppsModalVisible(true);
  }, []);

  const handleOpenMiniApp = React.useCallback((app: { url: string; name: string; icon?: string }) => {
    try {
      // Check if this is a native screen
      if (app.url.startsWith("native://")) {
        const screenName = app.url.replace("native://", "");
        navigation.push(screenName);
        setMiniAppsModalVisible(false);
      } else {
        // Validate URL before navigating
        if (!app.url || app.url.trim() === "") {
          console.error("[CalendarScreen] Invalid URL for app:", app.name);
          return;
        }
        
        // Navigate to MiniApp screen instead of using modal
        navigation.push("MiniApp", {
          url: app.url,
          title: app.name,
          emoji: app.icon || "🧩",
        });
        setMiniAppsModalVisible(false);
      }
    } catch (error) {
      console.error("[CalendarScreen] Error opening mini app:", app.name, error);
    }
  }, [navigation]);


  const handleAdminPress = React.useCallback(() => {
    navigation.push("Admin");
  }, []);

  const handleAddEvent = React.useCallback(() => {
    (async () => {
      const wallet = await getWallet();
      console.log("address:", wallet.address);
      const signature = await wallet.signMessage('Hello World!');
      console.log('signature: ', signature);
    })();
    // navigation.push("CreateEvent");
    // navigation.push("CreateFlyer");
  }, []);

  const handleChatPress = React.useCallback(() => {
    navigation.push("Chat");
  }, []);

  const handleShowProposals = React.useCallback(() => {
    navigation.push("ProposalList");
  }, []);

  const handleCreateGrant = React.useCallback(() => {
    navigation.push("CreateGrant");
  }, []);

  const handleShowAccount = React.useCallback(() => {
    navigation.push("Account");
  }, []);

  const handleCreateAccount = React.useCallback(() => {
    navigation.push("AccountManagement");
  }, [navigation]);

  const handleCreateFlyer = React.useCallback(() => {
    setCreateFlyerModalVisible(true);
  }, []);

  const handleMiniAppPress = React.useCallback((app: MiniApp) => {
    // Check if this is a native screen (starts with native://)
    if (app.url.startsWith("native://")) {
      const screenName = app.url.replace("native://", "");
      navigation.push(screenName);
    } else {
      // Navigate to MiniApp screen with the app data
      navigation.push("MiniApp", {
        url: app.url,
        title: app.title,
        emoji: app.emoji,
        image: app.image,
      });
    }
  }, [navigation]);

  // Memoize event grouping to avoid recalculation
  const eventsGroup = React.useMemo(() => {
    const groups: { [key: string]: { data: any[]; title: string; subtitle: string; sortDate: number; dateKey: string } } = {};
    
    // Helper to get or create group
    const getOrCreateGroup = (dateKey: string, sortDate: number) => {
      if (!groups[dateKey]) {
        const date = moment(sortDate);
        groups[dateKey] = {
          title: date.format("MMMM Do"),
          subtitle: date.format("dddd"),
          data: [],
          sortDate: sortDate,
          dateKey: dateKey,
        };
      }
      return groups[dateKey];
    };

    // ETH Denver tenant: only show events from ETH Denver API
    if (tenantId === "eth-denver") {
      ethDenverEvents.forEach((event) => {
        const eventMoment = moment(event.eventDate, "YYYY-MM-DD");
        if (!eventMoment.isValid()) return;
        const dateKey = event.eventDate;
        const sortDate = eventMoment.valueOf();
        const group = getOrCreateGroup(dateKey, sortDate);
        group.data.push({ ...event, eventType: "eth-denver" });
      });
      const getEventStartTime = (event: any): number => {
        if (event.eventType === "eth-denver") {
          const d = moment(event.eventDate, "YYYY-MM-DD");
          const t = event.startTime && /^\d{1,2}:\d{2}\s*(am|pm)/i.test(event.startTime)
            ? moment(`${event.eventDate} ${event.startTime}`, "YYYY-MM-DD h:mm a")
            : null;
          return (t && t.isValid() ? t : d).valueOf();
        }
        return 0;
      };
      Object.values(groups).forEach((group: any) => {
        group.data.sort((a: any, b: any) => getEventStartTime(a) - getEventStartTime(b));
      });
      const groupsArray = Object.values(groups);
      groupsArray.sort((a: any, b: any) => a.sortDate - b.sortDate);
      return groupsArray;
    }

    // Denver tenant: only show events from Denver events API; use Meetup/RA cards when eventSource is set
    if (tenantId === "denver") {
      denverEvents.forEach((event: DenverEvent) => {
        const eventMoment = moment(event.eventDate, "YYYY-MM-DD");
        if (!eventMoment.isValid()) return;
        const dateKey = event.eventDate;
        const sortDate = eventMoment.valueOf();
        const group = getOrCreateGroup(dateKey, sortDate);

        if (event.eventSource === "meetup") {
          const startM = moment(`${event.eventDate} ${event.startTime || "12:00 AM"}`, "YYYY-MM-DD h:mm a");
          const dateTime = startM.isValid() ? startM.toISOString() : moment(event.eventDate).startOf("day").toISOString();
          let endDateTime: string | undefined;
          if (event.endTime) {
            const endM = moment(`${event.eventDate} ${event.endTime}`, "YYYY-MM-DD h:mm a");
            endDateTime = endM.isValid() ? endM.toISOString() : undefined;
          }
          const meetupEvent: MeetupEvent = {
            id: parseInt(event.id, 10) || 0,
            eventId: event.id,
            title: event.eventName,
            description: event.notes ?? "",
            dateTime,
            endDateTime,
            venue: event.venue
              ? { name: event.venue, address: "", city: "", state: "", country: "" }
              : null,
            group: {
              id: "",
              name: event.organizer ?? "Group",
              urlname: "",
              timezone: "America/Denver",
            },
            eventUrl: event.registrationUrl ?? "",
            eventData: {
              rsvps: event.attendeeCount != null ? { totalCount: event.attendeeCount } : undefined,
              featuredEventPhoto: event.imageUrl
                ? { baseUrl: event.imageUrl, highResUrl: event.imageUrl, id: "" }
                : undefined,
            },
            featuredEventPhoto: event.imageUrl
              ? { baseUrl: event.imageUrl, highResUrl: event.imageUrl, id: "" }
              : undefined,
            rsvps: event.attendeeCount != null ? { totalCount: event.attendeeCount } : undefined,
          };
          group.data.push({ ...meetupEvent, eventType: "meetup" });
        } else if (event.eventSource === "ra") {
          const startM = moment(`${event.eventDate} ${event.startTime || "12:00 AM"}`, "YYYY-MM-DD h:mm a");
          const endM = event.endTime
            ? moment(`${event.eventDate} ${event.endTime}`, "YYYY-MM-DD h:mm a")
            : startM.clone().add(2, "hours");
          const raEvent: RAEvent = {
            id: event.id,
            date: event.eventDate,
            startTime: startM.isValid() ? startM.toISOString() : moment(event.eventDate).startOf("day").toISOString(),
            endTime: endM.isValid() ? endM.toISOString() : startM.clone().add(2, "hours").toISOString(),
            title: event.eventName,
            contentUrl: event.registrationUrl ?? "",
            flyerFront: event.imageUrl ?? null,
            isTicketed: null,
            interestedCount: event.interestedCount ?? null,
            venue: { id: "", name: event.venue, contentUrl: "" },
            artists: event.organizer ? [{ id: "", name: event.organizer }] : [],
            images: event.imageUrl
              ? [{ id: "", filename: event.imageUrl, alt: null, type: "FLYERFRONT", crop: null, __typename: "Image" }]
              : [],
            tickets: [],
            pick: null,
          };
          group.data.push({ ...raEvent, eventType: "ra" });
        } else {
          group.data.push({ ...event, eventType: "denver" });
        }
      });
      const getEventStartTime = (event: any): number => {
        if (event.eventType === "denver") {
          const d = moment(event.eventDate, "YYYY-MM-DD");
          const t = event.startTime && /^\d{1,2}:\d{2}\s*(am|pm)/i.test(event.startTime)
            ? moment(`${event.eventDate} ${event.startTime}`, "YYYY-MM-DD h:mm a")
            : null;
          return (t && t.isValid() ? t : d).valueOf();
        }
        if (event.eventType === "meetup" && event.dateTime) {
          return moment(event.dateTime).valueOf();
        }
        if (event.eventType === "ra" && event.startTime) {
          return moment(event.startTime).valueOf();
        }
        return 0;
      };
      Object.values(groups).forEach((group: any) => {
        group.data.sort((a: any, b: any) => getEventStartTime(a) - getEventStartTime(b));
      });
      const groupsArray = Object.values(groups);
      groupsArray.sort((a: any, b: any) => a.sortDate - b.sortDate);
      return groupsArray;
    }
    
    // Detroit (default): process all event sources
    const followedKeys = new Set(followedArtists.map((artist) => artist.key));
    let tasteInterests: Interest[] = [];
    let forYouMatch = true;
    let sportsFacets: SportsFacets = EMPTY_SPORTS_FACETS;
    const allow = (
      names: { key: string }[],
      taste: Parameters<typeof matchesTaste>[1],
      sports: SportsFacets = EMPTY_SPORTS_FACETS,
    ) => {
      sportsFacets = sports;
      const interests: Interest[] =
        isSportsRelated(sports) && !taste.interests.includes("sports") ? [...taste.interests, "sports"] : taste.interests;
      tasteInterests = interests;
      forYouMatch = matchesTaste(tasteProfile, { ...taste, interests });
      if (followingOnly) return names.some((artist) => followedKeys.has(artist.key));
      return true;
    };

    // Process existing events
    events.forEach((event: DAEvent) => {
      if (!allow([], {
        interests: mergeInterests(interestsFromDaCategories(event.categories), `${event.title} ${event.excerpt}`),
        city: event.venue?.city,
        start: event.start_date,
      }, sportsFacetsFromText(`${event.title} ${event.excerpt}`))) return;
      const start = moment(event.start_date);
      const end = moment(event.end_date);
      if (end.isAfter() && moment(start).add(24, "hour").isAfter()) {
        const dateKey = start.format("YYYY-MM-DD");
        const group = getOrCreateGroup(dateKey, start.valueOf());
        group.data.push({ ...event, eventType: "da", tasteInterests, forYouMatch, sportsFacets });
      }
    });

    // Add mock flyer event (hidden)
    // const mockStart = moment(mockFlyerEvent.start_date);
    // const mockEnd = moment(mockFlyerEvent.end_date);
    // if (mockEnd.isAfter() && moment(mockStart).add(24, "hour").isAfter()) {
    //   const dateKey = mockStart.format("YYYY-MM-DD");
    //   const date = mockStart.format("MMMM Do");
    //   const subtitle = mockStart.format("dddd");
    //   if (!groups[dateKey]) {
    //     groups[dateKey] = {
    //       title: date,
    //       subtitle: subtitle,
    //       data: [],
    //       sortDate: mockStart.valueOf(),
    //     };
    //   }
    //   groups[dateKey].data.push(mockFlyerEvent);
    // }

    // Process Luma events
    lumaEvents.forEach((event: LumaEvent) => {
      if (!allow([], {
        interests: mergeInterests(["tech"], event.name),
        city: event.city || event.cityState,
        start: event.startAt,
        isFree: event.isFree,
      }, sportsFacetsFromText(event.name))) return;
      const start = moment(event.startAt);
      const end = moment(event.endAt);
      if (end.isAfter() && moment(start).add(24, "hour").isAfter()) {
        const dateKey = start.format("YYYY-MM-DD");
        const group = getOrCreateGroup(dateKey, start.valueOf());
        group.data.push({ ...event, eventType: "luma", tasteInterests, forYouMatch, sportsFacets });
      }
    });

    // Process RA events - batch featured checks
    const featuredIds = new Set<string>();
    raEvents.forEach((event: RAEvent) => {
      if (isFeatured(event.id)) {
        featuredIds.add(event.id);
      }
    });
    
    raEvents.forEach((event: RAEvent) => {
      const names = collectArtists({ title: event.title, artists: event.artists });
      if (!allow(names, {
        interests: mergeInterests(["music", "nightlife"], event.title),
        start: event.startTime,
      }, sportsFacetsFromText(event.title))) return;
      const start = moment(event.startTime);
      const end = moment(event.endTime);
      if (end.isAfter() && moment(start).add(24, "hour").isAfter()) {
        const dateKey = start.format("YYYY-MM-DD");
        const group = getOrCreateGroup(dateKey, start.valueOf());
        group.data.push({ 
          ...event, 
          eventType: "ra",
          isFeatured: featuredIds.has(event.id),
          tasteInterests,
          forYouMatch,
          sportsFacets,
        });
      }
    });

    // Process Meetup events
    meetupEvents.forEach((event: MeetupEvent) => {
      if (!allow([], {
        interests: mergeInterests(["tech"], event.title),
        city: event.venue?.city,
        start: event.dateTime,
      }, sportsFacetsFromText(event.title))) return;
      const start = moment(event.dateTime);
      // Since we don't have an end time, assume event lasts 2 hours
      const end = moment(event.dateTime).add(2, 'hours');
      if (end.isAfter() && moment(start).add(24, "hour").isAfter()) {
        const dateKey = start.format("YYYY-MM-DD");
        const group = getOrCreateGroup(dateKey, start.valueOf());
        group.data.push({ ...event, eventType: "meetup", tasteInterests, forYouMatch, sportsFacets });
      }
    });

    // Process Sports games
    sportsGames.forEach((game: SportsGame) => {
      if (!allow([], {
        interests: ["sports"],
        city: game.venueCity,
        start: game.startTime,
      }, sportsFacetsForGame(game))) return;
      const start = moment(game.startTime);
      // Assume games last 3 hours
      const end = moment(game.startTime).add(3, 'hours');
      if (end.isAfter() && moment(start).add(24, "hour").isAfter()) {
        const dateKey = start.format("YYYY-MM-DD");
        const group = getOrCreateGroup(dateKey, start.valueOf());
        group.data.push({ ...game, eventType: "sports", tasteInterests, forYouMatch, sportsFacets });
      }
    });

    // Process Instagram events
    instagramEvents.forEach((event: InstagramEvent) => {
      const names = collectArtists({ title: event.name, artists: event.artistNames });
      if (!allow(names, {
        interests: mergeInterests(["music", "nightlife"], event.name),
        city: event.location,
        start: event.startDatetime,
        price: event.metadata?.price,
      }, sportsFacetsFromText(event.name))) return;
      const start = moment(event.startDatetime);
      const end = event.endDatetime ? moment(event.endDatetime) : moment(event.startDatetime).add(4, 'hours');
      if (end.isAfter() && moment(start).add(24, "hour").isAfter()) {
        const dateKey = start.format("YYYY-MM-DD");
        const group = getOrCreateGroup(dateKey, start.valueOf());
        group.data.push({ ...event, eventType: "instagram", tasteInterests, forYouMatch, sportsFacets });
      }
    });

    // Process Renaissance events
    renaissanceEvents.forEach((event: RenaissanceEvent) => {
      const names = collectArtists({ title: event.name, artists: event.metadata?.host?.name ? [event.metadata.host.name] : [] });
      if (!allow(names, {
        interests: interestsFromText(`${event.name} ${event.eventType} ${(event.tags || []).join(" ")} ${event.location}`),
        city: event.location,
        start: event.startTime,
      }, sportsFacetsFromText(`${event.name} ${(event.tags || []).join(" ")}`))) return;
      const start = moment(event.startTime);
      const end = moment(event.endTime);
      if (end.isAfter() && moment(start).add(24, "hour").isAfter()) {
        const dateKey = start.format("YYYY-MM-DD");
        const group = getOrCreateGroup(dateKey, start.valueOf());
        group.data.push({ ...event, eventType: "renaissance", tasteInterests, forYouMatch, sportsFacets });
      }
    });

    cultureEvents.forEach((event: CultureEvent) => {
      const names = collectArtists({ title: event.name, source: event.source });
      if (!allow(names, {
        interests: mergeInterests(
          event.category === "comedy" || event.category === "art" ? [event.category] : [],
          `${event.name} ${event.summary || ""}`,
        ),
        city: event.city,
        start: event.startTime,
        price: event.price,
      }, sportsFacetsFromText(`${event.name} ${event.summary || ""}`))) return;
      const start = moment(event.startTime);
      const end = event.endTime ? moment(event.endTime) : moment(event.startTime).add(2, "hours");
      if (end.isAfter() && moment(start).add(24, "hour").isAfter()) {
        const dateKey = start.format("YYYY-MM-DD");
        const group = getOrCreateGroup(dateKey, start.valueOf());
        group.data.push({ ...event, eventType: "culture", tasteInterests, forYouMatch, sportsFacets });
      }
    });

    concertEvents.forEach((event: ConcertEvent) => {
      const names = collectArtists({ title: event.name, artists: event.artists, source: event.source });
      if (!allow(names, {
        interests: mergeInterests(["music", "nightlife"], event.name),
        city: event.city,
        start: event.startTime,
        price: event.price,
      })) return;
      const start = moment(event.startTime);
      const end = event.endTime ? moment(event.endTime) : moment(event.startTime).add(3, "hours");
      if (end.isAfter() && moment(start).add(24, "hour").isAfter()) {
        const dateKey = start.format("YYYY-MM-DD");
        const group = getOrCreateGroup(dateKey, start.valueOf());
        group.data.push({ ...event, eventType: "concert", tasteInterests, forYouMatch, sportsFacets });
      }
    });

    // Sort events within each group by start time - optimized
    const getEventStartTime = (event: any): number => {
      if (event.eventType === "luma") return moment(event.startAt).valueOf();
      if (event.eventType === "ra") return moment(event.startTime).valueOf();
      if (event.eventType === "meetup") return moment(event.dateTime).valueOf();
      if (event.eventType === "sports") return moment(event.startTime).valueOf();
      if (event.eventType === "instagram") return moment(event.startDatetime).valueOf();
      if (event.eventType === "renaissance") return moment(event.startTime).valueOf();
      if (event.eventType === "concert") return moment(event.startTime).valueOf();
      if (event.eventType === "culture") return moment(event.startTime).valueOf();
      return moment(event.start_date).valueOf();
    };
    
    Object.values(groups).forEach((group: any) => {
      group.data.sort((a: any, b: any) => {
        const aTime = getEventStartTime(a);
        const bTime = getEventStartTime(b);
        if (!aTime || !bTime) return 0;
        return aTime - bTime;
      });
    });

    // Sort groups by date chronologically
    const groupsArray = Object.values(groups);
    groupsArray.sort((a: any, b: any) => a.sortDate - b.sortDate);
    
    return groupsArray;
  }, [tenantId, ethDenverEvents, denverEvents, events, lumaEvents, raEvents, meetupEvents, sportsGames, instagramEvents, renaissanceEvents, concertEvents, cultureEvents, isFeatured, tasteProfile, followedArtists, followingOnly]);

  const visibleEventsGroup = React.useMemo(() => {
    if (!forYou && !selectedInterests.length) return eventsGroup;
    const groups = [];
    for (const group of eventsGroup) {
      const data = group.data.filter((event) => {
        if (forYou) return event.forYouMatch !== false;
        const interests: Interest[] = event.tasteInterests || [];
        if (!interests.some((interest) => selectedInterests.includes(interest))) return false;
        // Sports sub-filters narrow only the sports events; other selected categories pass through.
        if (sportsSelected && interests.includes("sports")) {
          const otherMatch = interests.some((interest) => interest !== "sports" && selectedInterests.includes(interest));
          if (!otherMatch && !matchesSportsFilter(event.sportsFacets, sportsFilter)) return false;
        }
        return true;
      });
      if (data.length) groups.push({ ...group, data });
    }
    return groups;
  }, [eventsGroup, forYou, selectedInterests, sportsSelected, sportsFilter]);

  const sportsCounts = React.useMemo(() => {
    const byTeam: Partial<Record<TeamSlug, number>> = {};
    let all = 0;
    if (!sportsSelected) return { all, byTeam };
    const anyTeam: SportsFilter = { team: null, homeOnly: sportsFilter.homeOnly };
    for (const group of eventsGroup) {
      for (const event of group.data) {
        if (!event.tasteInterests?.includes("sports")) continue;
        const facets: SportsFacets | undefined = event.sportsFacets;
        if (!matchesSportsFilter(facets, anyTeam)) continue;
        all += 1;
        for (const team of facets?.teams || []) byTeam[team] = (byTeam[team] ?? 0) + 1;
      }
    }
    return { all, byTeam };
  }, [eventsGroup, sportsSelected, sportsFilter.homeOnly]);

  const dayForecast = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const group of visibleEventsGroup) {
      const dateKey = group.dateKey || moment(group.sortDate).format("YYYY-MM-DD");
      counts.set(dateKey, group.data.length);
    }
    const today = moment().startOf("day");
    return Array.from({ length: 28 }, (_, index) => {
      const date = today.clone().add(index, "days");
      const dateKey = date.format("YYYY-MM-DD");
      return {
        date,
        dateKey,
        eventCount: counts.get(dateKey) || 0,
        isToday: index === 0,
        bookmarkedCount: 0,
        goingCount: 0,
        connectionBookmarkCount: 0,
      };
    });
  }, [visibleEventsGroup]);

  const handlePressEvent = React.useCallback((event) => {
    navigation.push("Event", {
      event,
    });
  }, []);

  // State for forecast data with bookmark, going, and connection bookmark counts
  const [forecastData, setForecastData] = React.useState<Array<{
    date: moment.Moment;
    dateKey: string;
    eventCount: number;
    isToday: boolean;
    bookmarkedCount: number;
    goingCount: number;
    connectionBookmarkCount: number;
  }>>([]);

  // Calculate event counts for the next 4 weeks (28 days) - optimized with batching
  React.useEffect(() => {
    const calculateForecast = async () => {
      const today = moment().startOf("day");
      const days: Array<{
        date: moment.Moment;
        dateKey: string;
        eventCount: number;
        isToday: boolean;
        bookmarkedCount: number;
        goingCount: number;
        connectionBookmarkCount: number;
      }> = [];

      // Create maps for event counts, bookmarked, going, and connection bookmarks
      const eventCountMap: { [key: string]: number } = {};
      const bookmarkedCountMap: { [key: string]: number } = {};
      const goingCountMap: { [key: string]: number } = {};
      const connectionBookmarkCountMap: { [key: string]: number } = {};
      
      // Build a set of connection bookmark event keys for quick lookup: "source/eventId"
      const connectionBookmarkSet = new Set<string>();
      connectionBookmarks.forEach((bookmark) => {
        connectionBookmarkSet.add(`${bookmark.source}/${bookmark.eventId}`);
      });

      // Get bookmark and going IDs once
      const [bookmarkIds, goingIds] = await Promise.all([
        getBookmarks(),
        getGoingEvents()
      ]);

      // Batch async bookmark checks
      const asyncBookmarkChecks: Promise<{ dateKey: string; isBookmarked: boolean; isGoing: boolean }>[] = [];

      // Process eventsGroup to build count maps
      for (const group of eventsGroup) {
        const dateKey = group.dateKey || moment(group.sortDate).format("YYYY-MM-DD");
        eventCountMap[dateKey] = group.data.length;
        bookmarkedCountMap[dateKey] = 0;
        goingCountMap[dateKey] = 0;
        connectionBookmarkCountMap[dateKey] = 0;

        // Check each event in the group for bookmark, going status, and connection bookmarks
        for (const event of group.data) {
          const eventType = event.eventType || 'da';
          let isBookmarked = false;
          let isGoing = false;

          // Check if this event is bookmarked by any connection
          let connectionEventId: string | null = null;
          let connectionSource: BookmarkSource | null = null;
          
          if (eventType === 'da' && event.id) {
            connectionEventId = String(event.id);
            connectionSource = 'custom'; // DA events map to 'custom' source
          } else if (eventType === 'luma' && event.apiId) {
            connectionEventId = event.apiId;
            connectionSource = 'luma';
          } else if (eventType === 'ra' && event.id) {
            connectionEventId = event.id;
            connectionSource = 'ra';
          } else if (eventType === 'meetup' && event.eventId) {
            connectionEventId = event.eventId;
            connectionSource = 'meetup';
          } else if (eventType === 'sports' && event.id) {
            connectionEventId = String(event.id);
            connectionSource = 'sports';
          } else if (eventType === 'instagram' && event.id) {
            connectionEventId = String(event.id);
            connectionSource = 'instagram';
          }
          
          // Check if any connection has bookmarked this event
          if (connectionEventId && connectionSource) {
            const connectionKey = `${connectionSource}/${connectionEventId}`;
            if (connectionBookmarkSet.has(connectionKey)) {
              connectionBookmarkCountMap[dateKey] = (connectionBookmarkCountMap[dateKey] || 0) + 1;
            }
          }

          try {
            if (eventType === 'da' && event.id) {
              // Check DA event bookmark and going status (synchronous)
              isBookmarked = bookmarkIds.includes(event.id);
              isGoing = goingIds.includes(event.id);
            } else {
              // Batch async checks for web events
              asyncBookmarkChecks.push(
                (async () => {
                  let bookmarked = false;
                  let going = false;
                  
                  if (eventType === 'luma' && event.apiId) {
                    [bookmarked, going] = await Promise.all([
                      getBookmarkStatusForWebEvent(event, 'luma'),
                      getGoingStatusForWebEvent(event, 'luma')
                    ]);
                  } else if (eventType === 'ra' && event.id) {
                    [bookmarked, going] = await Promise.all([
                      getBookmarkStatusForWebEvent(event, 'ra'),
                      getGoingStatusForWebEvent(event, 'ra')
                    ]);
                  } else if (eventType === 'meetup' && event.eventId) {
                    [bookmarked, going] = await Promise.all([
                      getBookmarkStatusForWebEvent(event, 'meetup'),
                      getGoingStatusForWebEvent(event, 'meetup')
                    ]);
                  } else if (eventType === 'sports' && event.id) {
                    bookmarked = await getBookmarkStatusForWebEvent(event, 'sports');
                    going = false;
                  } else if (eventType === 'instagram' && event.id) {
                    [bookmarked, going] = await Promise.all([
                      getBookmarkStatusForWebEvent(event, 'instagram'),
                      getGoingStatusForWebEvent(event, 'instagram')
                    ]);
                  }
                  
                  return { dateKey, isBookmarked: bookmarked, isGoing: going };
                })()
              );
              continue; // Skip synchronous counting for async events
            }

            if (isBookmarked) {
              bookmarkedCountMap[dateKey] = (bookmarkedCountMap[dateKey] || 0) + 1;
            }
            if (isGoing) {
              goingCountMap[dateKey] = (goingCountMap[dateKey] || 0) + 1;
            }
          } catch (error) {
            console.error("Error checking bookmark/going status:", error);
          }
        }
      }
      
      // Process all async bookmark checks in parallel
      const asyncResults = await Promise.all(asyncBookmarkChecks);
      asyncResults.forEach(({ dateKey, isBookmarked, isGoing }) => {
        if (isBookmarked) {
          bookmarkedCountMap[dateKey] = (bookmarkedCountMap[dateKey] || 0) + 1;
        }
        if (isGoing) {
          goingCountMap[dateKey] = (goingCountMap[dateKey] || 0) + 1;
        }
      });

      // Generate 28 days (4 weeks) starting from today
      for (let i = 0; i < 28; i++) {
        const date = today.clone().add(i, "days");
        const dateKey = date.format("YYYY-MM-DD");
        const isToday = i === 0;

        days.push({
          date,
          dateKey,
          eventCount: eventCountMap[dateKey] || 0,
          isToday,
          bookmarkedCount: bookmarkedCountMap[dateKey] || 0,
          goingCount: goingCountMap[dateKey] || 0,
          connectionBookmarkCount: connectionBookmarkCountMap[dateKey] || 0,
        });
      }

      setForecastData(days);
    };

    calculateForecast();

    // Listen for bookmark and going status changes
    const bookmarkListener = EventRegister.addEventListener("BookmarkEvent", () => {
      calculateForecast();
    });
    const goingListener = EventRegister.addEventListener("GoingEvent", () => {
      calculateForecast();
    });

    return () => {
      if (typeof bookmarkListener === "string") {
        EventRegister.removeEventListener(bookmarkListener);
      }
      if (typeof goingListener === "string") {
        EventRegister.removeEventListener(goingListener);
      }
    };
  }, [eventsGroup, connectionBookmarks]);

  const get7DayForecast = forecastData;

  // Helper function to find the nearest section index for a given date
  const findNearestSectionIndex = React.useCallback((targetDate: moment.Moment) => {
    // First, try to find an exact match for the date
    let sectionIndex = visibleEventsGroup.findIndex((group: any) => {
      const groupDateKey = group.dateKey || moment(group.sortDate).format("YYYY-MM-DD");
      return groupDateKey === targetDate.format("YYYY-MM-DD");
    });

    // If no exact match, find the next section with events (closest future date)
    if (sectionIndex < 0) {
      sectionIndex = visibleEventsGroup.findIndex((group: any) => {
        const groupDateKey = group.dateKey || moment(group.sortDate).format("YYYY-MM-DD");
        const groupDate = moment(groupDateKey);
        return groupDate.isSame(targetDate, 'day') || groupDate.isAfter(targetDate, 'day');
      });
    }

    // If still no match (no future events), find the closest past date with events
    if (sectionIndex < 0) {
      let closestIndex = -1;
      let closestDate: moment.Moment | null = null;
      
      visibleEventsGroup.forEach((group: any, index: number) => {
        const groupDateKey = group.dateKey || moment(group.sortDate).format("YYYY-MM-DD");
        const groupDate = moment(groupDateKey);
        
        if (groupDate.isSameOrBefore(targetDate, 'day')) {
          if (!closestDate || groupDate.isAfter(closestDate)) {
            closestDate = groupDate;
            closestIndex = index;
          }
        }
      });
      
      sectionIndex = closestIndex;
    }

    return sectionIndex;
  }, [visibleEventsGroup]);

  const scrollToSection = React.useCallback((sectionIndex: number) => {
    pendingSectionIndex.current = sectionIndex;
    sectionListRef.current?.scrollToLocation({
      sectionIndex,
      itemIndex: 0,
      animated: true,
      viewOffset: 80,
      viewPosition: 0,
    });
  }, []);

  // Rows vary in height and headers/footers drag the average down, so jumping to
  // averageItemLength * index lands short of far days. Step to the end of the measured
  // rows instead so each retry renders and measures the next stretch until the day is reachable.
  const handleScrollToIndexFailed = React.useCallback((info: { index: number; highestMeasuredFrameIndex: number; averageItemLength: number }) => {
    const sectionIndex = pendingSectionIndex.current;
    if (sectionIndex == null || !sectionListRef.current || scrollAttempts.current >= 60) return;
    scrollAttempts.current += 1;
    const responder = (sectionListRef.current as SectionList & {
      getScrollResponder?: () => { scrollTo: (options: { y: number; animated: boolean }) => void } | null;
    }).getScrollResponder?.();
    responder?.scrollTo({ y: Math.max(0, info.averageItemLength * info.highestMeasuredFrameIndex), animated: false });
    setTimeout(() => scrollToSection(sectionIndex), 50);
  }, [scrollToSection]);

  // Handle scrolling to a specific day's events
  const handleDayPress = React.useCallback(
    (dateKey: string) => {
      if (!sectionListRef.current || visibleEventsGroup.length === 0) return;
      const sectionIndex = findNearestSectionIndex(moment(dateKey));
      if (sectionIndex < 0) return;
      scrollAttempts.current = 0;
      scrollToSection(sectionIndex);
    },
    [visibleEventsGroup, findNearestSectionIndex, scrollToSection]
  );

  // Memoize mini apps configuration
  const miniApps: MiniApp[] = React.useMemo(() => {
    const apps: MiniApp[] = [
      {
        name: "people",
        title: "People",
        url: "https://people.builddetroit.xyz/",
        backgroundColor: "#6366F1",
        image: require("../../assets/renaissance-people-3.png"),
      },
      {
        name: "game-night",
        title: "Game Night",
        url: "https://games.builddetroit.xyz/play",
        backgroundColor: "#6366F1",
        image: require("../../assets/game-night.png"),
      },
      {
        name: "djq",
        title: "DJQ",
        url: "https://djq.builddetroit.xyz/dashboard",
        backgroundColor: "#0D0D12",
        image: require("../../assets/djq-icon-texture.png"),
      },
      {
        name: "linked",
        title: "Linked",
        url: "https://linked.builddetroit.xyz/",
        backgroundColor: "#0A66C2",
        image: require("../../assets/linked.png"),
      },
      {
        name: "create-app-block",
        title: "Create App Block",
        url: "https://create-app-block.builddetroit.xyz/",
        backgroundColor: "#0D0D12",
        image: require("../../assets/create-app-block.png"),
      },
    ];

    // Only show localhost apps in development environment
    if (__DEV__) {
      apps.push(
        {
          name: "localhost-3000",
          title: "Local :3000",
          url: "http://localhost:3000",
          emoji: "🔧",
          backgroundColor: "#059669",
        },
        {
          name: "localhost-3001",
          title: "Local :3001",
          url: "http://localhost:3001",
          emoji: "🔧",
          backgroundColor: "#0891B2",
        },
        {
          name: "localhost-3002",
          title: "Local :3002",
          url: "http://localhost:3002",
          emoji: "🔧",
          backgroundColor: "#7C3AED",
        },
        {
          name: "localhost-3003",
          title: "Local :3003",
          url: "http://localhost:3003",
          emoji: "🔧",
          backgroundColor: "#DB2777",
        },
        {
          name: "localhost-3004",
          title: "Local :3004",
          url: "http://localhost:3004",
          emoji: "🔧",
          backgroundColor: "#EA580C",
        },
      );
    }

    return apps;
  }, []);

  // Memoize the header above the filters so a category change does not rebuild it
  const calendarPreface = React.useMemo(() => {
    return (
      <View>
        <HeroBanner>
          {weather?.properties?.periods?.length && tenantId !== "eth-denver" && (
            <View>
              <Text style={{ color: "white", fontSize: 32 }}>
                {weather?.properties?.periods[0].temperature} °F
              </Text>
              <Text style={{ color: "white", fontWeight: "bold" }}>
                {weather?.properties?.periods[0].shortForecast}
              </Text>
            </View>
          )}
          {/* {username && pub && sig && <QRCode value={`://dpop:pub:${pub}:sig:${sig}:${username}`} />} */}
          {/* {username && pub && sig && } */}
        </HeroBanner>

        {/* <GrantOpportunities />
        <View style={{ paddingHorizontal: 16 }}>
          <Button onPress={handleCreateGrant} title="Add New Grant" />
        </View> */}

        {/* <Activities onPress={handleActivity} /> */}
        {/* <SuggestedActivities /> */}

        {/* <SectionTitle>What Up Doe?</SectionTitle> */}

        {/* <AudioRecorder /> */}


        {/* Flyers section hidden for now */}
        {/* {flyers?.length > 0 && (
          <View
            style={{
              backgroundColor: "#eee",
              borderBottomWidth: 1,
              borderColor: "#aaa",
            }}
          >
            <SectionTitle>COMMUNITY EVENTS</SectionTitle>
            {flyers.map((flyer: DAFlyer, f) => {
              return (
                <FlyerCard
                  flyer={flyer}
                  key={f}
                  onSelectEvent={handlePressEvent}
                />
              );
            })}
          </View>
        )} */}

        {/* Auth Section - show skeleton while loading */}
        {authState.isLoading && (
          <View style={styles.authSkeleton}>
            <View style={styles.skeletonCircle} />
            <View style={styles.skeletonContent}>
              <View style={styles.skeletonTitle} />
              <View style={styles.skeletonText} />
              <View style={styles.skeletonTextShort} />
              <View style={styles.skeletonButton} />
            </View>
          </View>
        )}

        {/* Create Account Prompt - shown when user is not authenticated */}
        {!authState.isLoading && !authState.isAuthenticated && (
          <View style={styles.createAccountCard}>
            <View style={styles.createAccountIconContainer}>
              <Ionicons name="apps" size={32} color="#8B5CF6" />
            </View>
            <View style={styles.createAccountContent}>
              <Text style={styles.createAccountTitle}>Unlock App Blocks</Text>
              <Text style={styles.createAccountDescription}>
                Create an account to access App Blocks — collaborative tools, games, and experiences built by the Detroit community.
              </Text>
              <TouchableOpacity
                style={styles.createAccountButton}
                onPress={handleCreateAccount}
                activeOpacity={0.8}
              >
                <Text style={styles.createAccountButtonText}>Get Started</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* App Blocks Section - only shown when authenticated */}
        {!authState.isLoading && authState.isAuthenticated && (
          <MiniAppsGrid apps={miniApps} onPress={handleMiniAppPress} />
        )}

        {/* Plan Your NYE - Featured RA events on New Year's Eve - HIDDEN */}
        {/* NYE events section has been hidden. The event display layout has been extracted to HorizontalRAEventList component for reuse. */}
        {/* 
        <View
          style={{
            paddingTop: 8,
          }}
        >
          <SectionTitle>PLAN YOUR NYE</SectionTitle>
          <HorizontalRAEventList
            events={nyeRaEvents}
            loading={nyeLoading}
            emptyMessage="NYE events coming soon – check back later."
            onEventPress={(event) => {
              openWebModal(`https://ra.co${event.contentUrl}`, event.title, "ra", event);
            }}
          />
        </View>
        */}


        {/* Renaissance Events Horizontal Section */}
        <RenaissanceEventsSection
          events={renaissanceEvents}
          loading={isLoadingEvents}
          onEventPress={(event: RenaissanceEvent) => {
            // If event has sourceUrl, go directly to the app block
            if (event.sourceUrl) {
              navigation.push("MiniApp", {
                url: event.sourceUrl,
                title: event.publisher?.name || event.source || "Event",
                emoji: event.publisher?.emoji || "📅",
              });
            } else {
              navigation.push("RenaissanceEvent", { event });
            }
          }}
        />

        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 16, marginTop: 8 }}>
          <Text style={{ color: "#999", fontSize: 18, fontWeight: "bold", flex: 1 }}>
            MORE NEARBY EVENTS
          </Text>
          {/* <TouchableOpacity onPress={handleCreateFlyer} style={{ padding: 4 }}>
            <Icon
              type={IconTypes.Ionicons}
              name="add-circle-outline"
              size={24}
              color="#999"
            />
          </TouchableOpacity> */}
        </View>
      </View>
    );
  }, [tenantId, weather, flyers, handleCreateFlyer, handlePressEvent, miniApps, authState.isLoading, authState.isAuthenticated, handleCreateAccount, renaissanceEvents, navigation]);

  const calendarFooter = React.useMemo(() => {
    return (
      <>
        {dayForecast.length > 0 && (
          <EventForecast days={dayForecast} onDayPress={handleDayPress} />
        )}
        {isLoadingEvents && eventsGroup.length === 0 && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={styles.loadingText}>Loading events...</Text>
          </View>
        )}
      </>
    );
  }, [dayForecast, handleDayPress, isLoadingEvents, eventsGroup.length]);

  const sectionHeader = React.useMemo(() => {
    return (
      <View>
        {calendarPreface}
        <TasteFilterBar
          forYou={forYou}
          selected={selectedInterests}
          onForYou={showForYou}
          onEditFilters={openTasteSetup}
          onAll={showAllEvents}
          onToggle={toggleInterest}
        />
        {sportsSelected && !forYou && (
          <SportsFilterBar filter={sportsFilter} counts={sportsCounts} onChange={setSportsFilter} />
        )}
        {calendarFooter}
      </View>
    );
  }, [calendarPreface, calendarFooter, forYou, selectedInterests, showForYou, openTasteSetup, showAllEvents, toggleInterest, sportsSelected, sportsFilter, sportsCounts]);

  const handleCloseWebModal = React.useCallback(() => {
    // Close modal immediately with batched state update
    setWebModalState({
      visible: false,
      url: null,
      title: "",
      eventType: undefined,
      eventData: null,
    });
  }, []);
  
  // Helper to open modal with batched state update
  const openWebModal = React.useCallback((url: string, title: string, eventType: 'ra' | 'luma' | 'da' | 'meetup' | 'sports' | 'instagram' | 'renaissance' | 'eth-denver' | 'denver' | 'concert' | undefined, eventData: any) => {
    // Batch all state updates in a single call for immediate modal appearance
    // The key prop on WebView will ensure proper cleanup/remount when URL changes
    setWebModalState({
      visible: true,
      url,
      title,
      eventType,
      eventData,
    });
  }, []);

  // Instagram modal handlers
  const handleCloseInstagramModal = React.useCallback(() => {
    setInstagramModalState({
      visible: false,
      event: null,
    });
  }, []);

  const openInstagramModal = React.useCallback((event: InstagramEvent) => {
    setInstagramModalState({
      visible: true,
      event,
    });
  }, []);

  // DA modal handlers
  const handleCloseDAModal = React.useCallback(() => {
    setDaModalState({
      visible: false,
      event: null,
    });
  }, []);

  const openDAModal = React.useCallback((event: DAEvent) => {
    setDaModalState({
      visible: true,
      event,
    });
  }, []);

  const handleDAViewDetails = React.useCallback((url: string, title: string, event: DAEvent) => {
    handleCloseDAModal();
    openWebModal(url, title, 'da', event);
  }, [handleCloseDAModal, openWebModal]);

  const handleToggleFeatured = React.useCallback(async (eventData: any) => {
    const success = await toggleFeatured(eventData);
    // Event groups will automatically recompute via useMemo when isFeatured changes
    // No need to force update
  }, [toggleFeatured]);

  const eventRendererProps = React.useMemo(() => ({
    containerStyle: { paddingHorizontal: 16 },
    onSelectDAEvent: openDAModal,
    onSelectLumaEvent: (event: LumaEvent) => {
      openWebModal(`https://lu.ma/${event.url}`, event.name, "luma", event);
    },
    onSelectRAEvent: (event: RAEvent) => {
      openWebModal(`https://ra.co${event.contentUrl}`, event.title, "ra", event);
    },
    onSelectMeetupEvent: (event: MeetupEvent) => {
      openWebModal(event.eventUrl, event.title, "meetup", event);
    },
    onSelectSportsEvent: (game: SportsGame) => {
      if (game.link) {
        openWebModal(
          game.link,
          `${game.awayTeam.shortDisplayName} @ ${game.homeTeam.shortDisplayName}`,
          "sports",
          game
        );
      }
    },
    onSelectCultureEvent: (event: CultureEvent) => {
      if (event.url) openWebModal(event.url, event.name, "culture", event);
    },
    onSelectConcertEvent: (event: ConcertEvent) => {
      if (event.url) openWebModal(event.url, event.name, "concert", event);
    },
    onSelectInstagramEvent: openInstagramModal,
    onSelectRenaissanceEvent: (event: RenaissanceEvent) => {
      navigation.push("RenaissanceEvent", { event });
    },
    onSelectEthDenverEvent: (event: any) => {
      if (event.registrationUrl) {
        openWebModal(event.registrationUrl, event.eventName, "eth-denver", event);
      }
    },
    onSelectDenverEvent: (event: any) => {
      if (event.registrationUrl) {
        openWebModal(event.registrationUrl, event.eventName, "denver", event);
      }
    },
    showFeaturedImage: true,
    getConnectionsForEvent,
  }), [openDAModal, openWebModal, openInstagramModal, navigation, getConnectionsForEvent]);

  return (
    <View style={styles.container}>
      {/* Tenant badge - top left, same height as FloatingProfileButton (top: 60) */}
      <View
        style={{
          position: "absolute",
          top: 60,
          left: insets.left + 16,
          zIndex: 10,
        }}
      >
        <TenantBadge />
      </View>
      {/* Top gradient overlay - fades from white to transparent, faster fade around buttons */}
      <View style={styles.topGradientContainer} pointerEvents="none">
        <Svg height={120} width={width} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="topGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#121212" stopOpacity="0.95" />
              <Stop offset="25%" stopColor="#121212" stopOpacity="0.60" />
              <Stop offset="50%" stopColor="#121212" stopOpacity="0.25" />
              <Stop offset="70%" stopColor="#121212" stopOpacity="0.08" />
              <Stop offset="100%" stopColor="#121212" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#topGradient)" />
        </Svg>
      </View>
      <EventsSectionList
        ref={sectionListRef}
        eventsGroup={visibleEventsGroup}
        ListHeaderComponent={sectionHeader}
        loading={tenantId === "eth-denver" ? ethDenverLoading : tenantId === "denver" ? denverLoading : isLoadingEvents}
        eventRendererProps={eventRendererProps}
        removeClippedSubviews={true}
        maxToRenderPerBatch={8}
        updateCellsBatchingPeriod={16}
        initialNumToRender={8}
        windowSize={5}
        onScrollToIndexFailed={handleScrollToIndexFailed}
      />
      {/* Add event button hidden for now */}
      {/* {contact?.id && <FloatingButton onPress={handleAddEvent} icon="mic" />} */}
      <FloatingActionButtons
        onSearchPress={handleSearchPress}
        onBookmarkPress={handleBookmarkPress}
        onConnectionsPress={authState.isAuthenticated ? handleConnectionsPress : undefined}
        onQRCodePress={authState.isAuthenticated ? handleQRCodePress : undefined}
        // Wallet functionality hidden for now
        // onWalletPress={authState.isAuthenticated ? handleWalletPress : undefined}
        onAppsPress={authState.isAuthenticated ? handleMiniAppsPress : undefined}
        onAdminPress={handleAdminPress}
        showAdmin={contact?.id === 1}
        // walletBalance={walletBalance}
      />
      <FloatingProfileButton navigation={navigation} />
      {selectedEvent && (
        <EventPopup 
          event={selectedEvent} 
          onClose={() => setSelectedEvent(null)}
        />
      )}
      <EventWebModal
        isVisible={webModalState.visible}
        url={webModalState.url}
        title={webModalState.title}
        onClose={handleCloseWebModal}
        eventType={webModalState.eventType}
        eventData={webModalState.eventData}
      />
      <InstagramPostModal
        isVisible={instagramModalState.visible}
        event={instagramModalState.event}
        onClose={handleCloseInstagramModal}
      />
      <DAEventModal
        isVisible={daModalState.visible}
        event={daModalState.event}
        onClose={handleCloseDAModal}
        onOpenWebView={handleDAViewDetails}
      />
      <QRCodeModal
        isVisible={qrCodeModalVisible}
        onClose={() => setQrCodeModalVisible(false)}
        onScanResult={(data) => {
          console.log("QR Code scanned:", data);
          // Handle scanned QR code data here
          setQrCodeModalVisible(false);
        }}
        onAuthenticationScan={(token, callbackUrl, appName) => {
          setQrCodeModalVisible(false);
          navigation.navigate("Authenticate", { token, callbackUrl, appName });
        }}
      />
      {/* Wallet functionality hidden for now */}
      {/* <WalletModal
        isVisible={walletModalVisible}
        onClose={() => setWalletModalVisible(false)}
      /> */}
      <CreateFlyerModal
        isVisible={createFlyerModalVisible}
        onClose={() => setCreateFlyerModalVisible(false)}
      />
      <BookmarksModal
        isVisible={bookmarksModalVisible}
        onClose={() => setBookmarksModalVisible(false)}
      />
      <ConnectionsModal
        isVisible={connectionsModalVisible}
        onClose={() => setConnectionsModalVisible(false)}
        onViewSharedEvents={(connection, otherUser) => {
          navigation.navigate("SharedEvents", { connection, otherUser });
        }}
        onAuthenticationScan={(token, callbackUrl, appName) => {
          setConnectionsModalVisible(false);
          navigation.navigate("Authenticate", { token, callbackUrl, appName });
        }}
      />
      <MiniAppsModal
        isVisible={miniAppsModalVisible}
        onClose={() => setMiniAppsModalVisible(false)}
        onOpenApp={handleOpenMiniApp}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
    flexDirection: "column",
  },
  topGradientContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 120, // Extends below the buttons (which are at top: 60 with ~40px height)
    zIndex: 1000,
  },
  cardContainer: {
    backgroundColor: theme.surface,
    height: 180,
    margin: 8,
    padding: 16,
    borderRadius: 12,
    borderColor: theme.border,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  venueContainer: {
    flex: 1,
    position: "absolute",
    bottom: 0,
    height: 220, // Dimensions.get("window").height -
    width: Dimensions.get("window").width,
    // borderTopColor: '#ddd',
    // borderTopWidth: 1,
    // borderTopRightRadius: 16,
    // borderTopLeftRadius: 16,
    // backgroundColor: '#d2e4dd',
    paddingLeft: 16,
    paddingRight: 16,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  slide: {},
  title: {
    fontSize: 24,
  },
  flatListContent: {
    // height: CURRENT_ITEM_TRANSLATE_Y * 2 + ITEM_LENGTH,
    // alignItems: 'center',
    marginBottom: CURRENT_ITEM_TRANSLATE_Y,
    paddingRight: 32,
  },
  itemContent: {
    marginHorizontal: SPACING * 3,
    alignItems: "center",
    backgroundColor: theme.surface,
    borderRadius: BORDER_RADIUS + SPACING * 2,
    height: 220,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: theme.textSecondary,
  },
  createAccountCard: {
    backgroundColor: theme.surfaceElevated,
    marginHorizontal: 16,
    marginTop: 16,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.border,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  createAccountIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(139, 92, 246, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  createAccountContent: {
    flex: 1,
  },
  createAccountTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: theme.text,
    marginBottom: 6,
  },
  createAccountDescription: {
    fontSize: 14,
    color: theme.textSecondary,
    lineHeight: 20,
    marginBottom: 14,
  },
  createAccountButton: {
    backgroundColor: "#8B5CF6",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
  },
  createAccountButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  // Skeleton styles for auth loading state
  authSkeleton: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 20,
    borderRadius: 16,
    backgroundColor: theme.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.border,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  skeletonCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.border,
    marginRight: 16,
  },
  skeletonContent: {
    flex: 1,
  },
  skeletonTitle: {
    width: "60%",
    height: 18,
    borderRadius: 4,
    backgroundColor: theme.border,
    marginBottom: 10,
  },
  skeletonText: {
    width: "90%",
    height: 14,
    borderRadius: 4,
    backgroundColor: theme.border,
    marginBottom: 6,
  },
  skeletonTextShort: {
    width: "70%",
    height: 14,
    borderRadius: 4,
    backgroundColor: theme.border,
    marginBottom: 14,
  },
  skeletonButton: {
    width: 100,
    height: 36,
    borderRadius: 8,
    backgroundColor: theme.border,
  },
});

export default CalendarScreen;
