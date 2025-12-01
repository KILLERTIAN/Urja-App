import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  StatusBar,
  Platform,
  ScrollView,
  Switch,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';
import { useStore } from '../store/useStore';
import { colors, gradients } from '../theme';
import { haptic } from '../libs/haptics';

const SettingsScreen = ({ navigation }: any) => {
  const { user, logout } = useAuth();
  const { isOnline, pushToken } = useStore();
  
  // Settings state
  const [notificationsEnabled, setNotificationsEnabled] = useState(!!pushToken);
  const [locationEnabled, setLocationEnabled] = useState(true);
  const [offlineModeEnabled, setOfflineModeEnabled] = useState(true);
  const [hapticFeedback, setHapticFeedback] = useState(true);

  const handleLogout = () => {
    haptic.buttonPress();
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Logout', 
        style: 'destructive', 
        onPress: () => {
          haptic.buttonPress();
          logout();
        }
      },
    ]);
  };

  const handleToggle = (setter: (value: boolean) => void, currentValue: boolean) => {
    if (Platform.OS === 'ios') {
      haptic.selection();
    }
    setter(!currentValue);
  };

  const handleProfilePress = () => {
    haptic.buttonPress();
    navigation.navigate('Profile');
  };

  const SettingItem = ({ 
    icon, 
    title, 
    subtitle, 
    value, 
    onToggle, 
    type = 'toggle' 
  }: { 
    icon: string; 
    title: string; 
    subtitle?: string; 
    value?: boolean | string; 
    onToggle?: () => void;
    type?: 'toggle' | 'info' | 'action';
  }) => (
    <View style={styles.settingItem}>
      <View style={styles.settingLeft}>
        <View style={[styles.iconContainer, { backgroundColor: colors.primary[100] }]}>
          <Ionicons name={icon as any} size={20} color={colors.primary[700]} />
        </View>
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {type === 'toggle' && onToggle && (
        <Switch
          value={value as boolean}
          onValueChange={onToggle}
          trackColor={{ false: colors.neutral[300], true: colors.primary[400] }}
          thumbColor={Platform.OS === 'ios' ? undefined : (value ? colors.primary[600] : '#f4f3f4')}
          ios_backgroundColor={colors.neutral[300]}
        />
      )}
      {type === 'info' && (
        <Text style={styles.settingValue}>{value as string}</Text>
      )}
      {type === 'action' && (
        <Ionicons name="chevron-forward" size={20} color={colors.neutral[400]} />
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary[500]} />
      
      {/* Header with Profile */}
      <LinearGradient
        colors={gradients.primary as [string, string, ...string[]]}
        style={styles.headerGradient}
      >
        <SafeAreaView edges={['top']}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Settings</Text>
          </View>
          
          {/* Profile Section */}
          <TouchableOpacity
            style={styles.profileSection}
            onPress={handleProfilePress}
            activeOpacity={0.7}
            delayPressIn={0}
          >
            <View style={styles.avatarContainer}>
              <Image 
                source={require('../../assets/avatar.png')} 
                style={styles.avatar}
              />
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.userName}>{user?.name || 'User'}</Text>
              <Text style={styles.userEmail}>{user?.email || 'N/A'}</Text>
              <View style={styles.roleBadge}>
                <Ionicons name="briefcase" size={12} color="#fff" />
                <Text style={styles.roleText}>{user?.role || 'N/A'}</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={24} color="rgba(255, 255, 255, 0.8)" />
          </TouchableOpacity>
        </SafeAreaView>
      </LinearGradient>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* App Settings */}
        <View style={styles.glassCard}>
          <BlurView intensity={60} style={styles.cardBlur}>
            <LinearGradient
              colors={['rgba(255, 255, 255, 0.95)', 'rgba(255, 255, 255, 0.85)']}
              style={styles.cardGradient}
            >
              <Text style={styles.sectionTitle}>
                <Ionicons name="settings-outline" size={20} color={colors.primary[600]} /> App Settings
              </Text>
              
              <SettingItem
                icon="notifications-outline"
                title="Push Notifications"
                subtitle="Receive task updates and alerts"
                value={notificationsEnabled}
                onToggle={() => handleToggle(setNotificationsEnabled, notificationsEnabled)}
              />
              
              <SettingItem
                icon="location-outline"
                title="Location Services"
                subtitle="Enable GPS for task navigation"
                value={locationEnabled}
                onToggle={() => handleToggle(setLocationEnabled, locationEnabled)}
              />
              
              <SettingItem
                icon="cloud-offline-outline"
                title="Offline Mode"
                subtitle="Work without internet connection"
                value={offlineModeEnabled}
                onToggle={() => handleToggle(setOfflineModeEnabled, offlineModeEnabled)}
              />
              
              <SettingItem
                icon="phone-portrait-outline"
                title="Haptic Feedback"
                subtitle="Vibration on button press"
                value={hapticFeedback}
                onToggle={() => handleToggle(setHapticFeedback, hapticFeedback)}
              />
            </LinearGradient>
          </BlurView>
        </View>

        {/* System Status */}
        <View style={styles.glassCard}>
          <BlurView intensity={60} style={styles.cardBlur}>
            <LinearGradient
              colors={['rgba(255, 255, 255, 0.95)', 'rgba(255, 255, 255, 0.85)']}
              style={styles.cardGradient}
            >
              <Text style={styles.sectionTitle}>
                <Ionicons name="information-circle-outline" size={20} color={colors.primary[600]} /> System Status
              </Text>
              
              <View style={styles.statusRow}>
                <View style={styles.statusLeft}>
                  <Ionicons name="wifi-outline" size={18} color={colors.primary[600]} />
                  <Text style={styles.statusLabel}>Connection Status</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: isOnline ? colors.success : colors.error },
                  ]}
                >
                  <Ionicons name={isOnline ? "checkmark-circle" : "close-circle"} size={14} color="#fff" />
                  <Text style={styles.statusText}>
                    {isOnline ? 'Online' : 'Offline'}
                  </Text>
                </View>
              </View>
              
              <View style={styles.statusRow}>
                <View style={styles.statusLeft}>
                  <Ionicons name="notifications-outline" size={18} color={colors.primary[600]} />
                  <Text style={styles.statusLabel}>Push Token</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: pushToken ? colors.success : colors.neutral[400] },
                  ]}
                >
                  <Ionicons name={pushToken ? "checkmark-circle" : "close-circle"} size={14} color="#fff" />
                  <Text style={styles.statusText}>
                    {pushToken ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </BlurView>
        </View>

        {/* About */}
        <View style={styles.glassCard}>
          <BlurView intensity={60} style={styles.cardBlur}>
            <LinearGradient
              colors={['rgba(255, 255, 255, 0.95)', 'rgba(255, 255, 255, 0.85)']}
              style={styles.cardGradient}
            >
              <Text style={styles.sectionTitle}>
                <Ionicons name="help-circle-outline" size={20} color={colors.primary[600]} /> About
              </Text>
              
              <SettingItem
                icon="information-circle-outline"
                title="App Version"
                value="1.0.0"
                type="info"
              />
              
              <SettingItem
                icon="document-text-outline"
                title="Terms of Service"
                type="action"
              />
              
              <SettingItem
                icon="shield-checkmark-outline"
                title="Privacy Policy"
                type="action"
              />
            </LinearGradient>
          </BlurView>
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#ef4444', '#dc2626']}
            style={styles.logoutGradient}
          >
            <Ionicons name="log-out-outline" size={20} color="#fff" />
            <Text style={styles.logoutText}>Logout</Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerGradient: {
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 0,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -0.5,
  },
  
  // Profile Section
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
    gap: 16,
  },
  avatarContainer: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 0,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  profileInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 22,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  userEmail: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '600',
    marginBottom: 8,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  roleText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 120 : 110,
  },
  
  // Glass Cards
  glassCard: {
    marginBottom: 16,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 0,
  },
  cardBlur: {
    borderRadius: 20,
  },
  cardGradient: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.neutral[900],
    marginBottom: 20,
    letterSpacing: -0.3,
  },
  
  // Setting Items
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingRight: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 15,
    color: colors.neutral[900],
    fontWeight: '700',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 12,
    color: colors.neutral[500],
    fontWeight: '500',
  },
  settingValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.neutral[600],
  },
  
  // Status Rows
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusLabel: {
    fontSize: 15,
    color: colors.neutral[700],
    fontWeight: '600',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 0,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  
  // Logout Button
  logoutButton: {
    marginTop: 24,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 0,
  },
  logoutGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.5,
  },
});

export default SettingsScreen;
