import api from './index';
import { Platform } from 'react-native';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    phone_number?: string;
    employee_id?: string;
    department?: string;
  };
}

export const login = async (credentials: LoginCredentials): Promise<AuthResponse> => {
  console.log('🔐 Attempting login with:', credentials.email);
  
  const response = await api.post<AuthResponse>('/auth/login', credentials);
  
  console.log('✅ Login successful:', response.data.user.name);
  
  // Store user info (no tokens needed for simple auth)
  try {
    const userJson = JSON.stringify(response.data.user);
    if (Platform.OS === 'web') {
      localStorage.setItem('user', userJson);
    } else {
      const SecureStore = require('expo-secure-store');
      await SecureStore.setItemAsync('user', userJson);
    }
    console.log('✅ User info stored successfully');
  } catch (error) {
    console.error('Failed to store user info:', error);
  }
  
  return response.data;
};

export const logout = async (): Promise<void> => {
  console.log('🚪 Logging out...');
  
  // Clear local user data
  if (Platform.OS === 'web') {
    localStorage.removeItem('user');
  } else {
    const SecureStore = require('expo-secure-store');
    await SecureStore.deleteItemAsync('user');
  }
  
  console.log('✅ Logged out successfully');
};

export const registerPushToken = async (pushToken: string): Promise<void> => {
  await api.post('/worker/register-device', { pushToken });
};
