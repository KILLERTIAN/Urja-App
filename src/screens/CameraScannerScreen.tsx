import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableOpacity,
  StatusBar,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { triggerHaptic } from '../libs/haptics';
import { colors, gradients } from '../theme';

const { width, height } = Dimensions.get('window');

const CameraScannerScreen = () => {
  const navigation = useNavigation();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(height)).current;
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const gridAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const successAnim = useRef(new Animated.Value(0)).current;
  const particleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Entry animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // Scanning line animation
    const scanAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 100,
          useNativeDriver: true,
        }),
      ])
    );

    // Grid animation
    const gridAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(gridAnim, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(gridAnim, {
          toValue: 0,
          duration: 100,
          useNativeDriver: true,
        }),
      ])
    );

    // Pulse animation for scan area
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );

    scanAnimation.start();
    gridAnimation.start();
    pulseAnimation.start();

    return () => {
      scanAnimation.stop();
      gridAnimation.stop();
      pulseAnimation.stop();
    };
  }, []);

  const handleBarCodeScanned = ({ type, data }: { type: string; data: string }) => {
    if (scanned) return;
    
    setScanned(true);
    setIsScanning(true);
    triggerHaptic('success');

    // Success animation sequence
    Animated.sequence([
      // Success pulse
      Animated.timing(successAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      // Particle burst
      Animated.timing(particleAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    // Simulate processing time
    setTimeout(() => {
      // Generate mock EHV component data
      const mockComponentData = generateMockComponentData(data);
      
      // Navigate to scan result with animation
      (navigation as any).navigate('ScanResult', { 
        componentData: mockComponentData 
      });
      
      // Reset state for next scan
      setTimeout(() => {
        setScanned(false);
        setIsScanning(false);
        successAnim.setValue(0);
        particleAnim.setValue(0);
      }, 1000);
    }, 1500);
  };

  const generateMockComponentData = (qrData: string) => {
    const componentTypes = ['Transformer', 'Circuit Breaker', 'Disconnect Switch', 'Surge Arrester', 'Current Transformer'];
    const manufacturers = ['ABB', 'Siemens', 'GE', 'Schneider Electric', 'Mitsubishi'];
    const statuses = ['Operational', 'Maintenance Required', 'Critical Alert', 'Scheduled Replacement'];
    
    return {
      id: qrData || `EHV-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
      name: componentTypes[Math.floor(Math.random() * componentTypes.length)],
      serialNumber: `SN${Math.random().toString(36).substr(2, 8).toUpperCase()}`,
      batchNumber: `BT${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
      manufacturer: manufacturers[Math.floor(Math.random() * manufacturers.length)],
      manufacturingDate: new Date(2020 + Math.floor(Math.random() * 4), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1).toISOString().split('T')[0],
      installationDate: new Date(2021 + Math.floor(Math.random() * 3), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1).toISOString().split('T')[0],
      voltage: `${132 + Math.floor(Math.random() * 268)}kV`,
      status: statuses[Math.floor(Math.random() * statuses.length)],
      healthScore: Math.floor(Math.random() * 40) + 60, // 60-100%
      lastMaintenance: new Date(Date.now() - Math.floor(Math.random() * 365) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      nextMaintenance: new Date(Date.now() + Math.floor(Math.random() * 180) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      malfunctionHistory: [
        {
          date: '2024-01-15',
          issue: 'Temperature anomaly detected',
          severity: 'Medium',
          resolved: true,
        },
        {
          date: '2023-11-22',
          issue: 'Insulation resistance below threshold',
          severity: 'High',
          resolved: true,
        },
        {
          date: '2023-08-10',
          issue: 'Vibration levels exceeded normal range',
          severity: 'Low',
          resolved: true,
        },
      ],
      aiPrediction: {
        riskLevel: ['Low', 'Medium', 'High'][Math.floor(Math.random() * 3)],
        predictedFailure: Math.floor(Math.random() * 24) + 1, // months
        confidence: Math.floor(Math.random() * 20) + 80, // 80-100%
        recommendations: [
          'Schedule thermal imaging inspection',
          'Check oil quality and levels',
          'Verify protective relay settings',
          'Monitor load patterns',
        ],
      },
      safetyAlerts: [
        {
          level: 'Warning',
          message: 'High voltage equipment - Authorized personnel only',
          icon: 'warning',
        },
        {
          level: 'Info',
          message: 'PPE required: Hard hat, safety glasses, arc flash suit',
          icon: 'shield-checkmark',
        },
      ],
    };
  };

  const handleClose = () => {
    triggerHaptic('light');
    
    // Exit animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: height,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start(() => {
      navigation.goBack();
    });
  };

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <LinearGradient
          colors={gradients.primary as [string, string, ...string[]]}
          style={styles.permissionGradient}
        >
          <SafeAreaView style={styles.permissionContent}>
            <Ionicons name="camera-outline" size={80} color="#fff" />
            <Text style={styles.permissionTitle}>Camera Access Required</Text>
            <Text style={styles.permissionText}>
              We need camera access to scan QR codes on EHV components
            </Text>
            <TouchableOpacity
              style={styles.permissionButton}
              onPress={requestPermission}
            >
              <Text style={styles.permissionButtonText}>Grant Permission</Text>
            </TouchableOpacity>
          </SafeAreaView>
        </LinearGradient>
      </View>
    );
  }

  const scanLineTranslateY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-200, 200],
  });

  const gridOpacity = gridAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.3, 0.8, 0.3],
  });

  const successScale = successAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1.2],
  });

  const successOpacity = successAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 1, 0],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      <Animated.View
        style={[
          styles.cameraContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <CameraView
          style={styles.camera}
          facing="back"
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ['qr', 'pdf417'],
          }}
        >
          {/* Camera Overlay */}
          <View style={styles.overlay}>
            {/* Top Header */}
            <LinearGradient
              colors={['rgba(0, 0, 0, 0.8)', 'transparent'] as [string, string, ...string[]]}
              style={styles.topGradient}
            >
              <SafeAreaView edges={['top']}>
                <View style={styles.header}>
                  <TouchableOpacity
                    style={styles.closeButton}
                    onPress={handleClose}
                  >
                    <BlurView intensity={20} style={styles.closeButtonBlur}>
                      <Ionicons name="close" size={24} color="#fff" />
                    </BlurView>
                  </TouchableOpacity>
                  
                  <View style={styles.headerContent}>
                    <Text style={styles.headerTitle}>EHV Component Scanner</Text>
                    <Text style={styles.headerSubtitle}>
                      {isScanning ? 'Processing...' : 'Align QR code within the frame'}
                    </Text>
                  </View>
                </View>
              </SafeAreaView>
            </LinearGradient>

            {/* Scanning Frame */}
            <View style={styles.scanFrame}>
              <Animated.View
                style={[
                  styles.scanArea,
                  {
                    transform: [{ scale: pulseAnim }],
                  },
                ]}
              >
                {/* Corner Brackets */}
                <View style={[styles.corner, styles.topLeft]} />
                <View style={[styles.corner, styles.topRight]} />
                <View style={[styles.corner, styles.bottomLeft]} />
                <View style={[styles.corner, styles.bottomRight]} />

                {/* Animated Grid */}
                <Animated.View
                  style={[
                    styles.grid,
                    {
                      opacity: gridOpacity,
                    },
                  ]}
                >
                  {[...Array(8)].map((_, i) => (
                    <View key={`h-${i}`} style={[styles.gridLine, styles.horizontalLine, { top: i * 25 }]} />
                  ))}
                  {[...Array(8)].map((_, i) => (
                    <View key={`v-${i}`} style={[styles.gridLine, styles.verticalLine, { left: i * 25 }]} />
                  ))}
                </Animated.View>

                {/* Scanning Line */}
                {!scanned && (
                  <Animated.View
                    style={[
                      styles.scanLine,
                      {
                        transform: [{ translateY: scanLineTranslateY }],
                      },
                    ]}
                  />
                )}

                {/* Success Animation */}
                {scanned && (
                  <Animated.View
                    style={[
                      styles.successIndicator,
                      {
                        transform: [{ scale: successScale }],
                        opacity: successOpacity,
                      },
                    ]}
                  >
                    <Ionicons name="checkmark-circle" size={60} color="#00FF88" />
                  </Animated.View>
                )}

                {/* Particle Burst Effect */}
                {scanned && (
                  <View style={styles.particleContainer}>
                    {[...Array(12)].map((_, index) => {
                      const angle = (index * 30) * Math.PI / 180;
                      const translateX = Math.cos(angle) * 50;
                      const translateY = Math.sin(angle) * 50;

                      return (
                        <Animated.View
                          key={index}
                          style={[
                            styles.particle,
                            {
                              transform: [
                                {
                                  translateX: particleAnim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0, translateX],
                                  }),
                                },
                                {
                                  translateY: particleAnim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0, translateY],
                                  }),
                                },
                                {
                                  scale: particleAnim.interpolate({
                                    inputRange: [0, 0.5, 1],
                                    outputRange: [0, 1, 0],
                                  }),
                                },
                              ],
                              opacity: particleAnim.interpolate({
                                inputRange: [0, 0.3, 1],
                                outputRange: [0, 1, 0],
                              }),
                            },
                          ]}
                        />
                      );
                    })}
                  </View>
                )}
              </Animated.View>
            </View>

            {/* Bottom Instructions */}
            <LinearGradient
              colors={['transparent', 'rgba(0, 0, 0, 0.8)'] as [string, string, ...string[]]}
              style={styles.bottomGradient}
            >
              <SafeAreaView edges={['bottom']}>
                <View style={styles.instructions}>
                  <BlurView intensity={40} style={styles.instructionBlur}>
                    <View style={styles.instructionContent}>
                      <Ionicons name="qr-code-outline" size={24} color="rgba(255, 123, 0, 1)" />
                      <Text style={styles.instructionText}>
                        {isScanning 
                          ? 'Analyzing component data...' 
                          : 'Position QR code within the scanning area'
                        }
                      </Text>
                    </View>
                  </BlurView>
                </View>
              </SafeAreaView>
            </LinearGradient>
          </View>
        </CameraView>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  
  // Permission Screen
  permissionContainer: {
    flex: 1,
  },
  permissionGradient: {
    flex: 1,
  },
  permissionContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  permissionTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    marginTop: 24,
    marginBottom: 12,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  permissionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },

  // Header
  topGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
    zIndex: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    marginRight: 16,
  },
  closeButtonBlur: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },

  // Scanning Frame
  scanFrame: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanArea: {
    width: 200,
    height: 200,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#00D4FF',
    borderWidth: 3,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  grid: {
    position: 'absolute',
    width: 200,
    height: 200,
  },
  gridLine: {
    position: 'absolute',
    backgroundColor: '#00D4FF',
  },
  horizontalLine: {
    width: 200,
    height: 1,
    opacity: 0.3,
  },
  verticalLine: {
    height: 200,
    width: 1,
    opacity: 0.3,
  },
  scanLine: {
    position: 'absolute',
    width: 200,
    height: 2,
    backgroundColor: '#00FF88',
    shadowColor: '#00FF88',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 10,
  },
  successIndicator: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: 200,
    height: 200,
  },
  particleContainer: {
    position: 'absolute',
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#00FF88',
    shadowColor: '#00FF88',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 4,
  },

  // Bottom Instructions
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 120,
    zIndex: 10,
  },
  instructions: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  instructionBlur: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  instructionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  instructionText: {
    flex: 1,
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
});

export default CameraScannerScreen;