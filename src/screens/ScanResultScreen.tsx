import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  StatusBar,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { triggerHaptic } from '../libs/haptics';
import { colors, gradients } from '../theme';

const { width, height } = Dimensions.get('window');

interface ComponentData {
  id: string;
  name: string;
  serialNumber: string;
  batchNumber: string;
  manufacturer: string;
  manufacturingDate: string;
  installationDate: string;
  voltage: string;
  status: string;
  healthScore: number;
  lastMaintenance: string;
  nextMaintenance: string;
  malfunctionHistory: Array<{
    date: string;
    issue: string;
    severity: string;
    resolved: boolean;
  }>;
  aiPrediction: {
    riskLevel: string;
    predictedFailure: number;
    confidence: number;
    recommendations: string[];
  };
  safetyAlerts: Array<{
    level: string;
    message: string;
    icon: string;
  }>;
}

const ScanResultScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { componentData } = route.params as { componentData: ComponentData };

  // Animation values
  const slideAnim = useRef(new Animated.Value(height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const iconAnim = useRef(new Animated.Value(0)).current;
  const cardAnims = useRef([...Array(8)].map(() => new Animated.Value(0))).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const healthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    triggerHaptic('success');

    // Entry animation sequence
    Animated.sequence([
      // Slide up from bottom
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      // Fade in background
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Icon fade in with rotation
    Animated.sequence([
      Animated.delay(200),
      Animated.spring(iconAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // Staggered card animations
    const cardAnimations = cardAnims.map((anim, index) =>
      Animated.sequence([
        Animated.delay(400 + index * 100),
        Animated.spring(anim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
      ])
    );

    Animated.parallel(cardAnimations).start();

    // Health score animation
    Animated.sequence([
      Animated.delay(800),
      Animated.timing(healthAnim, {
        toValue: componentData.healthScore / 100,
        duration: 1500,
        useNativeDriver: false,
      }),
    ]).start();

    // Pulse animation for critical alerts
    if (componentData.status === 'Critical Alert') {
      const pulseAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      pulseAnimation.start();
    }
  }, []);

  const handleClose = () => {
    triggerHaptic('light');
    
    // Exit animation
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Operational': return colors.success;
      case 'Maintenance Required': return colors.warning;
      case 'Critical Alert': return colors.error;
      case 'Scheduled Replacement': return colors.primary[500];
      default: return colors.neutral[500];
    }
  };

  const getHealthColor = (score: number) => {
    if (score >= 80) return colors.success;
    if (score >= 60) return colors.warning;
    return colors.error;
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'Low': return colors.success;
      case 'Medium': return colors.warning;
      case 'High': return colors.error;
      default: return colors.neutral[500];
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Low': return colors.success;
      case 'Medium': return colors.warning;
      case 'High': return colors.error;
      default: return colors.neutral[500];
    }
  };

  const iconRotation = iconAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const healthWidth = healthAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="rgba(0, 0, 0, 0.5)" translucent />
      
      {/* Background Overlay */}
      <Animated.View
        style={[
          styles.overlay,
          {
            opacity: fadeAnim,
          },
        ]}
      />

      {/* Main Content Card */}
      <Animated.View
        style={[
          styles.contentContainer,
          {
            transform: [{ translateY: slideAnim }],
          },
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
                    {
                      transform: [
                        { rotate: iconRotation },
                        { scale: iconAnim },
                      ],
                    },
                  ]}
                >
                  <LinearGradient
                    colors={['#00D4FF', '#0099CC'] as [string, string, ...string[]]}
                    style={styles.iconGradient}
                  >
                    <Ionicons name="hardware-chip" size={32} color="#fff" />
                  </LinearGradient>
                </Animated.View>
                
                <View style={styles.headerText}>
                  <Text style={styles.componentName}>{componentData.name}</Text>
                  <Text style={styles.componentId}>{componentData.id}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={handleClose}
              >
                <Ionicons name="close" size={24} color={colors.neutral[600]} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.scrollView}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
            >
              {/* Status Card */}
              <Animated.View
                style={[
                  styles.card,
                  {
                    opacity: cardAnims[0],
                    transform: [
                      {
                        translateY: cardAnims[0].interpolate({
                          inputRange: [0, 1],
                          outputRange: [30, 0],
                        }),
                      },
                      { scale: pulseAnim },
                    ],
                  },
                ]}
              >
                <LinearGradient
                  colors={[getStatusColor(componentData.status) + '20', getStatusColor(componentData.status) + '10'] as [string, string, ...string[]]}
                  style={styles.statusCard}
                >
                  <View style={styles.statusHeader}>
                    <Ionicons 
                      name={componentData.status === 'Operational' ? 'checkmark-circle' : 
                            componentData.status === 'Critical Alert' ? 'alert-circle' : 'warning'} 
                      size={24} 
                      color={getStatusColor(componentData.status)} 
                    />
                    <Text style={[styles.statusText, { color: getStatusColor(componentData.status) }]}>
                      {componentData.status}
                    </Text>
                  </View>
                  <Text style={styles.voltageText}>{componentData.voltage}</Text>
                </LinearGradient>
              </Animated.View>

              {/* Health Score Card */}
              <Animated.View
                style={[
                  styles.card,
                  {
                    opacity: cardAnims[1],
                    transform: [
                      {
                        translateY: cardAnims[1].interpolate({
                          inputRange: [0, 1],
                          outputRange: [30, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.healthCard}>
                  <View style={styles.healthHeader}>
                    <Ionicons name="fitness" size={20} color={getHealthColor(componentData.healthScore)} />
                    <Text style={styles.cardTitle}>Health Score</Text>
                  </View>
                  
                  <View style={styles.healthScoreContainer}>
                    <Text style={[styles.healthScore, { color: getHealthColor(componentData.healthScore) }]}>
                      {componentData.healthScore}%
                    </Text>
                    <View style={styles.healthBar}>
                      <Animated.View
                        style={[
                          styles.healthProgress,
                          {
                            width: healthWidth,
                            backgroundColor: getHealthColor(componentData.healthScore),
                          },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              </Animated.View>

              {/* Component Details Card */}
              <Animated.View
                style={[
                  styles.card,
                  {
                    opacity: cardAnims[2],
                    transform: [
                      {
                        translateY: cardAnims[2].interpolate({
                          inputRange: [0, 1],
                          outputRange: [30, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.detailsCard}>
                  <View style={styles.cardHeader}>
                    <Ionicons name="information-circle" size={20} color={colors.primary[600]} />
                    <Text style={styles.cardTitle}>Component Details</Text>
                  </View>
                  
                  <View style={styles.detailsGrid}>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Serial Number</Text>
                      <Text style={styles.detailValue}>{componentData.serialNumber}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Batch Number</Text>
                      <Text style={styles.detailValue}>{componentData.batchNumber}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Manufacturer</Text>
                      <Text style={styles.detailValue}>{componentData.manufacturer}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Manufacturing Date</Text>
                      <Text style={styles.detailValue}>{componentData.manufacturingDate}</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>Installation Date</Text>
                      <Text style={styles.detailValue}>{componentData.installationDate}</Text>
                    </View>
                  </View>
                </View>
              </Animated.View>

              {/* Maintenance Card */}
              <Animated.View
                style={[
                  styles.card,
                  {
                    opacity: cardAnims[3],
                    transform: [
                      {
                        translateY: cardAnims[3].interpolate({
                          inputRange: [0, 1],
                          outputRange: [30, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.maintenanceCard}>
                  <View style={styles.cardHeader}>
                    <Ionicons name="build" size={20} color={colors.warning} />
                    <Text style={styles.cardTitle}>Maintenance Schedule</Text>
                  </View>
                  
                  <View style={styles.maintenanceInfo}>
                    <View style={styles.maintenanceItem}>
                      <Text style={styles.maintenanceLabel}>Last Maintenance</Text>
                      <Text style={styles.maintenanceValue}>{componentData.lastMaintenance}</Text>
                    </View>
                    <View style={styles.maintenanceItem}>
                      <Text style={styles.maintenanceLabel}>Next Maintenance</Text>
                      <Text style={[styles.maintenanceValue, { color: colors.primary[600] }]}>
                        {componentData.nextMaintenance}
                      </Text>
                    </View>
                  </View>
                </View>
              </Animated.View>

              {/* AI Prediction Card */}
              <Animated.View
                style={[
                  styles.card,
                  {
                    opacity: cardAnims[4],
                    transform: [
                      {
                        translateY: cardAnims[4].interpolate({
                          inputRange: [0, 1],
                          outputRange: [30, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <LinearGradient
                  colors={['rgba(139, 92, 246, 0.1)', 'rgba(139, 92, 246, 0.05)'] as [string, string, ...string[]]}
                  style={styles.aiCard}
                >
                  <View style={styles.cardHeader}>
                    <Ionicons name="brain" size={20} color="#8b5cf6" />
                    <Text style={styles.cardTitle}>AI Fault Prediction</Text>
                  </View>
                  
                  <View style={styles.aiContent}>
                    <View style={styles.riskContainer}>
                      <View style={[styles.riskBadge, { backgroundColor: getRiskColor(componentData.aiPrediction.riskLevel) + '20' }]}>
                        <Text style={[styles.riskText, { color: getRiskColor(componentData.aiPrediction.riskLevel) }]}>
                          {componentData.aiPrediction.riskLevel} Risk
                        </Text>
                      </View>
                      <Text style={styles.predictionText}>
                        Predicted failure in {componentData.aiPrediction.predictedFailure} months
                      </Text>
                      <Text style={styles.confidenceText}>
                        Confidence: {componentData.aiPrediction.confidence}%
                      </Text>
                    </View>
                    
                    <View style={styles.recommendationsContainer}>
                      <Text style={styles.recommendationsTitle}>Recommendations:</Text>
                      {componentData.aiPrediction.recommendations.map((rec, index) => (
                        <View key={index} style={styles.recommendationItem}>
                          <Ionicons name="checkmark-circle-outline" size={16} color="#8b5cf6" />
                          <Text style={styles.recommendationText}>{rec}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </LinearGradient>
              </Animated.View>

              {/* Malfunction History Card */}
              <Animated.View
                style={[
                  styles.card,
                  {
                    opacity: cardAnims[5],
                    transform: [
                      {
                        translateY: cardAnims[5].interpolate({
                          inputRange: [0, 1],
                          outputRange: [30, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.historyCard}>
                  <View style={styles.cardHeader}>
                    <Ionicons name="time" size={20} color={colors.error} />
                    <Text style={styles.cardTitle}>Malfunction History</Text>
                  </View>
                  
                  {componentData.malfunctionHistory.map((item, index) => (
                    <View key={index} style={styles.historyItem}>
                      <View style={styles.historyHeader}>
                        <Text style={styles.historyDate}>{item.date}</Text>
                        <View style={[styles.severityBadge, { backgroundColor: getSeverityColor(item.severity) + '20' }]}>
                          <Text style={[styles.severityText, { color: getSeverityColor(item.severity) }]}>
                            {item.severity}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.historyIssue}>{item.issue}</Text>
                      <View style={styles.historyStatus}>
                        <Ionicons 
                          name={item.resolved ? 'checkmark-circle' : 'alert-circle'} 
                          size={16} 
                          color={item.resolved ? colors.success : colors.warning} 
                        />
                        <Text style={[styles.historyStatusText, { color: item.resolved ? colors.success : colors.warning }]}>
                          {item.resolved ? 'Resolved' : 'Pending'}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </Animated.View>

              {/* Safety Alerts Card */}
              <Animated.View
                style={[
                  styles.card,
                  {
                    opacity: cardAnims[6],
                    transform: [
                      {
                        translateY: cardAnims[6].interpolate({
                          inputRange: [0, 1],
                          outputRange: [30, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <LinearGradient
                  colors={['rgba(239, 68, 68, 0.1)', 'rgba(239, 68, 68, 0.05)'] as [string, string, ...string[]]}
                  style={styles.safetyCard}
                >
                  <View style={styles.cardHeader}>
                    <Ionicons name="shield-checkmark" size={20} color={colors.error} />
                    <Text style={styles.cardTitle}>Safety Alerts</Text>
                  </View>
                  
                  {componentData.safetyAlerts.map((alert, index) => (
                    <View key={index} style={styles.safetyAlert}>
                      <Ionicons 
                        name={alert.icon as any} 
                        size={20} 
                        color={alert.level === 'Warning' ? colors.warning : colors.primary[600]} 
                      />
                      <Text style={styles.safetyText}>{alert.message}</Text>
                    </View>
                  ))}
                </LinearGradient>
              </Animated.View>

              {/* Action Buttons */}
              <Animated.View
                style={[
                  styles.actionsContainer,
                  {
                    opacity: cardAnims[7],
                    transform: [
                      {
                        translateY: cardAnims[7].interpolate({
                          inputRange: [0, 1],
                          outputRange: [30, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <TouchableOpacity style={styles.actionButton}>
                  <LinearGradient
                    colors={gradients.primary as [string, string, ...string[]]}
                    style={styles.actionGradient}
                  >
                    <Ionicons name="document-text" size={20} color="#fff" />
                    <Text style={styles.actionText}>Generate Report</Text>
                  </LinearGradient>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.actionButton}>
                  <LinearGradient
                    colors={gradients.success as [string, string, ...string[]]}
                    style={styles.actionGradient}
                  >
                    <Ionicons name="calendar" size={20} color="#fff" />
                    <Text style={styles.actionText}>Schedule Maintenance</Text>
                  </LinearGradient>
                </TouchableOpacity>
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
    marginTop: height * 0.1,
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
  
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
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
  componentName: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.neutral[900],
    marginBottom: 4,
  },
  componentId: {
    fontSize: 14,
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

  // Scroll View
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },

  // Cards
  card: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.neutral[800],
  },

  // Status Card
  statusCard: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  statusText: {
    fontSize: 18,
    fontWeight: '800',
  },
  voltageText: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.neutral[700],
  },

  // Health Card
  healthCard: {
    padding: 20,
    backgroundColor: colors.neutral[50],
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  healthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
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

  // Details Card
  detailsCard: {
    padding: 20,
    backgroundColor: colors.neutral[50],
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  detailsGrid: {
    gap: 12,
  },
  detailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  detailLabel: {
    fontSize: 14,
    color: colors.neutral[600],
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 14,
    color: colors.neutral[900],
    fontWeight: '700',
  },

  // Maintenance Card
  maintenanceCard: {
    padding: 20,
    backgroundColor: colors.neutral[50],
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  maintenanceInfo: {
    gap: 12,
  },
  maintenanceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  maintenanceLabel: {
    fontSize: 14,
    color: colors.neutral[600],
    fontWeight: '600',
  },
  maintenanceValue: {
    fontSize: 14,
    color: colors.neutral[900],
    fontWeight: '700',
  },

  // AI Card
  aiCard: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  aiContent: {
    gap: 16,
  },
  riskContainer: {
    alignItems: 'center',
    gap: 8,
  },
  riskBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  riskText: {
    fontSize: 14,
    fontWeight: '700',
  },
  predictionText: {
    fontSize: 16,
    color: colors.neutral[700],
    fontWeight: '600',
    textAlign: 'center',
  },
  confidenceText: {
    fontSize: 14,
    color: colors.neutral[600],
  },
  recommendationsContainer: {
    gap: 8,
  },
  recommendationsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.neutral[800],
    marginBottom: 4,
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recommendationText: {
    fontSize: 14,
    color: colors.neutral[700],
    flex: 1,
  },

  // History Card
  historyCard: {
    padding: 20,
    backgroundColor: colors.neutral[50],
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  historyItem: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  historyDate: {
    fontSize: 12,
    color: colors.neutral[600],
    fontWeight: '600',
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  severityText: {
    fontSize: 12,
    fontWeight: '700',
  },
  historyIssue: {
    fontSize: 14,
    color: colors.neutral[800],
    marginBottom: 8,
    lineHeight: 20,
  },
  historyStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  historyStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // Safety Card
  safetyCard: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  safetyAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 12,
  },
  safetyText: {
    flex: 1,
    fontSize: 14,
    color: colors.neutral[700],
    lineHeight: 20,
  },

  // Actions
  actionsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  actionButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    overflow: 'hidden',
  },
  actionGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
});

export default ScanResultScreen;