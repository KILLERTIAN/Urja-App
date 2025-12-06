import { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import { useStore } from '../store/useStore';
import { login as apiLogin, logout as apiLogout } from '../api/auth';

// Conditional imports for native modules
let SecureStore: any;
let initDatabase: any;

if (Platform.OS !== 'web') {
  try {
    SecureStore = require('expo-secure-store');
    initDatabase = require('../libs/db').initDatabase;
  } catch (e) {
    console.warn('Native modules not available');
  }
}

export const useAuth = () => {
  const [isLoading, setIsLoading] = useState(true);
  const { user, setUser, logout: storeLogout } = useStore();

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      // Initialize database (only on native)
      if (Platform.OS !== 'web' && initDatabase) {
        await initDatabase();
      }

      // Check for stored user
      let userJson = null;
      if (Platform.OS === 'web') {
        userJson = localStorage.getItem('user');
      } else if (SecureStore) {
        userJson = await SecureStore.getItemAsync('user');
      }

      if (userJson) {
        const user = JSON.parse(userJson);
        setUser(user);
        console.log('✅ Restored user session:', user.name);
      }
    } catch (error) {
      console.error('Failed to check auth status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await apiLogin({ email, password });
      
      // Update store with user info (no token needed)
      setUser(response.user);
      console.log('✅ User logged in:', response.user.name);
      return { success: true };
    } catch (error: any) {
      console.error('❌ Login failed:', error);
      
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Login failed',
      };
    }
  };

  const logout = async () => {
    try {
      await apiLogout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      storeLogout();
    }
  };

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
  };
};
