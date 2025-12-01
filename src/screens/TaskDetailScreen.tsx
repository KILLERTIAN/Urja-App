import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { useStore } from '../store/useStore';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { TextInput } from '../components/TextInput';
import { LoadingSpinner } from '../components/feedback/LoadingSpinner';
import { compressImage, getCachedImage } from '../libs/imageUtils';
import { saveQueuedReport } from '../libs/db';
import { haptic } from '../libs/haptics';
import { taskReportSchema, validateForm } from '../libs/validation';
import { useSocket } from '../hooks/useSocket';

const TaskDetailScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { taskId } = route.params as { taskId: string };
  const { tasks, updateTask, addQueuedReport, isOnline } = useStore();
  const { updateTaskStatus } = useSocket();

  const task = tasks.find((t) => t.id === taskId);
  const [notes, setNotes] = useState('');
  const [severity, setSeverity] = useState<'normal' | 'warning' | 'critical'>('normal');
  const [photos, setPhotos] = useState<string[]>([]);
  const [checklist, setChecklist] = useState(task?.checklist || []);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (task?.status === 'assigned') {
      updateTask(taskId, { status: 'in_progress' });
    }
  }, []);

  const handleTakePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Camera permission is required');
      return;
    }

    haptic.buttonPress();

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
    });

    if (!result.canceled && result.assets[0]) {
      try {
        const compressed = await getCachedImage(result.assets[0].uri, {
          quality: 0.8,
          maxWidth: 1920,
          maxHeight: 1080,
        });
        setPhotos([...photos, compressed]);
        haptic.success();
      } catch (error) {
        console.error('Image processing failed:', error);
        haptic.error();
        Alert.alert('Error', 'Failed to process image');
      }
    }
  };

  const handleChecklistToggle = (itemId: string) => {
    setChecklist(
      checklist.map((item) =>
        item.id === itemId ? { ...item, checked: !item.checked } : item
      )
    );
    haptic.checkboxToggle();
  };

  const handleSubmit = async () => {
    // Validate form data
    const formData = {
      taskId,
      notes,
      severity,
      checklistData: checklist.map(item => ({
        id: item.id,
        label: item.label,
        checked: item.checked.toString(),
        required: item.required.toString(),
      })),
    };

    const validation = validateForm(taskReportSchema, formData);
    if (!validation.isValid) {
      const errorMessages = Object.values(validation.errors).join('\n');
      Alert.alert('Validation Error', errorMessages);
      haptic.error();
      return;
    }

    const requiredItems = checklist.filter((item) => item.required && !item.checked);
    if (requiredItems.length > 0) {
      Alert.alert('Incomplete', 'Please complete all required checklist items');
      haptic.warning();
      return;
    }

    setSubmitting(true);

    try {
      const report = {
        id: `report_${Date.now()}`,
        taskId,
        notes,
        severity,
        photos,
        videos: [],
        checklistData: checklist,
        createdAt: new Date().toISOString(),
        synced: false,
      };

      // Save to offline queue
      await saveQueuedReport(report);
      addQueuedReport(report);

      // Update task status locally and notify server
      updateTask(taskId, { status: 'completed' });
      updateTaskStatus(taskId, 'completed', 100);

      haptic.taskComplete();

      Alert.alert(
        'Task Completed! 🎉',
        isOnline
          ? 'Your report has been submitted successfully. A new task will be assigned shortly.'
          : 'Your report has been saved and will sync when online. A new task will be assigned shortly.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      console.error('Failed to submit report:', error);
      haptic.taskError();
      Alert.alert('Error', 'Failed to save report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!task) {
    return (
      <SafeAreaView style={styles.container}>
        <Text>Task not found</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
      >
        <Card style={styles.section}>
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <Text style={styles.taskType}>{task.taskType || 'Inspection Task'}</Text>
              <Text style={styles.substationName}>{task.substationName}</Text>
            </View>
            <View style={styles.priorityBadge}>
              <View style={[styles.priorityIndicator, { backgroundColor: getPriorityColor(task.priority) }]} />
              <Text style={[styles.priorityText, { color: getPriorityColor(task.priority) }]}>
                {task.priority?.toUpperCase() || 'MEDIUM'}
              </Text>
            </View>
          </View>
          
          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Security Level</Text>
              <View style={styles.securityBadge}>
                <Text style={styles.securityText}>{task.securityLevel || 'Level 2 - Authorized Personnel'}</Text>
              </View>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Estimated Time</Text>
              <Text style={styles.infoValue}>{task.estimatedTime || '60 minutes'}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Assigned</Text>
              <Text style={styles.infoValue}>{new Date(task.assignedAt).toLocaleString()}</Text>
            </View>
          </View>
          
          <View style={styles.descriptionContainer}>
            <Text style={styles.sectionTitle}>Task Description</Text>
            <Text style={styles.description}>{task.description}</Text>
          </View>
        </Card>

        <Card style={styles.section}>
          <View style={styles.checklistHeader}>
            <Text style={styles.sectionTitle}>Inspection Checklist</Text>
            <View style={styles.progressContainer}>
              <Text style={styles.progressText}>
                {checklist.filter(item => item.checked).length}/{checklist.length} Complete
              </Text>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill, 
                    { width: `${(checklist.filter(item => item.checked).length / checklist.length) * 100}%` }
                  ]} 
                />
              </View>
            </View>
          </View>
          
          <View style={styles.checklistContainer}>
            {checklist.map((item, index) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.checklistItem, index === checklist.length - 1 && styles.lastChecklistItem]}
                onPress={() => handleChecklistToggle(item.id)}
              >
                <View style={styles.checklistLeft}>
                  <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
                    {item.checked && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                  <View style={styles.checklistContent}>
                    <Text style={[styles.checklistLabel, item.checked && styles.checklistLabelCompleted]}>
                      {item.label}
                      {item.required && <Text style={styles.required}> *</Text>}
                    </Text>
                    <Text style={styles.checklistStatus}>
                      {item.required ? 'Required' : 'Optional'} • {item.checked ? 'Completed' : 'Pending'}
                    </Text>
                  </View>
                </View>
                {item.checked && (
                  <View style={styles.completedIndicator}>
                    <Text style={styles.completedTime}>
                      {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Report Severity Level</Text>
          <Text style={styles.sectionSubtitle}>
            Select the appropriate severity level based on your inspection findings
          </Text>
          <View style={styles.severityContainer}>
            {(['normal', 'warning', 'critical'] as const).map((level) => {
              const isSelected = severity === level;
              const color = getSeverityColor(level);
              return (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.severityCard,
                    isSelected && { backgroundColor: color + '10', borderColor: color },
                  ]}
                  onPress={() => setSeverity(level)}
                >
                  <View style={styles.severityHeader}>
                    <View style={[styles.severityIcon, { backgroundColor: color }]}>
                      <Text style={styles.severityIconText}>
                        {level === 'normal' ? '✓' : level === 'warning' ? '⚠' : '⚡'}
                      </Text>
                    </View>
                    <View style={styles.severityContent}>
                      <Text style={[styles.severityTitle, isSelected && { color }]}>
                        {level.toUpperCase()}
                      </Text>
                      <Text style={styles.severityDescription}>
                        {level === 'normal' && 'No issues found, routine maintenance'}
                        {level === 'warning' && 'Minor issues requiring attention'}
                        {level === 'critical' && 'Immediate action required'}
                      </Text>
                    </View>
                    {isSelected && (
                      <View style={[styles.selectedIndicator, { backgroundColor: color }]} />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        <Card style={styles.section}>
          <View style={styles.photosHeader}>
            <Text style={styles.sectionTitle}>Evidence Photos</Text>
            <Text style={styles.photoCount}>{photos.length} photo{photos.length !== 1 ? 's' : ''}</Text>
          </View>
          <Text style={styles.sectionSubtitle}>
            Capture clear images of equipment, readings, and any issues found
          </Text>
          
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.photosContainer}
          >
            {photos.map((uri, index) => (
              <View key={index} style={styles.photoWrapper}>
                <Image source={{ uri }} style={styles.photo} />
                <TouchableOpacity 
                  style={styles.removePhotoButton}
                  onPress={() => setPhotos(photos.filter((_, i) => i !== index))}
                >
                  <Text style={styles.removePhotoText}>×</Text>
                </TouchableOpacity>
                <Text style={styles.photoIndex}>#{index + 1}</Text>
              </View>
            ))}
            <TouchableOpacity style={styles.addPhotoButton} onPress={handleTakePhoto}>
              <View style={styles.addPhotoIcon}>
                <Text style={styles.addPhotoPlus}>+</Text>
              </View>
              <Text style={styles.addPhotoText}>Add Photo</Text>
              <Text style={styles.addPhotoSubtext}>Tap to capture</Text>
            </TouchableOpacity>
          </ScrollView>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Notes</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Add any additional notes..."
            multiline
            numberOfLines={4}
            style={styles.notesInput}
          />
        </Card>

        <Card style={[styles.section, styles.submitSection]}>
          <View style={styles.submitHeader}>
            <Text style={styles.submitTitle}>Complete Task Report</Text>
            <View style={styles.completionStats}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{checklist.filter(item => item.checked).length}</Text>
                <Text style={styles.statLabel}>Items Done</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{photos.length}</Text>
                <Text style={styles.statLabel}>Photos</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: getSeverityColor(severity) }]}>
                  {severity.toUpperCase()}
                </Text>
                <Text style={styles.statLabel}>Severity</Text>
              </View>
            </View>
          </View>
          
          {checklist.filter(item => item.required && !item.checked).length > 0 && (
            <View style={styles.warningContainer}>
              <Text style={styles.warningText}>
                ⚠️ {checklist.filter(item => item.required && !item.checked).length} required item(s) incomplete
              </Text>
            </View>
          )}
          
          <Button
            title={submitting ? "Submitting Report..." : "Submit Task Report"}
            onPress={handleSubmit}
            loading={submitting}
            variant="success"
            size="large"
            style={styles.submitButton}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
};

const getSeverityColor = (severity: string) => {
  switch (severity) {
    case 'critical':
      return '#ef4444';
    case 'warning':
      return '#f59e0b';
    default:
      return '#10b981';
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'critical':
      return '#dc2626';
    case 'high':
      return '#ea580c';
    case 'medium':
      return '#d97706';
    case 'low':
      return '#059669';
    default:
      return '#6b7280';
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  headerLeft: {
    flex: 1,
  },
  taskType: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  substationName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e40af',
    lineHeight: 24,
  },
  priorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  priorityIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  infoGrid: {
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  infoItem: {
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#334155',
  },
  securityBadge: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
    borderLeftWidth: 3,
    borderLeftColor: '#3b82f6',
  },
  securityText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e40af',
  },
  descriptionContainer: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 16,
  },
  description: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
  },
  checklistHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  progressContainer: {
    alignItems: 'flex-end',
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 4,
  },
  progressBar: {
    width: 80,
    height: 4,
    backgroundColor: '#e5e7eb',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10b981',
    borderRadius: 2,
  },
  checklistContainer: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 4,
  },
  checklistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    marginBottom: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  lastChecklistItem: {
    marginBottom: 0,
  },
  checklistLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  checkmark: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  checklistContent: {
    flex: 1,
  },
  checklistLabel: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '500',
    lineHeight: 18,
  },
  checklistLabelCompleted: {
    textDecorationLine: 'line-through',
    color: '#6b7280',
  },
  checklistStatus: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  completedIndicator: {
    alignItems: 'center',
  },
  completedTime: {
    fontSize: 11,
    color: '#10b981',
    fontWeight: '600',
  },
  required: {
    color: '#ef4444',
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 16,
    lineHeight: 18,
  },
  severityContainer: {
    gap: 12,
  },
  severityCard: {
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
    padding: 16,
  },
  severityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  severityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  severityIconText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  severityContent: {
    flex: 1,
  },
  severityTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 2,
  },
  severityDescription: {
    fontSize: 13,
    color: '#6b7280',
    lineHeight: 16,
  },
  selectedIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  photosHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  photoCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  photosContainer: {
    paddingVertical: 8,
  },
  photoWrapper: {
    marginRight: 16,
    position: 'relative',
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  removePhotoButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  removePhotoText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    lineHeight: 16,
  },
  photoIndex: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  addPhotoButton: {
    width: 120,
    height: 120,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fafafa',
  },
  addPhotoIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  addPhotoPlus: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  addPhotoText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '600',
    marginBottom: 2,
  },
  addPhotoSubtext: {
    fontSize: 10,
    color: '#6b7280',
  },
  notesInput: {
    height: 100,
    textAlignVertical: 'top',
  },
  submitSection: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  submitHeader: {
    marginBottom: 16,
  },
  submitTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 12,
  },
  completionStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: '#059669',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
  },
  warningContainer: {
    backgroundColor: '#fef3c7',
    borderColor: '#f59e0b',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  warningText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#92400e',
    textAlign: 'center',
  },
  submitButton: {
    marginTop: 0,
    marginBottom: 0,
  },
});

export default TaskDetailScreen;
