require('dotenv').config();

module.exports = {
  expo: {
    name: "Urja Sarthi",
    slug: "urja-sarthi",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/urja-iOS-Default-1024x1024@1x.png",
    userInterfaceStyle: "light",
    splash: {
      image: "./assets/urja-iOS-Default-1024x1024@1x.png",
      resizeMode: "contain",
      backgroundColor: "#FFFFFF"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.urjasarthi.mobile",
      infoPlist: {
        NSCameraUsageDescription: "This app needs camera access to capture photos of substation equipment.",
        NSPhotoLibraryUsageDescription: "This app needs photo library access to attach images to reports.",
        NSLocationWhenInUseUsageDescription: "This app needs location access to navigate to assigned substations."
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/urja-iOS-Default-1024x1024@1x.png",
        backgroundColor: "#FFFFFF"
      },
      package: "com.urjasarthi.mobile",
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
          cameraPermission: "Allow Urja Sarthi to access your camera to capture equipment photos."
        }
      ],
      [
        "expo-location",
        {
          locationAlwaysAndWhenInUsePermission: "Allow Urja Sarthi to use your location to navigate to substations."
        }
      ],
      "expo-secure-store",
      "expo-sqlite"
    ],
    extra: {
      eas: {
        projectId: ""
      },
      apiUrl: process.env.API_BASE_URL || "http://localhost:4000/api",
      wsUrl: process.env.WEBSOCKET_URL || "ws://localhost:4000",
      osmTileUrl: process.env.OSM_TILE_URL || "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      expoPushTokenEndpoint: process.env.EXPO_PUSH_TOKEN_ENDPOINT || "/worker/register-device"
    }
  }
};
