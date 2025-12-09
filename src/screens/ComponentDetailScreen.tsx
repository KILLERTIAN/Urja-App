import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
  RefreshControl,
  Platform,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';

const { width } = Dimensions.get('window');

interface ComponentData {
  equipment_id: string;
  equipment_type?: string;
  component_type?: string;
  name?: string;
  specifications?: any;
  measurement?: string;
  timestamp: string;
  fields?: any;
  current_data?: any;
  status?: string;
  health?: number;
}

export default function ComponentDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { equipmentId } = route.params as { equipmentId: string; equipmentType: string };

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [componentData, setComponentData] = useState<ComponentData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchComponentDetails = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const { API_CONFIG } = await import('../config/api');
      const url = `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.COMPONENT_DETAILS(equipmentId)}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch component details (${response.status})`);
      }

      const data = await response.json();
      setComponentData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
      console.error('Error fetching component details:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchComponentDetails();
  }, [equipmentId]);

  const onRefresh = () => {
    fetchComponentDetails(true);
  };

  const getHealthColor = (health: number) => {
    if (health >= 80) return '#22c55e';
    if (health >= 50) return '#f59e0b';
    return '#ef4444';
  };

  const getStatusIcon = (status?: string | number) => {
    const statusStr = String(status).toLowerCase();
    switch (statusStr) {
      case 'operational':
      case 'closed':
      case 'energized':
      case 'healthy':
      case '1':
        return { icon: 'checkmark-circle', color: '#22c55e' };
      case 'warning':
        return { icon: 'warning', color: '#f59e0b' };
      case 'critical':
      case 'failed':
      case '0':
        return { icon: 'close-circle', color: '#ef4444' };
      default:
        return { icon: 'help-circle', color: '#94a3b8' };
    }
  };

  const renderMetricCard = (label: string, value: any, unit: string, icon: string, bgColor: string, iconColor: string) => {
    if (value === undefined || value === null) return null;

    const displayValue = typeof value === 'number' ? value.toFixed(1) : String(value);

    return (
      <View style={[styles.metricCard, { backgroundColor: bgColor }]} key={label}>
        <View style={styles.metricIconContainer}>
          <Ionicons name={icon as any} size={24} color={iconColor} />
        </View>
        <Text style={styles.metricLabel}>{label.toUpperCase()}</Text>
        <View style={styles.metricValueRow}>
          <Text style={styles.metricValue}>{displayValue}</Text>
          <Text style={styles.metricUnit}>{unit}</Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading component details...</Text>
      </View>
    );
  }

  if (error || !componentData) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#8e8e93" />
        <Text style={styles.errorTitle}>Unable to Load Data</Text>
        <Text style={styles.errorMessage}>
          {error || 'No component data available'}
        </Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => fetchComponentDetails()}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const fields = componentData.fields || componentData.current_data || {};
  const status = fields.status !== undefined ? fields.status : 1;
  const health = componentData.health || 85;
  const statusInfo = getStatusIcon(status);
  const healthColor = getHealthColor(health);

  const componentName = componentData.name || componentData.equipment_id;
  const componentType = fields.type || componentData.measurement || componentData.equipment_type || 'Component';

  return (
    <LinearGradient
      colors={['#fb923c', '#f97316', '#ea580c', '#c2410c']}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      {/* Header */}
      <SafeAreaView style={styles.safeAreaTop} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {componentName}
            </Text>
            <Text style={styles.headerSubtitle}>{componentType.replace(/_/g, ' ').toUpperCase()}</Text>
          </View>
          <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
            <Ionicons name="refresh" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#007AFF"
          />
        }
      >
        {/* Status Bar */}
        <View style={styles.statusBar}>
          <View style={styles.statusItem}>
            <View style={[styles.statusIndicator, { backgroundColor: statusInfo.color }]} />
            <View>
              <Text style={styles.statusLabel}>Status</Text>
              <Text style={[styles.statusValue, { color: statusInfo.color }]}>
                {status === 1 || status === '1' ? 'Operational' : 'Offline'}
              </Text>
            </View>
          </View>

          <View style={styles.statusDivider} />

          <View style={styles.statusItem}>
            <View style={styles.healthCircle}>
              <Text style={[styles.healthText, { color: healthColor }]}>
                {health}%
              </Text>
            </View>
            <View>
              <Text style={styles.statusLabel}>Health</Text>
              <Text style={[styles.statusValue, { color: healthColor }]}>
                {health >= 80 ? 'Excellent' : health >= 50 ? 'Fair' : 'Poor'}
              </Text>
            </View>
          </View>
        </View>

        {/* ID Card */}
        <View style={styles.idCard}>
          <Ionicons name="barcode-outline" size={20} color="#8e8e93" />
          <Text style={styles.idText}>{componentData.equipment_id}</Text>
          <TouchableOpacity style={styles.copyButton}>
            <Ionicons name="copy-outline" size={16} color="#007AFF" />
          </TouchableOpacity>
        </View>

        {/* Live Metrics */}
        {Object.keys(fields).length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Live Metrics</Text>
              <View style={styles.liveIndicator}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LIVE</Text>
              </View>
            </View>

            <View style={styles.metricsGrid}>
              {/* Temperature */}
              {(fields.oil_temp || fields.temperature || fields.oil_temp_top) &&
                renderMetricCard(
                  'Temperature',
                  fields.oil_temp || fields.temperature || fields.oil_temp_top,
                  '°C',
                  'thermometer',
                  '#ff3b30'
                )}

              {/* Voltage */}
              {(fields.hv_voltage_kv || fields.voltage_kv || fields.primary_voltage_kv) &&
                renderMetricCard(
                  'Voltage',
                  fields.hv_voltage_kv || fields.voltage_kv || fields.primary_voltage_kv,
                  'kV',
                  'flash',
                  '#ff9500'
                )}

              {/* Current */}
              {(fields.hv_current_a || fields.primary_current_a || fields.secondary_current_a) &&
                renderMetricCard(
                  'Current',
                  fields.hv_current_a || fields.primary_current_a || fields.secondary_current_a,
                  'A',
                  'pulse',
                  '#007AFF'
                )}

              {/* Power */}
              {(fields.load_mva || fields.active_power_mw) &&
                renderMetricCard(
                  'Power',
                  fields.load_mva || fields.active_power_mw,
                  fields.load_mva ? 'MVA' : 'MW',
                  'battery-charging',
                  '#34c759'
                )}

              {/* Pressure */}
              {fields.sf6_pressure_bar &&
                renderMetricCard(
                  'Pressure',
                  fields.sf6_pressure_bar,
                  'bar',
                  'speedometer',
                  '#af52de'
                )}

              {/* Frequency */}
              {fields.frequency_hz &&
                renderMetricCard(
                  'Frequency',
                  fields.frequency_hz,
                  'Hz',
                  'radio',
                  '#5856d6'
                )}

              {/* Wear */}
              {fields.contact_wear_percent &&
                renderMetricCard(
                  'Contact Wear',
                  fields.contact_wear_percent,
                  '%',
                  'warning',
                  '#ff9500'
                )}

              {/* Operating Hours */}
              {fields.operating_hours &&
                renderMetricCard(
                  'Operating Hours',
                  (fields.operating_hours / 1000).toFixed(1),
                  'k hrs',
                  'time',
                  '#5ac8fa'
                )}
            </View>
          </>
        )}

        {/* Specifications */}
        {componentData.specifications && Object.keys(componentData.specifications).length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Specifications</Text>
            </View>

            <View style={styles.specsCard}>
              {componentData.specifications.rated_voltage && (
                <View style={styles.specRow}>
                  <Text style={styles.specLabel}>Rated Voltage</Text>
                  <Text style={styles.specValue}>{componentData.specifications.rated_voltage}</Text>
                </View>
              )}
              {componentData.specifications.rated_current && (
                <View style={styles.specRow}>
                  <Text style={styles.specLabel}>Rated Current</Text>
                  <Text style={styles.specValue}>{componentData.specifications.rated_current}</Text>
                </View>
              )}
              {componentData.specifications.manufacturer && (
                <View style={styles.specRow}>
                  <Text style={styles.specLabel}>Manufacturer</Text>
                  <Text style={styles.specValue}>{componentData.specifications.manufacturer}</Text>
                </View>
              )}
              {componentData.specifications.installation_date && (
                <View style={styles.specRow}>
                  <Text style={styles.specLabel}>Installation Date</Text>
                  <Text style={styles.specValue}>{componentData.specifications.installation_date}</Text>
                </View>
              )}
            </View>
          </>
        )}

        {/* Last Updated */}
        <View style={styles.footer}>
          <Ionicons name="time-outline" size={14} color="#8e8e93" />
          <Text style={styles.timestamp}>
            Updated {new Date(componentData.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f2f2f7',
  },
  safeAreaTop: {
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  backButton: {
    padding: 4,
  },
  headerTitleContainer: {
    flex: 1,
    marginHorizontal: 12,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#000',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#8e8e93',
    marginTop: 2,
  },
  refreshButton: {
    padding: 4,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f2f2f7',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 15,
    color: '#8e8e93',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f2f2f7',
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1d1d1f',
    marginTop: 16,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 15,
    color: '#8e8e93',
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  statusBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'space-around',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statusLabel: {
    fontSize: 13,
    color: '#8e8e93',
    marginBottom: 2,
  },
  statusValue: {
    fontSize: 17,
    fontWeight: '600',
  },
  statusDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#f2f2f7',
  },
  healthCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f2f2f7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  healthText: {
    fontSize: 13,
    fontWeight: '700',
  },
  idCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 8,
    padding: 16,
    borderRadius: 12,
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  idText: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Courier New',
    color: '#1d1d1f',
  },
  copyButton: {
    padding: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1d1d1f',
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#34c75915',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34c759',
  },
  liveText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#34c759',
    letterSpacing: 0.5,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
  },
  metricCard: {
    width: (width - 44) / 2,
    padding: 16,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#fff',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  metricIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  metricLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#8e8e93',
    marginBottom: 4,
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1d1d1f',
  },
  metricUnit: {
    fontSize: 15,
    color: '#8e8e93',
    fontWeight: '500',
  },
  specsCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#f2f2f7',
  },
  specLabel: {
    fontSize: 15,
    color: '#8e8e93',
  },
  specValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1d1d1f',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    padding: 16,
    gap: 6,
  },
  timestamp: {
    fontSize: 13,
    color: '#8e8e93',
  },
});