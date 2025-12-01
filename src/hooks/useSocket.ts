import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import * as SecureStore from 'expo-secure-store';
import { useStore } from '../store/useStore';
import { WEBSOCKET_URL } from '../config/env';

if (__DEV__) {
  console.log('WebSocket URL:', WEBSOCKET_URL);
}

export const useSocket = () => {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { user, setTasks, updateTask } = useStore();

  useEffect(() => {
    if (!user) return;

    connectSocket();

    return () => {
      disconnectSocket();
    };
  }, [user]);

  const connectSocket = async () => {
    try {
      const token = await SecureStore.getItemAsync('accessToken');
      if (!token) return;

      socketRef.current = io(WEBSOCKET_URL, {
        auth: { token },
        transports: ['websocket'],
      });

      socketRef.current.on('connect', () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        
        // Register worker with server for intelligent task assignment
        if (user) {
          socketRef.current?.emit('worker:register', {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            employee_id: user.employee_id
          });
          console.log(`👤 Registered worker: ${user.name} for intelligent task assignment`);
        }
      });

      socketRef.current.on('disconnect', () => {
        console.log('WebSocket disconnected');
        setIsConnected(false);
      });

      // Listen for intelligent task assignments with 8 task limit
      socketRef.current.on('task:assigned', (task) => {
        console.log(`📋 New task assigned: ${task.taskType} - ${task.substationName}`);
        console.log(`🎯 Priority: ${task.priority} | Security: ${task.securityLevel}`);
        
        const currentTasks = useStore.getState().tasks;
        // Limit to maximum 8 tasks, remove oldest if needed
        const maxTasks = 8;
        let updatedTasks = [...currentTasks, task];
        
        if (updatedTasks.length > maxTasks) {
          // Remove oldest non-critical tasks first
          const sortedTasks = updatedTasks.sort((a, b) => {
            // Keep critical tasks
            if (a.priority === 'critical' && b.priority !== 'critical') return -1;
            if (b.priority === 'critical' && a.priority !== 'critical') return 1;
            // Then by assigned time (oldest first to remove)
            return new Date(a.assignedAt).getTime() - new Date(b.assignedAt).getTime();
          });
          updatedTasks = sortedTasks.slice(-maxTasks); // Keep last 8 tasks
          console.log(`📝 Task limit reached. Maintaining ${maxTasks} tasks maximum.`);
        }
        
        useStore.getState().setTasks(updatedTasks);
      });

      // Listen for task updates from other workers
      socketRef.current.on('task:updated', (update) => {
        console.log('Task updated:', update);
        updateTask(update.taskId, update.changes);
      });

      // Listen for task status broadcasts
      socketRef.current.on('task:statusBroadcast', (broadcast) => {
        console.log(`📊 Task status broadcast: ${broadcast.status} by ${broadcast.workerName}`);
        // Could update UI to show other workers' progress
      });

      // Listen for worker statistics
      socketRef.current.on('worker:stats', (stats) => {
        console.log('📈 Worker statistics received:', stats);
      });

      // Listen for task deletions
      socketRef.current.on('task:deleted', (taskId) => {
        console.log('Task deleted:', taskId);
        const tasks = useStore.getState().tasks.filter((t) => t.id !== taskId);
        setTasks(tasks);
      });

      // Listen for connection confirmation
      socketRef.current.on('connected', (data) => {
        console.log('🚀 Server connection confirmed:', data.message);
      });
    } catch (error) {
      console.error('Failed to connect socket:', error);
    }
  };

  const disconnectSocket = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    }
  };

  const emit = (event: string, data: any) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit(event, data);
    } else {
      console.warn('Socket not connected, cannot emit event:', event);
    }
  };

  const updateTaskStatus = (taskId: string, status: string, progress?: number) => {
    emit('task:statusUpdate', { taskId, status, progress });
    console.log(`📝 Task status update sent: ${taskId} → ${status}`);
    
    // If task completed, trigger immediate new task assignment
    if (status === 'completed') {
      console.log(`✅ Task completed! Requesting new task assignment...`);
      emit('worker:requestNewTask', { completedTaskId: taskId });
    }
  };

  const updateWorkerLocation = (latitude: number, longitude: number) => {
    emit('worker:locationUpdate', {
      latitude,
      longitude,
      timestamp: new Date().toISOString()
    });
  };

  const getWorkerStats = () => {
    emit('worker:getStats', {});
  };

  return {
    isConnected,
    emit,
    updateTaskStatus,
    updateWorkerLocation,
    getWorkerStats,
  };
};

