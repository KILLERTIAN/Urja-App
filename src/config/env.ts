import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Get environment variables from .env file via expo-constants
const extra = Constants.expoConfig?.extra || {};

// API Configuration
export const API_BASE_URL = extra.apiUrl || process.env.API_BASE_URL || 'http://localhost:4000/api';
export const WEBSOCKET_URL = extra.wsUrl || process.env.WEBSOCKET_URL || 'ws://localhost:4000';

// Fallback URLs for different platforms
export const getFallbackApiUrl = () => {
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:4000/api'; // Android emulator
  }
  return 'http://localhost:4000/api';
};

// Map Configuration
export const OSM_TILE_URL = extra.osmTileUrl || process.env.OSM_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

// Push Notifications
export const EXPO_PUSH_TOKEN_ENDPOINT = extra.expoPushTokenEndpoint || process.env.EXPO_PUSH_TOKEN_ENDPOINT || '/worker/register-device';

// Log configuration (only in development)
if (__DEV__) {
  console.log('📝 Environment Configuration:');
  console.log('  API Base URL:', API_BASE_URL);
  console.log('  WebSocket URL:', WEBSOCKET_URL);
  console.log('  Platform:', Platform.OS);
}

export default {
  API_BASE_URL,
  WEBSOCKET_URL,
  OSM_TILE_URL,
  EXPO_PUSH_TOKEN_ENDPOINT,
  getFallbackApiUrl,
};
