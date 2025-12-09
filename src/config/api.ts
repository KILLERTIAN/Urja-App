/**
 * API Configuration
 * 
 * To connect to your local backend from the mobile app:
 * 1. Find your computer's local IP address:
 *    - Windows: Run `ipconfig` in cmd, look for IPv4 Address
 *    - Mac/Linux: Run `ifconfig` or `ip addr`, look for inet address
 * 2. Replace the IP address below with your computer's IP
 * 3. Make sure your computer and phone are on the same WiFi network
 * 4. Make sure the backend server is running on port 8000
 */

// Replace this with your computer's local IP address
const LOCAL_IP = '172.16.24.135'; // Your Mac's local IP address

export const API_CONFIG = {
  // Base URL for the backend API
  BASE_URL: `http://${LOCAL_IP}:8000`,
  
  // API endpoints
  ENDPOINTS: {
    COMPONENT_DETAILS: (equipmentId: string) => `/api/component/${equipmentId}`,
    COMPONENT_QR: (equipmentId: string) => `/api/component/${equipmentId}/qr`,
    GENERATE_ALL_QR: '/api/component/qr/generate-all',
  },
  
  // Timeout settings
  TIMEOUT: 10000, // 10 seconds
};

// Helper function to get full URL
export const getApiUrl = (endpoint: string): string => {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
};

// Helper to check if API is reachable
export const checkApiConnection = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/health`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return response.ok;
  } catch (error) {
    console.error('API connection check failed:', error);
    return false;
  }
};
