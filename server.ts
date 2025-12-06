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

// Import task and alert routes
import taskRoutes from './routes/tasks';
import alertRoutes from './routes/alerts';

// Mount authentication routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/alerts', alertRoutes);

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

// Submit worker report - now saves to database
app.post('/api/worker/reports', upload.any(), async (req: Request, res: Response) => {
  try {
    // Handle both JSON and FormData
    let taskId, workerId, notes, severity, checklistData;
    
    if (req.body.taskId) {
      // JSON body
      ({ taskId, workerId, notes, severity, checklistData } = req.body);
    } else if (req.body) {
      // FormData - parse from string fields
      taskId = req.body.taskId || 'unknown';
      workerId = req.body.workerId;
      notes = req.body.notes || '';
      severity = req.body.severity || 'normal';
      checklistData = req.body.checklistData ? JSON.parse(req.body.checklistData) : [];
    }
    
    const files = req.files as Express.Multer.File[] || [];
    const photoFiles = files.filter(f => f.mimetype.startsWith('image/')).map(f => f.filename);
    const videoFiles = files.filter(f => f.mimetype.startsWith('video/')).map(f => f.filename);
    
    console.log('📝 Report submitted for task:', taskId);
    console.log('   Severity:', severity);
    console.log('   Notes:', notes?.substring(0, 50) + '...');
    console.log('   Photos:', photoFiles.length);
    console.log('   Videos:', videoFiles.length);
    console.log('   Checklist items:', checklistData?.length || 0);
    
    // Save report to database
    const reportResult = await pool.query(`
      INSERT INTO task_reports (
        task_id,
        worker_id,
        notes,
        severity,
        checklist_data,
        photos,
        videos,
        submitted_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
      RETURNING *
    `, [
      taskId,
      workerId,
      notes,
      severity,
      JSON.stringify(checklistData),
      JSON.stringify(photoFiles),
      JSON.stringify(videoFiles)
    ]);

    // Update task status to completed
    await pool.query(`
      UPDATE tasks
      SET status = 'completed', updated_at = NOW()
      WHERE task_id = $1
    `, [taskId]);

    console.log(`✅ Report saved to database: ${reportResult.rows[0].report_id}`);
    
    res.json({
      success: true,
      message: 'Report submitted successfully',
      reportId: reportResult.rows[0].report_id,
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

// Get worker tasks (for mobile app) - now uses database
app.get('/api/worker/tasks', async (req: Request, res: Response) => {
  try {
    // Get all tasks from database
    const result = await pool.query(`
      SELECT 
        t.task_id as id,
        t.substation_id as "substationId",
        t.substation_name as "substationName",
        t.lat,
        t.lng,
        t.status,
        t.priority,
        t.assigned_at as "assignedAt",
        t.description,
        t.checklist,
        u.name as assigned_worker_name,
        u.email as assigned_worker_email
      FROM tasks t
      LEFT JOIN users u ON t.assigned_worker_id = u.user_id
      ORDER BY 
        CASE t.priority
          WHEN 'urgent' THEN 1
          WHEN 'high' THEN 2
          WHEN 'medium' THEN 3
          WHEN 'low' THEN 4
        END,
        t.created_at DESC
    `);

    res.json({
      success: true,
      tasks: result.rows,
      message: `${result.rows.length} tasks found`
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
