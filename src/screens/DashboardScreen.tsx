import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Animated,
  Easing,
  StatusBar,
  Platform,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "../components/Card";
import {
  SkeletonLoader,
  SkeletonList,
} from "../components/feedback/SkeletonLoader";
import { useStore } from "../store/useStore";
import { fetchTasks } from "../api/tasks";
import { saveTasks } from "../libs/db";
import { haptic } from "../libs/haptics";
import { colors, gradients } from "../theme";

const DashboardScreen = () => {
  const navigation = useNavigation();
  const { tasks, setTasks, isOnline } = useStore();

  // Ensure tasks is always an array
  const safeTasks = Array.isArray(tasks) ? tasks : [];

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["tasks"],
    queryFn: fetchTasks,
    enabled: isOnline,
  });

  useEffect(() => {
    if (data && Array.isArray(data)) {
      console.log('📋 Setting tasks:', data.length, 'tasks');
      setTasks(data);
      saveTasks(data).catch(console.error);
    }
  }, [data]);

  // Animated Task Card Component
  const AnimatedTaskCard = ({ item, index }: { item: any; index: number }) => {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;
    const scaleAnim = useRef(new Animated.Value(0.9)).current;

    useEffect(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          delay: index * 80,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          friction: 8,
          tension: 40,
          delay: index * 80,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 6,
          tension: 40,
          delay: index * 80,
          useNativeDriver: true,
        }),
      ]).start();
    }, []);

    const priorityColorMap = {
      low: colors.success,
      medium: colors.warning,
      high: colors.error,
      urgent: "#dc2626",
    } as const;
    const priorityColor: string =
      priorityColorMap[item.priority as keyof typeof priorityColorMap] ||
      colors.neutral[500];

    const priorityGradientMap = {
      low: [colors.success, "#059669"],
      medium: [colors.warning, colors.primary[600]],
      high: [colors.error, "#dc2626"],
      urgent: ["#dc2626", "#991b1b"],
    } as const;
    const priorityGradient: readonly string[] = priorityGradientMap[
      item.priority as keyof typeof priorityGradientMap
    ] || [colors.neutral[500], colors.neutral[600]];

    const statusIconMap = {
      assigned: "time-outline",
      in_progress: "hourglass-outline",
      completed: "checkmark-circle",
      urgent: "alert-circle",
    } as const;
    const statusIcon =
      statusIconMap[item.status as keyof typeof statusIconMap] ||
      "document-outline";

    return (
      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
        }}
      >
        <TouchableOpacity
          onPress={() => {
            haptic.buttonPress();
            (navigation as any).navigate("TaskDetail", { taskId: item.id });
          }}
          activeOpacity={0.7}
        >
          <View style={styles.taskCard}>
            <BlurView intensity={60} style={styles.cardBlur}>
              <LinearGradient
                colors={[
                  "rgba(255, 255, 255, 0.95)",
                  "rgba(255, 255, 255, 0.85)",
                ]}
                style={styles.cardGradient}
              >
                <View style={styles.taskHeader}>
                  <View style={styles.taskTitleContainer}>
                    <View
                      style={[
                        styles.iconContainer,
                        { backgroundColor: colors.primary[100] },
                      ]}
                    >
                      <Ionicons
                        name="business"
                        size={20}
                        color={colors.primary[700]}
                      />
                    </View>
                    <Text style={styles.taskTitle} numberOfLines={1}>
                      {item.substationName}
                    </Text>
                  </View>
                  <LinearGradient
                    colors={priorityGradient as [string, string, ...string[]]}
                    style={styles.priorityBadge}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.priorityText}>
                      {item.priority.toUpperCase()}
                    </Text>
                  </LinearGradient>
                </View>

                <Text style={styles.taskDescription} numberOfLines={2}>
                  {item.description}
                </Text>

                <View style={styles.taskFooter}>
                  <View style={styles.dateContainer}>
                    <Ionicons
                      name="calendar-outline"
                      size={14}
                      color={colors.primary[600]}
                    />
                    <Text style={styles.taskDate}>
                      {format(new Date(item.assignedAt), "MMM dd, yyyy")}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(item.status) + "20" },
                    ]}
                  >
                    <Ionicons
                      name={statusIcon as any}
                      size={14}
                      color={getStatusColor(item.status)}
                    />
                    <Text
                      style={[
                        styles.taskStatus,
                        { color: getStatusColor(item.status) },
                      ]}
                    >
                      {item.status.replace("_", " ").toUpperCase()}
                    </Text>
                  </View>
                </View>
              </LinearGradient>
            </BlurView>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderTask = ({ item, index }: { item: any; index: number }) => {
    return <AnimatedTaskCard item={item} index={index} />;
  };

  // Show loading skeleton while data is loading
  if (isLoading && safeTasks.length === 0) {
    return (
      <View style={styles.container}>
        <StatusBar
          barStyle="light-content"
          backgroundColor={colors.primary[500]}
        />
        <LinearGradient
          colors={gradients.primary}
          style={styles.headerGradient}
        >
          <SafeAreaView edges={["top"]}>
            <View style={styles.header}>
              <View>
                <Text style={styles.greeting}>Welcome back!</Text>
                <Text style={styles.title}>My Tasks</Text>
              </View>
            </View>

            <View style={styles.statsContainer}>
              <View style={styles.statCard}>
                <SkeletonLoader width={40} height={24} />
                <SkeletonLoader
                  width={60}
                  height={12}
                  style={{ marginTop: 4 }}
                />
              </View>
              <View style={styles.statCard}>
                <SkeletonLoader width={40} height={24} />
                <SkeletonLoader
                  width={60}
                  height={12}
                  style={{ marginTop: 4 }}
                />
              </View>
              <View style={styles.statCard}>
                <SkeletonLoader width={40} height={24} />
                <SkeletonLoader
                  width={60}
                  height={12}
                  style={{ marginTop: 4 }}
                />
              </View>
            </View>
          </SafeAreaView>
        </LinearGradient>

        <SkeletonList count={5} style={styles.list} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={colors.primary[500]}
      />
      <LinearGradient colors={gradients.primary} style={styles.headerGradient}>
        <SafeAreaView edges={["top"]}>
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>Welcome back!</Text>
              <Text style={styles.title}>My Tasks</Text>
            </View>
            <View style={styles.headerRight}>
              {!isOnline && (
                <View style={styles.offlineBadge}>
                  <Ionicons name="cloud-offline" size={16} color="#fff" />
                  <Text style={styles.offlineText}>Offline</Text>
                </View>
              )}
              <TouchableOpacity
                style={styles.profileButton}
                onPress={() => {
                  haptic.buttonPress();
                  (navigation as any).navigate("Profile");
                }}
                activeOpacity={0.7}
              >
                <Image
                  source={require("../../assets/avatar.png")}
                  style={styles.profileAvatar}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.statsContainer}>
            <BlurView intensity={40} style={styles.statCard}>
              <LinearGradient
                colors={[
                  "rgba(255, 255, 255, 0.3)",
                  "rgba(255, 255, 255, 0.15)",
                ]}
                style={styles.statGradient}
              >
                <Text style={styles.statNumber}>{tasks.length}</Text>
                <Text style={styles.statLabel}>Total</Text>
              </LinearGradient>
            </BlurView>
            <BlurView intensity={40} style={styles.statCard}>
              <LinearGradient
                colors={[
                  "rgba(255, 255, 255, 0.3)",
                  "rgba(255, 255, 255, 0.15)",
                ]}
                style={styles.statGradient}
              >
                <Text style={styles.statNumber}>
                  {safeTasks.filter((t) => t.status === "in_progress").length}
                </Text>
                <Text style={styles.statLabel}>Active</Text>
              </LinearGradient>
            </BlurView>
            <BlurView intensity={40} style={styles.statCard}>
              <LinearGradient
                colors={[
                  "rgba(255, 255, 255, 0.3)",
                  "rgba(255, 255, 255, 0.15)",
                ]}
                style={styles.statGradient}
              >
                <Text style={styles.statNumber}>
                  {safeTasks.filter((t) => t.status === "completed").length}
                </Text>
                <Text style={styles.statLabel}>Done</Text>
              </LinearGradient>
            </BlurView>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <FlatList
        data={safeTasks}
        renderItem={renderTask}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refetch}
            tintColor={colors.primary[500]}
            colors={[colors.primary[500]]}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name="clipboard-outline"
              size={64}
              color={colors.neutral[300]}
            />
            <Text style={styles.emptyText}>No tasks assigned</Text>
            <Text style={styles.emptySubtext}>New tasks will appear here</Text>
          </View>
        }
      />
    </View>
  );
};

