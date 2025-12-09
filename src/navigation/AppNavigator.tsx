import React, { useEffect, useRef } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  Animated,
  Platform,
  View,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../hooks/useAuth";
import { useSocket } from "../hooks/useSocket";
import { useOfflineSync } from "../hooks/useOfflineSync";
import { triggerHaptic } from "../libs/haptics";
import { colors } from "../theme";

// Screens
import LoginScreen from "../screens/LoginScreen";
import DashboardScreen from "../screens/DashboardScreen";
import MapScreen from "../screens/MapScreen";
import TaskDetailScreen from "../screens/TaskDetailScreen";
import OfflineQueueScreen from "../screens/OfflineQueueScreen";
import SettingsScreen from "../screens/SettingsScreen";
import ProfileScreen from "../screens/ProfileScreen";
import CameraScannerScreen from "../screens/CameraScannerScreen";
import ScanResultScreen from "../screens/ScanResultScreen";
import EquipmentDetailScreen from "../screens/EquipmentDetailScreen";
import ComponentDetailScreen from "../screens/ComponentDetailScreen";

export type RootStackParamList = {
  Login: undefined;
  Main: undefined;
  TaskDetail: { taskId: string };
  Profile: undefined;
  CameraScanner: undefined;
  ScanResult: { componentData: any };
  EquipmentDetail: { qrCode: string };
  ComponentDetail: { equipmentId: string; equipmentType: string };
};

export type MainTabParamList = {
  Dashboard: undefined;
  Map: undefined;
  Scanner: undefined;
  Queue: undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// Animated Tab Bar Icon Component
const AnimatedTabIcon = ({
  name,
  color,
  focused,
}: {
  name: any;
  color: string;
  focused: boolean;
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: focused ? 1.15 : 1,
      friction: 4,
      tension: 40,
      useNativeDriver: true,
    }).start();
  }, [focused]);

  return (
    <Animated.View
      style={{
        transform: [{ scale: scaleAnim }],
      }}
    >
      <Ionicons name={name} size={24} color={color} />
    </Animated.View>
  );
};

