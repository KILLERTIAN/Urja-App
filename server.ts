// Urja Sarthi Backend Server with PostgreSQL and JWT Authentication (TypeScript)
import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import multer from 'multer';
import cors from 'cors';
import { pool, initDatabase } from './database';
import authRoutes from './routes/auth';
import { authMiddleware, optionalAuth, requireRole } from './middleware/auth';

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

// Configure multer for file uploads
const upload = multer({ dest: 'uploads/' });

// Initialize database (non-blocking to allow server to start even if DB fails)
initDatabase()
  .then(() => console.log('✅ PostgreSQL connected and initialized'))
  .catch((err: Error) => {
    console.error('⚠️  PostgreSQL connection failed:', err.message);
    console.log('⚠️  Server will run but database features are disabled');
    console.log('⚠️  Fix database connection and restart server\n');
  });

// Mount authentication routes
app.use('/api/auth', authRoutes);

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    service: 'Urja Sarthi Mobile Backend',
    status: 'running',
    timestamp: new Date().toISOString()
  });
});

// ============= WORKER TASK ENDPOINTS =============

// Submit worker report
app.post('/api/worker/reports', upload.any(), async (req: Request, res: Response) => {
  try {
    // Handle both JSON and FormData
    let taskId, notes, severity, checklistData;
    
    if (req.body.taskId) {
      // JSON body
      ({ taskId, notes, severity, checklistData } = req.body);
    } else if (req.body) {
      // FormData - parse from string fields
      taskId = req.body.taskId || 'unknown';
      notes = req.body.notes || '';
      severity = req.body.severity || 'normal';
      checklistData = req.body.checklistData ? JSON.parse(req.body.checklistData) : [];
    }
    
    const files = req.files as Express.Multer.File[] || [];
    const photos = files.filter(f => f.mimetype.startsWith('image/')).length;
    const videos = files.filter(f => f.mimetype.startsWith('video/')).length;
    
    console.log('📝 Report submitted for task:', taskId);
    console.log('   Severity:', severity);
    console.log('   Notes:', notes?.substring(0, 50) + '...');
    console.log('   Photos:', photos);
    console.log('   Videos:', videos);
    console.log('   Checklist items:', checklistData?.length || 0);
    
    // In a real app, you would save this to the database
    // For now, just acknowledge receipt
    
    res.json({
      success: true,
      message: 'Report submitted successfully',
      reportId: `report-${Date.now()}`,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error('Submit report error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to submit report',
      error: error.message 
    });
  }
});

// Get worker tasks (for mobile app)
app.get('/api/worker/tasks', async (req: Request, res: Response) => {
  try {
    // Mock tasks for demonstration
    const mockTasks = [
      {
        id: 'task-001',
        substationId: 'sub-001',
        substationName: 'Powai 220kV Substation',
        lat: 19.1197,
        lng: 72.9078,
        status: 'assigned',
        priority: 'high',
        assignedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
        description: 'Routine inspection of 220kV transformer and associated equipment',
        checklist: [
          { id: 'c1', label: 'Visual inspection of transformer', checked: false, required: true },
          { id: 'c2', label: 'Check oil levels and temperature', checked: false, required: true },
          { id: 'c3', label: 'Inspect bushings for damage', checked: false, required: true },
          { id: 'c4', label: 'Test cooling system', checked: false, required: false },
          { id: 'c5', label: 'Document readings', checked: false, required: true },
        ],
      },
      {
        id: 'task-002',
        substationId: 'sub-002',
        substationName: 'Andheri 132kV Substation',
        lat: 19.1136,
        lng: 72.8697,
        status: 'in_progress',
        priority: 'urgent',
        assignedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
        description: 'Emergency maintenance - Circuit breaker malfunction reported',
        checklist: [
          { id: 'c1', label: 'Isolate affected circuit', checked: true, required: true },
          { id: 'c2', label: 'Inspect circuit breaker mechanism', checked: true, required: true },
          { id: 'c3', label: 'Test protection relays', checked: false, required: true },
          { id: 'c4', label: 'Replace faulty components', checked: false, required: true },
          { id: 'c5', label: 'Perform functional test', checked: false, required: true },
        ],
      },
      {
        id: 'task-003',
        substationId: 'sub-003',
        substationName: 'Bandra 400kV Substation',
        lat: 19.0596,
        lng: 72.8295,
        status: 'assigned',
        priority: 'medium',
        assignedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(), // 1 hour ago
        description: 'Quarterly preventive maintenance of 400kV equipment',
        checklist: [
          { id: 'c1', label: 'Clean insulators', checked: false, required: true },
          { id: 'c2', label: 'Check grounding connections', checked: false, required: true },
          { id: 'c3', label: 'Inspect surge arresters', checked: false, required: true },
          { id: 'c4', label: 'Test emergency systems', checked: false, required: false },
        ],
      },
      {
        id: 'task-004',
        substationId: 'sub-004',
        substationName: 'Vikhroli 132kV Substation',
        lat: 19.1076,
        lng: 72.9256,
        status: 'completed',
        priority: 'low',
        assignedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
        description: 'Monthly inspection and meter reading',
        checklist: [
          { id: 'c1', label: 'Record meter readings', checked: true, required: true },
          { id: 'c2', label: 'Visual inspection', checked: true, required: true },
          { id: 'c3', label: 'Check for abnormalities', checked: true, required: true },
        ],
      },
    ];

    res.json({
      success: true,
      tasks: mockTasks,
      message: `${mockTasks.length} tasks found`
    });
  } catch (error: any) {
    console.error('Get worker tasks error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch tasks',
      error: error.message 
    });
  }
});