const getStatusColor = (status: string) => {
  switch (status) {
    case "completed":
      return colors.success;
    case "in_progress":
      return colors.warning;
    case "urgent":
      return colors.error;
    default:
      return colors.neutral[500];
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerGradient: {
    paddingBottom: 28,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 0,
    overflow: "visible",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
    marginBottom: 24,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 4,
  },
  profileButton: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 0,
  },
  profileAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.4)",
  },
  greeting: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.85)",
    fontWeight: "600",
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 32,
    fontWeight: "900",
    color: "#fff",
    letterSpacing: -0.5,
  },
  offlineBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(239, 68, 68, 0.9)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 0,
  },
  offlineText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  statsContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  statGradient: {
    padding: 16,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 28,
    fontWeight: "900",
    color: "#fff",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: "rgba(255, 255, 255, 0.95)",
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  list: {
    padding: 16,
    paddingBottom: 100,
  },
  taskCard: {
    marginBottom: 16,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.5)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 0,
  },
  cardBlur: {
    borderRadius: 20,
  },
  cardGradient: {
    padding: 18,
  },
  taskHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  taskTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    marginRight: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  taskTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.neutral[900],
    flex: 1,
    letterSpacing: -0.3,
  },
  priorityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 0,
  },
  priorityText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  taskDescription: {
    fontSize: 14,
    color: colors.neutral[600],
    marginBottom: 16,
    lineHeight: 20,
  },
  taskFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dateContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  taskDate: {
    fontSize: 12,
    color: colors.primary[700],
    fontWeight: "600",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  taskStatus: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 18,
    color: colors.neutral[600],
    fontWeight: "700",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.neutral[400],
    marginTop: 8,
  },
});

export default DashboardScreen;
