import React, { useEffect, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Animated, Platform, View, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import { useOfflineSync } from '../hooks/useOfflineSync';
import { triggerHaptic } from '../libs/haptics';
import { colors } from '../theme';

// Screens
import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/DashboardScreen';
import MapScreen from '../screens/MapScreen';
import TaskDetailScreen from '../screens/TaskDetailScreen';
import OfflineQueueScreen from '../screens/OfflineQueueScreen';
import ProfileScreen from '../screens/ProfileScreen';
import CameraScannerScreen from '../screens/CameraScannerScreen';
import ScanResultScreen from '../screens/ScanResultScreen';



export type RootStackParamList = {
  Login: undefined;
  Main: undefined;
  TaskDetail: { taskId: string };
  CameraScanner: undefined;
  ScanResult: { componentData: any };
};

export type MainTabParamList = {
  Dashboard: undefined;
  Map: undefined;
  Scanner: undefined;
  Queue: undefined;
  Profile: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// Animated Tab Bar Icon Component
const AnimatedTabIcon = ({ name, color, focused }: { name: any; color: string; focused: boolean }) => {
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
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const ring1Anim = useRef(new Animated.Value(0)).current;
  const ring2Anim = useRef(new Animated.Value(0)).current;
  const ring3Anim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0.7)).current;

  useEffect(() => {
    // Breathing animation
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    );

    // Glow animation
    const glowAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.6,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    );

    // Ring 1 animation (innermost)
    const ring1Animation = Animated.loop(
      Animated.sequence([
        Animated.timing(ring1Anim, {
          toValue: 1,
          duration: 2500,
          useNativeDriver: true,
        }),
        Animated.timing(ring1Anim, {
          toValue: 0,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.delay(500),
      ])
    );

    // Ring 2 animation (middle)
    const ring2Animation = Animated.loop(
      Animated.sequence([
        Animated.delay(400),
        Animated.timing(ring2Anim, {
          toValue: 1,
          duration: 2500,
          useNativeDriver: true,
        }),
        Animated.timing(ring2Anim, {
          toValue: 0,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.delay(100),
      ])
    );

    // Ring 3 animation (outermost)
    const ring3Animation = Animated.loop(
      Animated.sequence([
        Animated.delay(800),
        Animated.timing(ring3Anim, {
          toValue: 1,
          duration: 2500,
          useNativeDriver: true,
        }),
        Animated.timing(ring3Anim, {
          toValue: 0,
          duration: 100,
          useNativeDriver: true,
        }),
      ])
    );

    pulseAnimation.start();
    glowAnimation.start();
    ring1Animation.start();
    ring2Animation.start();
    ring3Animation.start();

    return () => {
      pulseAnimation.stop();
      glowAnimation.stop();
      ring1Animation.stop();
      ring2Animation.stop();
      ring3Animation.stop();
    };
  }, []);

  const handlePress = () => {
    triggerHaptic('medium');
    onPress();
  };

  const ring1Scale = ring1Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.8],
  });

  const ring1Opacity = ring1Anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.8, 0.4, 0],
  });

  const ring2Scale = ring2Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.2],
  });

  const ring2Opacity = ring2Anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.7, 0.3, 0],
  });

  const ring3Scale = ring3Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.6],
  });

  const ring3Opacity = ring3Anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.6, 0.2, 0],
  });

  return (
    <TouchableOpacity
      style={styles.centerButton}
      onPress={handlePress}
      activeOpacity={0.8}
    >
      {/* Animated Rings */}
      <Animated.View
        style={[
          styles.animatedRing,
          {
            transform: [{ scale: ring3Scale }],
            opacity: ring3Opacity,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.animatedRing,
          {
            transform: [{ scale: ring2Scale }],
            opacity: ring2Opacity,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.animatedRing,
          {
            transform: [{ scale: ring1Scale }],
            opacity: ring1Opacity,
          },
        ]}
      />

      {/* Outer Glow Ring */}
      <Animated.View
        style={[
          styles.centerButtonGlow,
          {
            opacity: glowAnim,
            transform: [{ scale: pulseAnim }],
          },
        ]}
      />

      {/* Main Button */}
      <Animated.View
        style={[
          styles.centerButtonContainer,
          {
            transform: [{ scale: pulseAnim }],
          },
        ]}
      >
        <LinearGradient
          colors={['#3b82f6', '#2563eb', '#1d4ed8'] as [string, string, ...string[]]}
          style={styles.centerButtonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <BlurView intensity={20} style={styles.centerButtonBlur}>
            <Ionicons name="camera" size={28} color="#ffffff" />
          </BlurView>
        </LinearGradient>
      </Animated.View>

      {/* Inner Highlight */}
      <Animated.View
        style={[
          styles.centerButtonHighlight,
          {
            opacity: glowAnim,
          },
        ]}
      />
    </TouchableOpacity>
  );
};

const MainTabs = () => {
  const navigation = useNavigation();

  const handleCameraPress = () => {
    (navigation as any).navigate('CameraScanner');
  };

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary[600],
        tabBarInactiveTintColor: colors.neutral[500],
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: 'rgba(255, 255, 255, 0.98)',
          borderTopWidth: 0,
          elevation: 0,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.1,
          shadowRadius: 16,
          height: Platform.OS === 'ios' ? 88 : 80,
          paddingBottom: Platform.OS === 'ios' ? 28 : 20,
          paddingTop: 12,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          marginHorizontal: 0,
          overflow: 'visible',
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 4,
        },
        tabBarItemStyle: {
          paddingVertical: 4,
        },
        tabBarBackground: () => (
          <BlurView intensity={90} style={{ flex: 1 }}>
            <LinearGradient
              colors={['rgba(255, 255, 255, 0.98)', 'rgba(248, 250, 252, 0.98)'] as [string, string, ...string[]]}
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
          tabBarLabel: 'Tasks',
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon name={focused ? 'list' : 'list-outline'} color={color} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Map"
        component={MapScreen}
        options={{
          tabBarLabel: 'Map',
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon name={focused ? 'map' : 'map-outline'} color={color} focused={focused} />
          ),
        }}
      />

      {/* Center Camera Button */}
      <Tab.Screen
        name="Scanner"
        component={View}
        options={{
          tabBarLabel: '',
          tabBarIcon: () => null,
          tabBarButton: () => <CenterCameraButton onPress={handleCameraPress} />,
        }}
      />

      <Tab.Screen
        name="Queue"
        component={OfflineQueueScreen}
        options={{
          tabBarLabel: 'Queue',
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon name={focused ? 'cloud-upload' : 'cloud-upload-outline'} color={color} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <AnimatedTabIcon name={focused ? 'person' : 'person-outline'} color={color} focused={focused} />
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
          animation: 'slide_from_right',
          animationDuration: 300,
        }}
      >
        {!isAuthenticated ? (
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{
              animation: 'fade',
            }}
          />
        ) : (
          <>
            <Stack.Screen
              name="Main"
              component={MainTabs}
              options={{
                animation: 'fade',
              }}
            />
            <Stack.Screen
              name="TaskDetail"
              component={TaskDetailScreen}
              options={{
                headerShown: true,
                title: 'Task Details',
                presentation: 'modal',
                animation: 'slide_from_bottom',
                headerStyle: {
                  backgroundColor: colors.primary[500],
                },
                headerTintColor: '#fff',
                headerTitleStyle: {
                  fontWeight: '800',
                  fontSize: 18,
                },
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="CameraScanner"
              component={CameraScannerScreen}
              options={{
                headerShown: false,
                presentation: 'fullScreenModal',
                animation: 'slide_from_bottom',
                animationDuration: 400,
              }}
            />
            <Stack.Screen
              name="ScanResult"
              component={ScanResultScreen}
              options={{
                headerShown: false,
                presentation: 'modal',
                animation: 'slide_from_bottom',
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
    justifyContent: 'center',
    alignItems: 'center',
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'transparent',
  },
  centerButtonGlow: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: '#fa8460ff',
    backgroundColor: 'transparent',
    shadowColor: '#fa8460ff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 8,
  },
  centerButtonContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  centerButtonGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerButtonBlur: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  centerButtonHighlight: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    top: 10,
    left: 10,
  },
  animatedRing: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: '#fa8460ff',
    backgroundColor: 'transparent',
    shadowColor: '#fa8460ff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 4,
  },
});

export default AppNavigator;