// ============= ASSET ENDPOINTS =============

// Get all assets (optional auth - shows more data if authenticated)
app.get('/api/assets', optionalAuth, async (req: Request, res: Response) => {
  try {
    const query = `
      SELECT 
        a.*,
        u.name as worker_name,
        u.phone_number as worker_phone,
        u.department as worker_department
      FROM assets a
      LEFT JOIN users u ON a.assigned_worker_id = u.user_id
      ORDER BY a.created_at DESC
    `;
    
    const result = await pool.query(query);
    
    res.json({
      success: true,
      count: result.rows.length,
      assets: result.rows,
    });
  } catch (error: any) {
    console.error('Get assets error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch assets',
      error: error.message 
    });
  }
});

// Get single asset by ID
app.get('/api/assets/:assetId', optionalAuth, async (req: Request, res: Response) => {
  try {
    const { assetId } = req.params;
    
    const query = `
      SELECT 
        a.*,
        u.name as worker_name,
        u.phone_number as worker_phone,
        u.department as worker_department
      FROM assets a
      LEFT JOIN users u ON a.assigned_worker_id = u.user_id
      WHERE a.asset_id = $1
    `;
    
    const result = await pool.query(query, [assetId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Asset not found' 
      });
    }
    
    res.json({
      success: true,
      asset: result.rows[0],
    });
  } catch (error: any) {
    console.error('Get asset error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch asset',
      error: error.message 
    });
  }
});

// ============= WORKER ENDPOINTS =============

// Get all workers
app.get('/api/workers', authMiddleware, async (req: Request, res: Response) => {
  try {
    const query = `
      SELECT 
        w.worker_id,
        w.user_id,
        u.email,
        u.name,
        u.phone_number,
        u.department,
        u.employee_id
      FROM workers w
      INNER JOIN users u ON w.user_id = u.user_id
      ORDER BY u.name
    `;
    
    const result = await pool.query(query);
    
    res.json({
      success: true,
      count: result.rows.length,
      workers: result.rows,
    });
  } catch (error: any) {
    console.error('Get workers error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch workers',
      error: error.message 
    });
  }
});

// ============= EQUIPMENT QR CODE ENDPOINTS =============

