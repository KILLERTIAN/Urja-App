import 'dotenv/config';

export default {
  expo: {
    name: "INDRA Mobile",
    slug: "indra-mobile",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "automatic",
    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#f59e0b"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.indra.mobile",
      infoPlist: {
        NSCameraUsageDescription: "This app needs camera access to capture photos of substation equipment.",
        NSPhotoLibraryUsageDescription: "This app needs photo library access to attach images to reports.",
        NSLocationWhenInUseUsageDescription: "This app needs location access to navigate to assigned substations."
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#f59e0b"
      },
      package: "com.indra.mobile",
      permissions: [
        "CAMERA",
        "READ_EXTERNAL_STORAGE",
        "WRITE_EXTERNAL_STORAGE",
        "ACCESS_FINE_LOCATION",
        "ACCESS_COARSE_LOCATION"
      ]
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    plugins: [
      [
        "expo-notifications",
        {
          icon: "./assets/notification-icon.png",
          color: "#f59e0b"
        }
      ],
      [
        "expo-camera",
        {
          cameraPermission: "Allow INDRA to access your camera to capture equipment photos."
        }
      ],
      [
        "expo-location",
        {
          locationAlwaysAndWhenInUsePermission: "Allow INDRA to use your location to navigate to substations."
        }
      ]
    ],
    extra: {
      eas: {
        projectId: ""
      },
      // Load from .env file
      apiUrl: process.env.API_BASE_URL || "http://localhost:3000/api",
      wsUrl: process.env.WEBSOCKET_URL || "ws://localhost:3000",
      osmTileUrl: process.env.OSM_TILE_URL || "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      expoPushTokenEndpoint: process.env.EXPO_PUSH_TOKEN_ENDPOINT || "/worker/register-device"
    }
  }
};
