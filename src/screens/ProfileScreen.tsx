import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, StatusBar, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { useAuth } from '../hooks/useAuth';
import { useStore } from '../store/useStore';
import { colors, gradients } from '../theme';

const ProfileScreen = () => {
  const { user, logout } = useAuth();
  const { isOnline, pushToken } = useStore();

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary[500]} />
      <LinearGradient
        colors={gradients.primary}
        style={styles.headerGradient}
      >
        <SafeAreaView edges={['top']}>
          <View style={styles.header}>
            <View style={styles.avatarContainer}>
              <LinearGradient
                colors={['rgba(255, 255, 255, 0.3)', 'rgba(255, 255, 255, 0.1)']}
                style={styles.avatar}
              >
                <Ionicons name="person" size={48} color="#fff" />
              </LinearGradient>
            </View>
            <Text style={styles.userName}>{user?.name || 'User'}</Text>
            <Text style={styles.userEmail}>{user?.email || 'N/A'}</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.glassCard}>
          <BlurView intensity={60} style={styles.cardBlur}>
            <LinearGradient
              colors={['rgba(255, 255, 255, 0.95)', 'rgba(255, 255, 255, 0.85)']}
              style={styles.cardGradient}
            >
              <Text style={styles.sectionTitle}>
                <Ionicons name="information-circle" size={20} color={colors.primary[600]} /> Account Details
              </Text>
              <View style={styles.infoRow}>
                <View style={styles.infoLabel}>
                  <Ionicons name="person-outline" size={18} color={colors.primary[600]} />
                  <Text style={styles.label}>Name</Text>
                </View>
                <Text style={styles.value}>{user?.name || 'N/A'}</Text>
              </View>
              <View style={styles.infoRow}>
                <View style={styles.infoLabel}>
                  <Ionicons name="mail-outline" size={18} color={colors.primary[600]} />
                  <Text style={styles.label}>Email</Text>
                </View>
                <Text style={styles.value}>{user?.email || 'N/A'}</Text>
              </View>
              <View style={styles.infoRow}>
                <View style={styles.infoLabel}>
                  <Ionicons name="briefcase-outline" size={18} color={colors.primary[600]} />
                  <Text style={styles.label}>Role</Text>
                </View>
                <Text style={styles.value}>{user?.role || 'N/A'}</Text>
              </View>
            </LinearGradient>
          </BlurView>
        </View>

        <View style={styles.glassCard}>
          <BlurView intensity={60} style={styles.cardBlur}>
            <LinearGradient
              colors={['rgba(255, 255, 255, 0.95)', 'rgba(255, 255, 255, 0.85)']}
              style={styles.cardGradient}
            >
              <Text style={styles.sectionTitle}>
                <Ionicons name="settings-outline" size={20} color={colors.primary[600]} /> System Status
              </Text>
              <View style={styles.infoRow}>
                <View style={styles.infoLabel}>
                  <Ionicons name="wifi-outline" size={18} color={colors.primary[600]} />
                  <Text style={styles.label}>Connection</Text>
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
              <View style={styles.infoRow}>
                <View style={styles.infoLabel}>
                  <Ionicons name="notifications-outline" size={18} color={colors.primary[600]} />
                  <Text style={styles.label}>Notifications</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: pushToken ? colors.success : colors.neutral[400] },
                  ]}
                >
                  <Ionicons name={pushToken ? "checkmark-circle" : "close-circle"} size={14} color="#fff" />
                  <Text style={styles.statusText}>
                    {pushToken ? 'Enabled' : 'Disabled'}
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </BlurView>
        </View>

        <Button
          title="Logout"
          onPress={handleLogout}
          variant="danger"
          style={styles.logoutButton}
        />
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
    paddingBottom: 32,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 0,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  avatarContainer: {
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 0,
  },
  userName: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  userEmail: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 120 : 110,
  },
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
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  infoLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  label: {
    fontSize: 15,
    color: colors.neutral[700],
    fontWeight: '600',
  },
  value: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.neutral[900],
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
  logoutButton: {
    marginTop: 24,
  },
});

export default ProfileScreen;