// Scan QR code and get equipment details
app.get('/api/equipment/scan/:qrCode', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { qrCode } = req.params;
    console.log(`📱 QR Code scanned: ${qrCode} by ${(req as any).user.email}`);

    // Get equipment details
    const equipmentQuery = await pool.query(
      'SELECT * FROM equipment WHERE qr_code = $1',
      [qrCode]
    );

    if (equipmentQuery.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found. QR code may be invalid.'
      });
    }

    const equipment = equipmentQuery.rows[0];

    // Get latest readings (last 10)
    const readingsQuery = await pool.query(
      `SELECT * FROM equipment_readings 
       WHERE equipment_id = $1 
       ORDER BY recorded_at DESC 
       LIMIT 10`,
      [equipment.equipment_id]
    );

    // Get repair history
    const repairsQuery = await pool.query(
      `SELECT * FROM equipment_repairs 
       WHERE equipment_id = $1 
       ORDER BY reported_at DESC`,
      [equipment.equipment_id]
    );

    // Get inspection history
    const inspectionsQuery = await pool.query(
      `SELECT * FROM equipment_inspections 
       WHERE equipment_id = $1 
       ORDER BY inspection_date DESC 
       LIMIT 5`,
      [equipment.equipment_id]
    );

    // Get statistics
    const statsQuery = await pool.query(
      `SELECT 
         COUNT(CASE WHEN status = 'completed' THEN 1 END) as total_repairs,
         COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_repairs,
         SUM(cost) as total_repair_cost,
         SUM(downtime_hours) as total_downtime
       FROM equipment_repairs 
       WHERE equipment_id = $1`,
      [equipment.equipment_id]
    );

    const stats = statsQuery.rows[0];

    res.json({
      success: true,
      equipment: {
        ...equipment,
        specifications: equipment.specifications || {},
      },
      readings: readingsQuery.rows,
      repairs: repairsQuery.rows,
      inspections: inspectionsQuery.rows,
      statistics: {
        totalRepairs: parseInt(stats.total_repairs) || 0,
        pendingRepairs: parseInt(stats.pending_repairs) || 0,
        totalRepairCost: parseFloat(stats.total_repair_cost) || 0,
        totalDowntimeHours: parseFloat(stats.total_downtime) || 0,
        healthScore: equipment.health_score || 100,
        operationalStatus: equipment.operational_status,
        lastInspection: equipment.last_inspection_date,
        nextInspection: equipment.next_inspection_date,
      }
    });

    console.log(`✅ Equipment data retrieved: ${equipment.equipment_name}`);
  } catch (error: any) {
    console.error('QR scan error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve equipment data',
      error: error.message
    });
  }
});

// ============= WEBSOCKET FOR REAL-TIME UPDATES =============

interface ConnectedWorker {
  name: string;
  email: string;
  role: string;
  connectedAt: string;
  tasksAssigned: number;
  tasksCompleted: number;
  lastTaskTime: string | null;
}

const connectedWorkers = new Map<string, ConnectedWorker>();

io.on('connection', (socket) => {
  console.log(`🔌 Worker connected: ${socket.id}`);
  
  socket.emit('connected', { 
    message: 'Connected to Urja Sarthi Server',
    serverId: process.pid,
    timestamp: new Date().toISOString()
  });
  
  socket.on('worker:register', (workerInfo: any) => {
    connectedWorkers.set(socket.id, {
      ...workerInfo,
      connectedAt: new Date().toISOString(),
      tasksAssigned: 0,
      tasksCompleted: 0,
      lastTaskTime: null
    });
    console.log(`👤 Worker registered: ${workerInfo.name} (${workerInfo.email})`);
  });

  socket.on('disconnect', () => {
    const workerInfo = connectedWorkers.get(socket.id);
    if (workerInfo) {
      console.log(`👋 Worker disconnected: ${workerInfo.name}`);
    }
    connectedWorkers.delete(socket.id);
  });
});

const PORT = parseInt(process.env.PORT || '4000');
server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 Urja Sarthi Mobile Backend running on http://0.0.0.0:${PORT}`);
  console.log(`📱 Update your .env file with: API_BASE_URL=http://YOUR_IP:${PORT}/api\n`);
});

export default app;
