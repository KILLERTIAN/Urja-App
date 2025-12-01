import api from './index';
import { Platform } from 'react-native';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    phone?: string;
    employee_id?: string;
    department?: string;
  };
}

// Test connection to backend
export const testConnection = async (): Promise<boolean> => {
  try {
    console.log('Testing connection to backend...');
    const response = await api.get('/worker/tasks');
    console.log('✅ Backend connection successful');
    return true;
  } catch (error) {
    console.error('❌ Backend connection failed:', error);
    return false;
  }
};

export const login = async (credentials: LoginCredentials): Promise<AuthResponse> => {
  console.log('Attempting login with:', credentials.email);
  
  // Test connection first
  const isConnected = await testConnection();
  if (!isConnected) {
    throw new Error('Cannot connect to server. Please check your network connection.');
  }
  
  const response = await api.post<AuthResponse>('/auth/login', credentials);
  
  console.log('Login response:', response.data);
  
  // Store token securely
  try {
    if (Platform.OS === 'web') {
      localStorage.setItem('accessToken', response.data.token);
      localStorage.setItem('refreshToken', response.data.token); // Use same token as refresh
    } else {
      const SecureStore = require('expo-secure-store');
      await SecureStore.setItemAsync('accessToken', String(response.data.token));
      await SecureStore.setItemAsync('refreshToken', String(response.data.token)); // Use same token as refresh
    }
    console.log('Tokens stored successfully');
  } catch (error) {
    console.error('Failed to store tokens:', error);
    throw error; // Re-throw to handle login failure
  }
  
  return response.data;
};

export const logout = async (): Promise<void> => {
  try {
    await api.post('/auth/logout');
  } catch (error) {
    console.error('Logout API call failed:', error);
  } finally {
    // Clear local tokens regardless of API call result
    if (Platform.OS === 'web') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    } else {
      const SecureStore = require('expo-secure-store');
      await SecureStore.deleteItemAsync('accessToken');
      await SecureStore.deleteItemAsync('refreshToken');
    }
  }
};

export const refreshAccessToken = async (): Promise<string> => {
  let refreshToken = null;
  if (Platform.OS === 'web') {
    refreshToken = localStorage.getItem('refreshToken');
  } else {
    const SecureStore = require('expo-secure-store');
    refreshToken = await SecureStore.getItemAsync('refreshToken');
  }
  
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  // For PostgreSQL backend, we don't have refresh endpoint yet
  // Just return the existing token for now
  return refreshToken;
};

export const registerPushToken = async (pushToken: string): Promise<void> => {
  await api.post('/worker/register-device', { pushToken });
};