// Custom Tab Bar Button Component for Center Camera Button
const CenterCameraButton = ({ onPress }: { onPress: () => void }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    // Add a quick press animation
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();

    triggerHaptic("medium");
    onPress();
  };

  return (
    <TouchableOpacity
      style={styles.centerButton}
      onPress={handlePress}
      activeOpacity={0.8}
    >
      <Animated.View
        style={[
          styles.centerButtonContainer,
          {
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <LinearGradient
          colors={
            ["#F97316", "#FB923C", "#EA580C"] as [string, string, ...string[]]
          } // Orange gradient with brighter middle
          style={styles.centerButtonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.centerButtonInner}>
            <MaterialCommunityIcons
              name="qrcode-scan"
              size={30}
              color="white"
            />
          </View>
        </LinearGradient>

        {/* Inner shine effect */}
        <LinearGradient
          colors={
            [
              "rgba(255,255,255,0.3)",
              "rgba(255,255,255,0.1)",
              "transparent",
            ] as [string, string, ...string[]]
          }
          style={styles.shineEffect}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        />
      </Animated.View>
    </TouchableOpacity>
  );
};

const MainTabs = () => {
  const navigation = useNavigation();

  const handleCameraPress = () => {
    (navigation as any).navigate("CameraScanner");
  };

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary[600],
        tabBarInactiveTintColor: colors.neutral[500],
        tabBarStyle: {
          position: "absolute",
          backgroundColor: "rgba(255, 255, 255, 0.98)",
          borderTopWidth: 0,
          elevation: 0,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.1,
          shadowRadius: 16,
          height: Platform.OS === "ios" ? 88 : 80,
          paddingBottom: Platform.OS === "ios" ? 28 : 20,
          paddingTop: 12,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          marginHorizontal: 0,
          overflow: "visible",
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          marginTop: 4,
        },
        tabBarItemStyle: {
          paddingVertical: 4,
        },
        tabBarBackground: () => (
          <BlurView intensity={90} style={{ flex: 1 }}>
            <LinearGradient
              colors={
                ["rgba(255, 255, 255, 0.98)", "rgba(248, 250, 252, 0.98)"] as [
                  string,
                  string,
                  ...string[],
                ]
              }
              style={{ flex: 1 }}
            />
          </BlurView>
        ),
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: "Tasks",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon
              name={focused ? "list" : "list-outline"}
              color={color}
              focused={focused}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Map"
        component={MapScreen}
        options={{
          tabBarLabel: "Map",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon
              name={focused ? "map" : "map-outline"}
              color={color}
              focused={focused}
            />
          ),
        }}
      />

      {/* Center Camera Button */}
      <Tab.Screen
        name="Scanner"
        component={View}
        options={{
          tabBarLabel: "",
          tabBarIcon: () => null,
          tabBarButton: () => (
            <CenterCameraButton onPress={handleCameraPress} />
          ),
        }}
      />

      <Tab.Screen
        name="Queue"
        component={OfflineQueueScreen}
        options={{
          tabBarLabel: "Queue",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon
              name={focused ? "cloud-upload" : "cloud-upload-outline"}
              color={color}
              focused={focused}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: "Settings",
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon
              name={focused ? "cog" : "cog-outline"}
              color={color}
              focused={focused}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const AppNavigator = () => {
  const { isAuthenticated, isLoading } = useAuth();

  // Initialize socket and offline sync for authenticated users
  useSocket();
  useOfflineSync();

  if (isLoading) {
    return null; // Or a loading screen
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
          animationDuration: 300,
        }}
      >
        {!isAuthenticated ? (
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{
              animation: "fade",
            }}
          />
        ) : (
          <>
            <Stack.Screen
              name="Main"
              component={MainTabs}
              options={{
                animation: "fade",
              }}
            />
            <Stack.Screen
              name="TaskDetail"
              component={TaskDetailScreen}
              options={{
                headerShown: true,
                title: "Task Details",
                presentation: "modal",
                animation: "slide_from_bottom",
                headerStyle: {
                  backgroundColor: colors.primary[500],
                },
                headerTintColor: "#fff",
                headerTitleStyle: {
                  fontWeight: "800",
                  fontSize: 18,
                },
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="Profile"
              component={ProfileScreen}
              options={{
                headerShown: false,
                presentation: "card",
                animation: "slide_from_right",
              }}
            />
            <Stack.Screen
              name="CameraScanner"
              component={CameraScannerScreen}
              options={{
                headerShown: false,
                presentation: "fullScreenModal",
                animation: "slide_from_bottom",
                animationDuration: 400,
              }}
            />
            <Stack.Screen
              name="ScanResult"
              component={ScanResultScreen}
              options={{
                headerShown: false,
                presentation: "modal",
                animation: "slide_from_bottom",
                animationDuration: 300,
              }}
            />
            <Stack.Screen
              name="EquipmentDetail"
              component={EquipmentDetailScreen}
              options={{
                headerShown: false,
                presentation: "modal",
                animation: "slide_from_bottom",
                animationDuration: 300,
              }}
            />
            <Stack.Screen
              name="ComponentDetail"
              component={ComponentDetailScreen}
              options={{
                headerShown: false,
                presentation: "modal",
                animation: "slide_from_bottom",
                animationDuration: 300,
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  // Center Camera Button Styles
  centerButton: {
    top: -30,
    justifyContent: "center",
    alignItems: "center",
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "transparent",
  },
  centerButtonContainer: {
    width: 65,
    height: 65,
    borderRadius: 32.5,
    overflow: "hidden",
    shadowColor: "#F97316",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
    position: "relative",
  },
  centerButtonGradient: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 32.5,
  },
  centerButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  shineEffect: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "40%",
    borderTopLeftRadius: 32.5,
    borderTopRightRadius: 32.5,
  },
});

export default AppNavigator;
