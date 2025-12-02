import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { triggerHaptic } from '../libs/haptics';
import { colors, gradients } from '../theme';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL } from '../config/env';

const { width, height } = Dimensions.get('window');

interface Equipment {
  equipment_id: string;
  qr_code: string;
  equipment_name: string;
  equipment_type: string;
  model_number: string;
  manufacturer: string;
  serial_number: string;
  installation_date: string;
  location: string;
  operational_status: string;
  health_score: number;
  voltage_rating: string;
  power_rating: string;
  current_rating: string;
  frequency: string;
  transformer_type: string;
  cooling_type: string;
  oil_type: string;
  oil_level: number;
  temperature: number;
  load_percentage: number;
  insulation_resistance: string;
  tap_changer_position: number;
  last_inspection_date: string;
  next_inspection_date: string;
  specifications: any;
}

interface Reading {
  reading_id: string;
  reading_type: string;
  reading_value: number;
  unit: string;
  status: string;
  recorded_at: string;
  recorded_by_name: string;
  notes: string;
}

interface Repair {
  repair_id: string;
  issue_description: string;
  issue_type: string;
  severity: string;
  repair_action: string;
  parts_replaced: any;
  cost: number;
  downtime_hours: number;
  reported_at: string;
  reported_by_name: string;
  repaired_at: string;
  status: string;
}

interface Inspection {
  inspection_id: string;
  inspection_type: string;
  inspection_result: string;
  findings: string;
  recommendations: string;
  inspection_date: string;
  inspector_name: string;
  next_inspection_date: string;
}

interface Statistics {
  totalRepairs: number;
  pendingRepairs: number;
  totalRepairCost: number;
  totalDowntimeHours: number;
  healthScore: number;
  operationalStatus: string;
  lastInspection: string;
  nextInspection: string;
}

const EquipmentDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { qrCode } = route.params as { qrCode: string };

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [repairs, setRepairs] = useState<Repair[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'readings' | 'repairs' | 'inspections'>('overview');

  // Animation values
  const slideAnim = useRef(new Animated.Value(height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const iconAnim = useRef(new Animated.Value(0)).current;
  const tabAnim = useRef(new Animated.Value(0)).current;
  const healthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchEquipmentData();
  }, []);

  useEffect(() => {
    if (equipment) {
      triggerHaptic('success');
      startAnimations();
    }
  }, [equipment]);

  const fetchEquipmentData = async () => {
    try {
      setLoading(true);
      
      // Get token from SecureStore (correct storage location)
      let token = await SecureStore.getItemAsync('accessToken');
      
      if (!token) {
        // Fallback to AsyncStorage if SecureStore fails
        token = await AsyncStorage.getItem('accessToken');
      }
      
      if (!token) {
        throw new Error('No authentication token found. Please login again.');
      }
      
      // Use centralized API configuration
      const baseURL = API_BASE_URL.replace('/api', '');
      const apiUrl = `${baseURL}/api/equipment/scan/${qrCode}`;
      
      console.log('📱 QR Code scanned:', qrCode);
      console.log('🌐 API URL:', apiUrl);
      console.log('🔑 Token:', token ? 'Present' : 'Missing');

      const response = await axios.get(apiUrl, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 10000
      });

      if (response.data.success) {
        setEquipment(response.data.equipment);
        setReadings(response.data.readings || []);
        setRepairs(response.data.repairs || []);
        setInspections(response.data.inspections || []);
        setStatistics(response.data.statistics || null);
      }
    } catch (error: any) {
      console.error('❌ Fetch equipment error:', error?.message || 'Unknown error');
      let errorTitle = 'Connection Error';
      let errorMessage = 'Unable to fetch equipment data. Please check your network connection and try again.';
      
      if (error?.response) {
        console.error('📄 Response data:', error.response.data);
        console.error('📊 Status code:', error.response.status);
        
        if (error.response.status === 401) {
          // Authentication error - clear invalid tokens
          errorTitle = 'Authentication Error';
          errorMessage = 'Your session has expired. Please login again.';
          try {
            await SecureStore.deleteItemAsync('accessToken');
            await AsyncStorage.removeItem('accessToken');
          } catch (e) {
            console.warn('Failed to clear token:', e);
          }
        } else if (error.response.status === 404) {
          errorTitle = 'Equipment Not Found';
          errorMessage = `Equipment with QR code "${qrCode}" was not found in the database.`;
        } else if (error.response.status >= 500) {
          errorTitle = 'Server Error';
          errorMessage = 'Server is temporarily unavailable. Please try again later.';
        }
      } else if (error?.request) {
        console.error('🌐 Network request failed - no response received');
        console.error('📡 Request config:', error.config?.url);
        errorMessage = 'Network connection failed. Please check your internet connection.';
      } else {
        console.error('⚙️ Request setup error:', error?.message || 'Setup error');
        if (error.message?.includes('authentication')) {
          errorTitle = 'Authentication Required';
          errorMessage = 'Please login to access equipment data.';
        }
      }
      
      triggerHaptic('error');
      
      // Show user-friendly error message
      Alert.alert(
        errorTitle,
        errorMessage,
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const startAnimations = () => {
    Animated.sequence([
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.sequence([
      Animated.delay(200),
      Animated.spring(iconAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.sequence([
      Animated.delay(400),
      Animated.timing(tabAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    if (equipment) {
      Animated.sequence([
        Animated.delay(600),
        Animated.timing(healthAnim, {
          toValue: equipment.health_score / 100,
          duration: 1500,
          useNativeDriver: false,
        }),
      ]).start();
    }
  };

  const handleClose = () => {
    triggerHaptic('light');
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: height,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      navigation.goBack();
    });
  };

  const handleTabChange = (tab: typeof activeTab) => {
    triggerHaptic('light');
    setActiveTab(tab);
    Animated.sequence([
      Animated.timing(tabAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(tabAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'operational': return colors.success;
      case 'maintenance': return colors.warning;
      case 'critical': return colors.error;
      case 'offline': return colors.neutral[500];
      default: return colors.neutral[500];
    }
  };

  const getHealthColor = (score: number) => {
    if (score >= 80) return colors.success;
    if (score >= 60) return colors.warning;
    return colors.error;
  };

  const getSeverityColor = (severity: string) => {
    switch (severity?.toLowerCase()) {
      case 'low': return colors.success;
      case 'medium': return colors.warning;
      case 'high': return colors.error;
      case 'critical': return colors.error;
      default: return colors.neutral[500];
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const iconRotation = iconAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const healthWidth = healthAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary[600]} />
        <Text style={styles.loadingText}>Loading Equipment Data...</Text>
      </View>
    );
  }

  if (!equipment) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={64} color={colors.error} />
        <Text style={styles.errorText}>Equipment not found</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="rgba(0, 0, 0, 0.5)" translucent />
      
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]} />

      <Animated.View
        style={[
          styles.contentContainer,
          { transform: [{ translateY: slideAnim }] },
        ]}
      >
        <BlurView intensity={100} style={styles.cardBlur}>
          <LinearGradient
            colors={['rgba(255, 255, 255, 0.98)', 'rgba(248, 250, 252, 0.95)'] as [string, string, ...string[]]}
            style={styles.cardGradient}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <Animated.View
                  style={[
                    styles.iconContainer,
                    { transform: [{ rotate: iconRotation }, { scale: iconAnim }] },
                  ]}
                >
                  <LinearGradient
                    colors={['#FF6B00', '#FF8E53'] as [string, string, ...string[]]}
                    style={styles.iconGradient}
                  >
                    <Ionicons name="flash" size={32} color="#fff" />
                  </LinearGradient>
                </Animated.View>
                
                <View style={styles.headerText}>
                  <Text style={styles.equipmentName}>{equipment.equipment_name}</Text>
                  <Text style={styles.equipmentId}>{equipment.qr_code}</Text>
                </View>
              </View>

              <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
                <Ionicons name="close" size={24} color={colors.neutral[600]} />
              </TouchableOpacity>
            </View>

            {/* Status Banner */}
            <LinearGradient
              colors={[getStatusColor(equipment.operational_status) + '20', getStatusColor(equipment.operational_status) + '10'] as [string, string, ...string[]]}
              style={styles.statusBanner}
            >
              <Ionicons 
                name={equipment.operational_status === 'operational' ? 'checkmark-circle' : 'alert-circle'} 
                size={24} 
                color={getStatusColor(equipment.operational_status)} 
              />
              <Text style={[styles.statusText, { color: getStatusColor(equipment.operational_status) }]}>
                {equipment.operational_status?.toUpperCase()}
              </Text>
              {equipment.health_score && (
                <Text style={[styles.healthBadge, { color: getHealthColor(equipment.health_score) }]}>
                  Health: {equipment.health_score}%
                </Text>
              )}
            </LinearGradient>

            {/* Tab Navigation */}
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'overview' && styles.tabActive]}
                onPress={() => handleTabChange('overview')}
              >
                <Ionicons 
                  name="information-circle" 
                  size={20} 
                  color={activeTab === 'overview' ? colors.primary[600] : colors.neutral[500]} 
                />
                <Text style={[styles.tabText, activeTab === 'overview' && styles.tabTextActive]}>
                  Overview
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tab, activeTab === 'readings' && styles.tabActive]}
                onPress={() => handleTabChange('readings')}
              >
                <Ionicons 
                  name="analytics" 
                  size={20} 
                  color={activeTab === 'readings' ? colors.primary[600] : colors.neutral[500]} 
                />
                <Text style={[styles.tabText, activeTab === 'readings' && styles.tabTextActive]}>
                  Readings
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tab, activeTab === 'repairs' && styles.tabActive]}
                onPress={() => handleTabChange('repairs')}
              >
                <Ionicons 
                  name="build" 
                  size={20} 
                  color={activeTab === 'repairs' ? colors.primary[600] : colors.neutral[500]} 
                />
                <Text style={[styles.tabText, activeTab === 'repairs' && styles.tabTextActive]}>
                  Repairs
                </Text>
                {statistics && statistics.pendingRepairs > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{statistics.pendingRepairs}</Text>
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tab, activeTab === 'inspections' && styles.tabActive]}
                onPress={() => handleTabChange('inspections')}
              >
                <Ionicons 
                  name="clipboard" 
                  size={20} 
                  color={activeTab === 'inspections' ? colors.primary[600] : colors.neutral[500]} 
                />
                <Text style={[styles.tabText, activeTab === 'inspections' && styles.tabTextActive]}>
                  Inspections
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.scrollView}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={fetchEquipmentData} />
              }
            >
              <Animated.View style={{ opacity: tabAnim }}>
                {activeTab === 'overview' && (
                  <View>
                    {/* Voltage & Power Stats */}
                    <View style={styles.statsGrid}>
                      <View style={styles.statCard}>
                        <Ionicons name="flash" size={24} color="#FF6B00" />
                        <Text style={styles.statValue}>{equipment.voltage_rating}</Text>
                        <Text style={styles.statLabel}>Voltage Rating</Text>
                      </View>
                      <View style={styles.statCard}>
                        <Ionicons name="speedometer" size={24} color="#0099FF" />
                        <Text style={styles.statValue}>{equipment.power_rating}</Text>
                        <Text style={styles.statLabel}>Power Rating</Text>
                      </View>
                      <View style={styles.statCard}>
                        <Ionicons name="thermometer" size={24} color="#FF3B30" />
                        <Text style={styles.statValue}>{equipment.temperature}°C</Text>
                        <Text style={styles.statLabel}>Temperature</Text>
                      </View>
                      <View style={styles.statCard}>
                        <Ionicons name="water" size={24} color="#34C759" />
                        <Text style={styles.statValue}>{equipment.oil_level}%</Text>
                        <Text style={styles.statLabel}>Oil Level</Text>
                      </View>
                    </View>

                    {/* Health Score */}
                    <View style={styles.card}>
                      <View style={styles.cardHeader}>
                        <Ionicons name="fitness" size={20} color={getHealthColor(equipment.health_score)} />
                        <Text style={styles.cardTitle}>Equipment Health</Text>
                      </View>
                      <View style={styles.healthScoreContainer}>
                        <Text style={[styles.healthScore, { color: getHealthColor(equipment.health_score) }]}>
                          {equipment.health_score}%
                        </Text>
                        <View style={styles.healthBar}>
                          <Animated.View
                            style={[
                              styles.healthProgress,
                              {
                                width: healthWidth,
                                backgroundColor: getHealthColor(equipment.health_score),
                              },
                            ]}
                          />
                        </View>
                      </View>
                    </View>

                    {/* Technical Specifications */}
                    <View style={styles.card}>
                      <View style={styles.cardHeader}>
                        <Ionicons name="document-text" size={20} color={colors.primary[600]} />
                        <Text style={styles.cardTitle}>Technical Specifications</Text>
                      </View>
                      <View style={styles.specGrid}>
                        <View style={styles.specItem}>
                          <Text style={styles.specLabel}>Manufacturer</Text>
                          <Text style={styles.specValue}>{equipment.manufacturer}</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Text style={styles.specLabel}>Model Number</Text>
                          <Text style={styles.specValue}>{equipment.model_number}</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Text style={styles.specLabel}>Serial Number</Text>
                          <Text style={styles.specValue}>{equipment.serial_number}</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Text style={styles.specLabel}>Transformer Type</Text>
                          <Text style={styles.specValue}>{equipment.transformer_type || 'N/A'}</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Text style={styles.specLabel}>Cooling Type</Text>
                          <Text style={styles.specValue}>{equipment.cooling_type || 'N/A'}</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Text style={styles.specLabel}>Oil Type</Text>
                          <Text style={styles.specValue}>{equipment.oil_type || 'N/A'}</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Text style={styles.specLabel}>Current Rating</Text>
                          <Text style={styles.specValue}>{equipment.current_rating}</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Text style={styles.specLabel}>Frequency</Text>
                          <Text style={styles.specValue}>{equipment.frequency}</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Text style={styles.specLabel}>Load Percentage</Text>
                          <Text style={styles.specValue}>{equipment.load_percentage}%</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Text style={styles.specLabel}>Insulation Resistance</Text>
                          <Text style={styles.specValue}>{equipment.insulation_resistance}</Text>
                        </View>
                      </View>
                    </View>

                    {/* Installation & Location */}
                    <View style={styles.card}>
                      <View style={styles.cardHeader}>
                        <Ionicons name="location" size={20} color={colors.warning} />
                        <Text style={styles.cardTitle}>Installation Details</Text>
                      </View>
                      <View style={styles.specGrid}>
                        <View style={styles.specItem}>
                          <Text style={styles.specLabel}>Location</Text>
                          <Text style={styles.specValue}>{equipment.location}</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Text style={styles.specLabel}>Installation Date</Text>
                          <Text style={styles.specValue}>{formatDate(equipment.installation_date)}</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Text style={styles.specLabel}>Last Inspection</Text>
                          <Text style={styles.specValue}>{formatDate(equipment.last_inspection_date)}</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Text style={styles.specLabel}>Next Inspection</Text>
                          <Text style={[styles.specValue, { color: colors.primary[600] }]}>
                            {formatDate(equipment.next_inspection_date)}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Statistics */}
                    {statistics && (
                      <View style={styles.card}>
                        <View style={styles.cardHeader}>
                          <Ionicons name="stats-chart" size={20} color="#8b5cf6" />
                          <Text style={styles.cardTitle}>Maintenance Statistics</Text>
                        </View>
                        <View style={styles.statsGrid}>
                          <View style={styles.statCard}>
                            <Text style={styles.statValue}>{statistics.totalRepairs}</Text>
                            <Text style={styles.statLabel}>Total Repairs</Text>
                          </View>
                          <View style={styles.statCard}>
                            <Text style={styles.statValue}>{formatCurrency(statistics.totalRepairCost)}</Text>
                            <Text style={styles.statLabel}>Total Cost</Text>
                          </View>
                          <View style={styles.statCard}>
                            <Text style={styles.statValue}>{statistics.totalDowntimeHours.toFixed(1)}h</Text>
                            <Text style={styles.statLabel}>Downtime</Text>
                          </View>
                          <View style={styles.statCard}>
                            <Text style={[styles.statValue, { color: colors.error }]}>
                              {statistics.pendingRepairs}
                            </Text>
                            <Text style={styles.statLabel}>Pending</Text>
                          </View>
                        </View>
                      </View>
                    )}
                  </View>
                )}

                {activeTab === 'readings' && (
                  <View>
                    {readings.length === 0 ? (
                      <View style={styles.emptyState}>
                        <Ionicons name="analytics-outline" size={64} color={colors.neutral[400]} />
                        <Text style={styles.emptyText}>No readings recorded yet</Text>
                      </View>
                    ) : (
                      readings.map((reading) => (
                        <View key={reading.reading_id} style={styles.card}>
                          <View style={styles.readingHeader}>
                            <View style={styles.readingInfo}>
                              <Text style={styles.readingType}>{reading.reading_type}</Text>
                              <Text style={styles.readingDate}>{formatDate(reading.recorded_at)}</Text>
                            </View>
                            <View style={[styles.statusBadge, { backgroundColor: getSeverityColor(reading.status) + '20' }]}>
                              <Text style={[styles.statusBadgeText, { color: getSeverityColor(reading.status) }]}>
                                {reading.status}
                              </Text>
                            </View>
                          </View>
                          <Text style={styles.readingValue}>
                            {reading.reading_value} {reading.unit}
                          </Text>
                          {reading.notes && (
                            <Text style={styles.readingNotes}>{reading.notes}</Text>
                          )}
                          <Text style={styles.recordedBy}>Recorded by: {reading.recorded_by_name}</Text>
                        </View>
                      ))
                    )}
                  </View>
                )}

                {activeTab === 'repairs' && (
                  <View>
                    {repairs.length === 0 ? (
                      <View style={styles.emptyState}>
                        <Ionicons name="build-outline" size={64} color={colors.neutral[400]} />
                        <Text style={styles.emptyText}>No repair records</Text>
                      </View>
                    ) : (
                      repairs.map((repair) => (
                        <View key={repair.repair_id} style={styles.card}>
                          <View style={styles.repairHeader}>
                            <View style={[styles.severityBadge, { backgroundColor: getSeverityColor(repair.severity) + '20' }]}>
                              <Text style={[styles.severityText, { color: getSeverityColor(repair.severity) }]}>
                                {repair.severity} {repair.issue_type}
                              </Text>
                            </View>
                            <View style={[styles.statusBadge, { backgroundColor: repair.status === 'completed' ? colors.success + '20' : colors.warning + '20' }]}>
                              <Text style={[styles.statusBadgeText, { color: repair.status === 'completed' ? colors.success : colors.warning }]}>
                                {repair.status}
                              </Text>
                            </View>
                          </View>
                          <Text style={styles.repairIssue}>{repair.issue_description}</Text>
                          {repair.repair_action && (
                            <Text style={styles.repairAction}>Action: {repair.repair_action}</Text>
                          )}
                          <View style={styles.repairStats}>
                            {repair.cost > 0 && (
                              <View style={styles.repairStat}>
                                <Ionicons name="cash" size={16} color={colors.neutral[600]} />
                                <Text style={styles.repairStatText}>{formatCurrency(repair.cost)}</Text>
                              </View>
                            )}
                            {repair.downtime_hours > 0 && (
                              <View style={styles.repairStat}>
                                <Ionicons name="time" size={16} color={colors.neutral[600]} />
                                <Text style={styles.repairStatText}>{repair.downtime_hours}h downtime</Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.repairDate}>
                            Reported: {formatDate(repair.reported_at)} by {repair.reported_by_name}
                          </Text>
                          {repair.repaired_at && (
                            <Text style={styles.repairDate}>
                              Completed: {formatDate(repair.repaired_at)}
                            </Text>
                          )}
                        </View>
                      ))
                    )}
                  </View>
                )}

                {activeTab === 'inspections' && (
                  <View>
                    {inspections.length === 0 ? (
                      <View style={styles.emptyState}>
                        <Ionicons name="clipboard-outline" size={64} color={colors.neutral[400]} />
                        <Text style={styles.emptyText}>No inspection records</Text>
                      </View>
                    ) : (
                      inspections.map((inspection) => (
                        <View key={inspection.inspection_id} style={styles.card}>
                          <View style={styles.inspectionHeader}>
                            <Text style={styles.inspectionType}>{inspection.inspection_type}</Text>
                            <View style={[styles.statusBadge, { backgroundColor: inspection.inspection_result === 'satisfactory' ? colors.success + '20' : colors.warning + '20' }]}>
                              <Text style={[styles.statusBadgeText, { color: inspection.inspection_result === 'satisfactory' ? colors.success : colors.warning }]}>
                                {inspection.inspection_result}
                              </Text>
                            </View>
                          </View>
                          {inspection.findings && (
                            <View style={styles.inspectionSection}>
                              <Text style={styles.inspectionLabel}>Findings:</Text>
                              <Text style={styles.inspectionText}>{inspection.findings}</Text>
                            </View>
                          )}
                          {inspection.recommendations && (
                            <View style={styles.inspectionSection}>
                              <Text style={styles.inspectionLabel}>Recommendations:</Text>
                              <Text style={styles.inspectionText}>{inspection.recommendations}</Text>
                            </View>
                          )}
                          <Text style={styles.inspectionDate}>
                            Inspected: {formatDate(inspection.inspection_date)} by {inspection.inspector_name}
                          </Text>
                          <Text style={styles.inspectionNext}>
                            Next inspection: {formatDate(inspection.next_inspection_date)}
                          </Text>
                        </View>
                      ))
                    )}
                  </View>
                )}
              </Animated.View>
            </ScrollView>
          </LinearGradient>
        </BlurView>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.neutral[50],
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.neutral[600],
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.neutral[50],
    padding: 20,
  },
  errorText: {
    marginTop: 16,
    fontSize: 18,
    color: colors.error,
    fontWeight: '700',
  },
  backButton: {
    marginTop: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: colors.primary[600],
    borderRadius: 12,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  contentContainer: {
    flex: 1,
    marginTop: height * 0.05,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  cardBlur: {
    flex: 1,
  },
  cardGradient: {
    flex: 1,
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
    overflow: 'hidden',
  },
  iconGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  equipmentName: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.neutral[900],
    marginBottom: 4,
  },
  equipmentId: {
    fontSize: 13,
    color: colors.neutral[600],
    fontWeight: '600',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 12,
    marginHorizontal: 20,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '800',
  },
  healthBadge: {
    fontSize: 14,
    fontWeight: '700',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: colors.primary[50],
  },
  tabText: {
    fontSize: 11,
    color: colors.neutral[500],
    fontWeight: '600',
  },
  tabTextActive: {
    color: colors.primary[600],
    fontWeight: '700',
  },
  badge: {
    backgroundColor: colors.error,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    position: 'absolute',
    top: -4,
    right: -8,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    minWidth: width / 2 - 26,
    backgroundColor: colors.neutral[50],
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  statValue: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.neutral[900],
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: colors.neutral[600],
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.neutral[50],
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.neutral[800],
  },
  healthScoreContainer: {
    alignItems: 'center',
  },
  healthScore: {
    fontSize: 32,
    fontWeight: '900',
    marginBottom: 12,
  },
  healthBar: {
    width: '100%',
    height: 8,
    backgroundColor: colors.neutral[200],
    borderRadius: 4,
    overflow: 'hidden',
  },
  healthProgress: {
    height: '100%',
    borderRadius: 4,
  },
  specGrid: {
    gap: 12,
  },
  specItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  specLabel: {
    fontSize: 14,
    color: colors.neutral[600],
    fontWeight: '600',
  },
  specValue: {
    fontSize: 14,
    color: colors.neutral[900],
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.neutral[500],
    fontWeight: '600',
  },
  readingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  readingInfo: {
    flex: 1,
  },
  readingType: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.neutral[900],
    marginBottom: 4,
  },
  readingDate: {
    fontSize: 12,
    color: colors.neutral[600],
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  readingValue: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.primary[600],
    marginBottom: 8,
  },
  readingNotes: {
    fontSize: 14,
    color: colors.neutral[700],
    lineHeight: 20,
    marginBottom: 8,
  },
  recordedBy: {
    fontSize: 12,
    color: colors.neutral[500],
    fontStyle: 'italic',
  },
  repairHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  severityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  severityText: {
    fontSize: 12,
    fontWeight: '700',
  },
  repairIssue: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.neutral[900],
    marginBottom: 8,
    lineHeight: 22,
  },
  repairAction: {
    fontSize: 14,
    color: colors.neutral[700],
    marginBottom: 8,
    lineHeight: 20,
  },
  repairStats: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 8,
  },
  repairStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  repairStatText: {
    fontSize: 13,
    color: colors.neutral[700],
    fontWeight: '600',
  },
  repairDate: {
    fontSize: 12,
    color: colors.neutral[600],
    marginTop: 4,
  },
  inspectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  inspectionType: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.neutral[900],
  },
  inspectionSection: {
    marginBottom: 12,
  },
  inspectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.neutral[700],
    marginBottom: 4,
  },
  inspectionText: {
    fontSize: 14,
    color: colors.neutral[800],
    lineHeight: 20,
  },
  inspectionDate: {
    fontSize: 12,
    color: colors.neutral[600],
    marginTop: 8,
  },
  inspectionNext: {
    fontSize: 12,
    color: colors.primary[600],
    fontWeight: '600',
    marginTop: 4,
  },
});

export default EquipmentDetailScreen;
