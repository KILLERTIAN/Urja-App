// INDRA Backend Server with PostgreSQL and JWT Authentication
require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const multer = require('multer');
const cors = require('cors');
const pool = require('./database');
const authRoutes = require('./routes/auth');
const { authMiddleware, optionalAuth, requireRole } = require('./middleware/auth');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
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
const { initDatabase } = require('./database');
initDatabase()
  .then(() => console.log('✅ PostgreSQL connected and initialized'))
  .catch(err => {
    console.error('⚠️  PostgreSQL connection failed:', err.message);
    console.log('⚠️  Server will run but database features are disabled');
    console.log('⚠️  Fix database connection and restart server\n');
  });

// Mount authentication routes
app.use('/api/auth', authRoutes);

// ============= ASSET ENDPOINTS =============

// Get all assets (optional auth - shows more data if authenticated)
app.get('/api/assets', optionalAuth, async (req, res) => {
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
  } catch (error) {
    console.error('Get assets error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch assets',
      error: error.message 
    });
  }
});

// Get single asset by ID
app.get('/api/assets/:assetId', optionalAuth, async (req, res) => {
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
  } catch (error) {
    console.error('Get asset error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch asset',
      error: error.message 
    });
  }
});

// Create new asset (requires auth and admin/manager role)
app.post('/api/assets/create', authMiddleware, requireRole('admin', 'manager'), async (req, res) => {
  try {
    const { 
      asset_id, 
      name, 
      type, 
      location, 
      latitude, 
      longitude, 
      status, 
      criticality,
      manufacturer,
      model,
      installation_date,
      last_maintenance_date,
      next_maintenance_date,
      health_score,
      qr_code_url
    } = req.body;

    // Validation
    if (!asset_id || !name || !type || !location) {
      return res.status(400).json({ 
        success: false,
        message: 'Required fields: asset_id, name, type, location' 
      });
    }

    const query = `
      INSERT INTO assets (
        asset_id, name, type, location, latitude, longitude, status, criticality,
        manufacturer, model, installation_date, last_maintenance_date, 
        next_maintenance_date, health_score, qr_code_url, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW(), NOW())
      RETURNING *
    `;
    
    const values = [
      asset_id, name, type, location, latitude, longitude, 
      status || 'operational', criticality || 'medium',
      manufacturer, model, installation_date, last_maintenance_date,
      next_maintenance_date, health_score || 100, qr_code_url
    ];
    
    const result = await pool.query(query, values);
    
    res.status(201).json({
      success: true,
      message: 'Asset created successfully',
      asset: result.rows[0],
    });
  } catch (error) {
    console.error('Create asset error:', error);
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({ 
        success: false,
        message: 'Asset with this ID already exists' 
      });
    }
    res.status(500).json({ 
      success: false,
      message: 'Failed to create asset',
      error: error.message 
    });
  }
});

// ============= MAINTENANCE ENDPOINTS =============

// Get maintenance logs for an asset
app.get('/api/assets/:assetId/maintenance', optionalAuth, async (req, res) => {
  try {
    const { assetId } = req.params;
    
    const query = `
      SELECT 
        m.*,
        u.name as technician_name,
        u.email as technician_email
      FROM maintenance_logs m
      LEFT JOIN users u ON m.performed_by = u.user_id
      WHERE m.asset_id = $1
      ORDER BY m.maintenance_date DESC
    `;
    
    const result = await pool.query(query, [assetId]);
    
    res.json({
      success: true,
      count: result.rows.length,
      maintenanceLogs: result.rows,
    });
  } catch (error) {
    console.error('Get maintenance logs error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch maintenance logs',
      error: error.message 
    });
  }
});

// Add maintenance log (requires auth)
app.post('/api/maintenance/add', authMiddleware, async (req, res) => {
  try {
    const {
      asset_id,
      maintenance_type,
      description,
      maintenance_date,
      cost,
      parts_replaced,
      next_maintenance_date,
      notes
    } = req.body;

    if (!asset_id || !maintenance_type || !maintenance_date) {
      return res.status(400).json({ 
        success: false,
        message: 'Required fields: asset_id, maintenance_type, maintenance_date' 
      });
    }

    const query = `
      INSERT INTO maintenance_logs (
        asset_id, maintenance_type, description, maintenance_date, cost,
        parts_replaced, next_maintenance_date, notes, performed_by, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
      RETURNING *
    `;
    
    const values = [
      asset_id, maintenance_type, description, maintenance_date, cost,
      parts_replaced ? JSON.stringify(parts_replaced) : null,
      next_maintenance_date, notes, req.user.userId
    ];
    
    const result = await pool.query(query, values);
    
    // Update asset's last_maintenance_date
    await pool.query(
      'UPDATE assets SET last_maintenance_date = $1, updated_at = NOW() WHERE asset_id = $2',
      [maintenance_date, asset_id]
    );
    
    res.status(201).json({
      success: true,
      message: 'Maintenance log added successfully',
      maintenanceLog: result.rows[0],
    });
  } catch (error) {
    console.error('Add maintenance log error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to add maintenance log',
      error: error.message 
    });
  }
});

// ============= PERFORMANCE ENDPOINTS =============

// Get performance data for an asset
app.get('/api/assets/:assetId/performance', optionalAuth, async (req, res) => {
  try {
    const { assetId } = req.params;
    const { limit = 50 } = req.query;
    
    const query = `
      SELECT *
      FROM performance_data
      WHERE asset_id = $1
      ORDER BY timestamp DESC
      LIMIT $2
    `;
    
    const result = await pool.query(query, [assetId, limit]);
    
    res.json({
      success: true,
      count: result.rows.length,
      performanceData: result.rows,
    });
  } catch (error) {
    console.error('Get performance data error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch performance data',
      error: error.message 
    });
  }
});

// Add performance data (requires auth)
app.post('/api/performance/add', authMiddleware, async (req, res) => {
  try {
    const {
      asset_id,
      temperature,
      vibration,
      load_value,
      voltage,
      current,
      power_factor,
      runtime_hours,
      alarm_status,
      timestamp
    } = req.body;

    if (!asset_id) {
      return res.status(400).json({ 
        success: false,
        message: 'asset_id is required' 
      });
    }

    const query = `
      INSERT INTO performance_data (
        asset_id, temperature, vibration, load_value, voltage, current,
        power_factor, runtime_hours, alarm_status, timestamp
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;
    
    const values = [
      asset_id, temperature, vibration, load_value, voltage, current,
      power_factor, runtime_hours, alarm_status, timestamp || new Date()
    ];
    
    const result = await pool.query(query, values);
    
    res.status(201).json({
      success: true,
      message: 'Performance data added successfully',
      performanceData: result.rows[0],
    });
  } catch (error) {
    console.error('Add performance data error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to add performance data',
      error: error.message 
    });
  }
});

// ============= FAULT HISTORY ENDPOINTS =============

// Get fault history for an asset
app.get('/api/assets/:assetId/faults', optionalAuth, async (req, res) => {
  try {
    const { assetId } = req.params;
    
    const query = `
      SELECT 
        f.*,
        u.name as reported_by_name,
        u.email as reported_by_email
      FROM fault_history f
      LEFT JOIN users u ON f.reported_by = u.user_id
      WHERE f.asset_id = $1
      ORDER BY f.occurrence_date DESC
    `;
    
    const result = await pool.query(query, [assetId]);
    
    res.json({
      success: true,
      count: result.rows.length,
      faultHistory: result.rows,
    });
  } catch (error) {
    console.error('Get fault history error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch fault history',
      error: error.message 
    });
  }
});

// Add fault record (requires auth)
app.post('/api/faults/add', authMiddleware, async (req, res) => {
  try {
    const {
      asset_id,
      fault_type,
      severity,
      description,
      occurrence_date,
      resolution_date,
      resolution_notes,
      downtime_hours
    } = req.body;

    if (!asset_id || !fault_type || !severity || !occurrence_date) {
      return res.status(400).json({ 
        success: false,
        message: 'Required fields: asset_id, fault_type, severity, occurrence_date' 
      });
    }

    const query = `
      INSERT INTO fault_history (
        asset_id, fault_type, severity, description, occurrence_date,
        resolution_date, resolution_notes, downtime_hours, reported_by, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
      RETURNING *
    `;
    
    const values = [
      asset_id, fault_type, severity, description, occurrence_date,
      resolution_date, resolution_notes, downtime_hours, req.user.userId
    ];
    
    const result = await pool.query(query, values);
    
    res.status(201).json({
      success: true,
      message: 'Fault record added successfully',
      fault: result.rows[0],
    });
  } catch (error) {
    console.error('Add fault record error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to add fault record',
      error: error.message 
    });
  }
});

// ============= WORKER ENDPOINTS =============

// Get all workers
app.get('/api/workers', authMiddleware, async (req, res) => {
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
  } catch (error) {
    console.error('Get workers error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch workers',
      error: error.message 
    });
  }
});

// Assign worker to asset (requires admin/manager role)
app.post('/api/assign-worker', authMiddleware, requireRole('admin', 'manager'), async (req, res) => {
  try {
    const { asset_id, worker_id } = req.body;

    if (!asset_id || !worker_id) {
      return res.status(400).json({ 
        success: false,
        message: 'asset_id and worker_id are required' 
      });
    }

    // Verify worker exists
    const workerCheck = await pool.query(
      'SELECT worker_id FROM workers WHERE worker_id = $1',
      [worker_id]
    );

    if (workerCheck.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Worker not found' 
      });
    }

    // Update asset
    const result = await pool.query(
      `UPDATE assets 
       SET assigned_worker_id = $1, updated_at = NOW()
       WHERE asset_id = $2
       RETURNING *`,
      [worker_id, asset_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Asset not found' 
      });
    }

    res.json({
      success: true,
      message: 'Worker assigned successfully',
      asset: result.rows[0],
    });
  } catch (error) {
    console.error('Assign worker error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to assign worker',
      error: error.message 
    });
  }
});

// ============= AI PREDICTION ENDPOINT =============

// Get AI prediction for asset (requires auth)
app.get('/api/assets/:assetId/ai-prediction', authMiddleware, async (req, res) => {
  try {
    const { assetId } = req.params;

    // Fetch asset info
    const assetResult = await pool.query(
      'SELECT * FROM assets WHERE asset_id = $1',
      [assetId]
    );

    if (assetResult.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Asset not found' 
      });
    }

    const asset = assetResult.rows[0];

    // Fetch recent performance data (last 30 readings)
    const perfResult = await pool.query(
      `SELECT * FROM performance_data 
       WHERE asset_id = $1 
       ORDER BY timestamp DESC 
       LIMIT 30`,
      [assetId]
    );

    // Fetch fault history
    const faultResult = await pool.query(
      `SELECT * FROM fault_history 
       WHERE asset_id = $1 
       ORDER BY occurrence_date DESC`,
      [assetId]
    );

    // Fetch maintenance history
    const maintResult = await pool.query(
      `SELECT * FROM maintenance_logs 
       WHERE asset_id = $1 
       ORDER BY maintenance_date DESC 
       LIMIT 10`,
      [assetId]
    );

    const performanceData = perfResult.rows;
    const faultHistory = faultResult.rows;
    const maintenanceLogs = maintResult.rows;

    // ============= AI PREDICTION ALGORITHM =============
    
    let riskScore = 0;
    let confidence = 70;
    const issues = [];
    const recommendations = [];

    // 1. AGE-BASED RISK
    if (asset.installation_date) {
      const ageYears = (new Date() - new Date(asset.installation_date)) / (365 * 24 * 60 * 60 * 1000);
      if (ageYears > 15) {
        riskScore += 15;
        issues.push(`Asset is ${ageYears.toFixed(1)} years old (aging equipment)`);
        recommendations.push('Schedule comprehensive inspection due to equipment age');
      } else if (ageYears > 10) {
        riskScore += 8;
        issues.push(`Asset is ${ageYears.toFixed(1)} years old`);
      }
    }

    // 2. PERFORMANCE DATA ANALYSIS
    if (performanceData.length > 0) {
      confidence += 10;

      // Temperature analysis
      const temps = performanceData.filter(d => d.temperature != null).map(d => parseFloat(d.temperature));
      if (temps.length > 0) {
        const avgTemp = temps.reduce((a, b) => a + b, 0) / temps.length;
        const maxTemp = Math.max(...temps);
        
        // Check trend (last 5 vs previous 5)
        if (temps.length >= 10) {
          const recentAvg = temps.slice(0, 5).reduce((a, b) => a + b, 0) / 5;
          const prevAvg = temps.slice(5, 10).reduce((a, b) => a + b, 0) / 5;
          const tempTrend = ((recentAvg - prevAvg) / prevAvg) * 100;

          if (tempTrend > 10) {
            riskScore += 20;
            issues.push(`Temperature rising rapidly (+${tempTrend.toFixed(1)}% trend)`);
            recommendations.push('Immediate thermal inspection required');
          } else if (tempTrend > 5) {
            riskScore += 10;
            issues.push(`Temperature increasing (+${tempTrend.toFixed(1)}% trend)`);
            recommendations.push('Monitor temperature closely');
          }
        }

        if (maxTemp > 90) {
          riskScore += 25;
          issues.push(`Critical temperature detected: ${maxTemp.toFixed(1)}°C`);
          recommendations.push('URGENT: Check cooling system immediately');
        } else if (avgTemp > 75) {
          riskScore += 15;
          issues.push(`High average temperature: ${avgTemp.toFixed(1)}°C`);
          recommendations.push('Inspect cooling system and thermal management');
        }
      }

      // Vibration analysis
      const vibs = performanceData.filter(d => d.vibration != null).map(d => parseFloat(d.vibration));
      if (vibs.length > 0) {
        const avgVib = vibs.reduce((a, b) => a + b, 0) / vibs.length;
        const maxVib = Math.max(...vibs);

        if (vibs.length >= 10) {
          const recentAvg = vibs.slice(0, 5).reduce((a, b) => a + b, 0) / 5;
          const prevAvg = vibs.slice(5, 10).reduce((a, b) => a + b, 0) / 5;
          const vibTrend = ((recentAvg - prevAvg) / prevAvg) * 100;

          if (vibTrend > 15) {
            riskScore += 20;
            issues.push(`Vibration increasing rapidly (+${vibTrend.toFixed(1)}% trend)`);
            recommendations.push('Check for mechanical issues, bearing wear, or misalignment');
          }
        }

        if (maxVib > 10) {
          riskScore += 20;
          issues.push(`Excessive vibration: ${maxVib.toFixed(2)} mm/s`);
          recommendations.push('Inspect bearings and mechanical components immediately');
        } else if (avgVib > 7) {
          riskScore += 12;
          issues.push(`High vibration levels: ${avgVib.toFixed(2)} mm/s average`);
          recommendations.push('Schedule vibration analysis and balancing');
        }
      }

      // Load analysis
      const loads = performanceData.filter(d => d.load_value != null).map(d => parseFloat(d.load_value));
      if (loads.length > 0) {
        const avgLoad = loads.reduce((a, b) => a + b, 0) / loads.length;
        const maxLoad = Math.max(...loads);

        if (maxLoad > 95) {
          riskScore += 15;
          issues.push(`Operating near maximum capacity: ${maxLoad.toFixed(1)}%`);
          recommendations.push('Consider load distribution or capacity upgrade');
        } else if (avgLoad > 85) {
          riskScore += 10;
          issues.push(`High average load: ${avgLoad.toFixed(1)}%`);
          recommendations.push('Monitor load levels and plan for peak demand');
        }
      }

      // Alarm status check
      const alarmsCount = performanceData.filter(d => d.alarm_status === true || d.alarm_status === 'true').length;
      if (alarmsCount > 0) {
        const alarmRate = (alarmsCount / performanceData.length) * 100;
        if (alarmRate > 30) {
          riskScore += 25;
          issues.push(`High alarm frequency: ${alarmRate.toFixed(0)}% of readings`);
          recommendations.push('CRITICAL: Investigate recurring alarm conditions');
        } else if (alarmRate > 10) {
          riskScore += 12;
          issues.push(`Moderate alarm frequency: ${alarmRate.toFixed(0)}% of readings`);
          recommendations.push('Review alarm logs and address root causes');
        }
      }
    } else {
      confidence -= 20;
      issues.push('No performance data available for analysis');
      recommendations.push('Install monitoring sensors for predictive maintenance');
    }

    // 3. FAULT HISTORY ANALYSIS
    if (faultHistory.length > 0) {
      confidence += 15;

      // Recent faults (last 6 months)
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
      const recentFaults = faultHistory.filter(f => new Date(f.occurrence_date) > sixMonthsAgo);

      if (recentFaults.length > 5) {
        riskScore += 25;
        issues.push(`${recentFaults.length} faults in the last 6 months (high failure rate)`);
        recommendations.push('Root cause analysis required - consider component replacement');
      } else if (recentFaults.length > 2) {
        riskScore += 15;
        issues.push(`${recentFaults.length} faults in the last 6 months`);
        recommendations.push('Investigate recurring failure patterns');
      }

      // Critical severity faults
      const criticalFaults = faultHistory.filter(f => f.severity === 'critical');
      if (criticalFaults.length > 0) {
        riskScore += 10;
        issues.push(`${criticalFaults.length} critical faults recorded in history`);
        recommendations.push('Review critical fault resolutions and implement preventive measures');
      }

      // Calculate average downtime
      const downtime = faultHistory.filter(f => f.downtime_hours != null).map(f => parseFloat(f.downtime_hours));
      if (downtime.length > 0) {
        const totalDowntime = downtime.reduce((a, b) => a + b, 0);
        if (totalDowntime > 100) {
          riskScore += 15;
          issues.push(`High cumulative downtime: ${totalDowntime.toFixed(1)} hours`);
          recommendations.push('Implement redundancy measures and improve response time');
        }
      }
    }

    // 4. MAINTENANCE ANALYSIS
    if (maintenanceLogs.length > 0) {
      confidence += 10;

      // Check maintenance frequency
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
      const recentMaintenance = maintenanceLogs.filter(m => new Date(m.maintenance_date) > oneYearAgo);

      if (recentMaintenance.length === 0) {
        riskScore += 20;
        issues.push('No maintenance performed in the last year');
        recommendations.push('URGENT: Schedule overdue maintenance immediately');
      } else if (recentMaintenance.length < 2) {
        riskScore += 10;
        issues.push('Infrequent maintenance schedule');
        recommendations.push('Increase maintenance frequency per manufacturer recommendations');
      }
    } else {
      riskScore += 15;
      issues.push('No maintenance history recorded');
      recommendations.push('Establish regular maintenance schedule');
    }

    // 5. HEALTH SCORE INTEGRATION
    if (asset.health_score != null) {
      const healthScore = parseFloat(asset.health_score);
      if (healthScore < 60) {
        riskScore += 20;
        issues.push(`Low health score: ${healthScore}%`);
        recommendations.push('Comprehensive asset health assessment needed');
      } else if (healthScore < 75) {
        riskScore += 10;
        issues.push(`Moderate health score: ${healthScore}%`);
      }
    }

    // 6. CRITICALITY FACTOR
    if (asset.criticality === 'critical') {
      confidence += 5;
      recommendations.push('High-priority asset: Consider predictive maintenance program');
    }

    // Cap risk score at 100
    riskScore = Math.min(riskScore, 100);

    // Determine risk level
    let riskLevel = 'low';
    if (riskScore >= 70) riskLevel = 'critical';
    else if (riskScore >= 50) riskLevel = 'high';
    else if (riskScore >= 30) riskLevel = 'medium';

    // Estimate days to failure
    let estimatedDaysToFailure = null;
    if (riskScore > 70) {
      estimatedDaysToFailure = Math.floor(30 - (riskScore - 70) * 0.8);
    } else if (riskScore > 50) {
      estimatedDaysToFailure = Math.floor(90 - (riskScore - 50) * 2);
    } else if (riskScore > 30) {
      estimatedDaysToFailure = Math.floor(180 - (riskScore - 30) * 3);
    } else {
      estimatedDaysToFailure = Math.floor(365 - riskScore * 5);
    }

    // Default recommendations if none generated
    if (recommendations.length === 0) {
      recommendations.push('Continue regular monitoring and maintenance schedule');
      recommendations.push('No immediate action required');
    }

    res.json({
      success: true,
      prediction: {
        assetId,
        assetName: asset.name,
        riskScore,
        riskLevel,
        confidence,
        estimatedDaysToFailure,
        issues,
        recommendations,
        dataQuality: {
          performanceDataPoints: performanceData.length,
          faultRecords: faultHistory.length,
          maintenanceRecords: maintenanceLogs.length,
        },
        calculatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('AI prediction error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to generate prediction',
      error: error.message 
    });
  }
});

// ============= TASK MANAGEMENT ENDPOINTS (Legacy Support) =============

// Mock data for legacy task endpoints
const tasks = [
  {
    id: 'task1',
    substationId: 'sub1',
    substationName: 'Substation Alpha - 400kV',
    lat: 20.5937,
    lng: 78.9629,
    status: 'assigned',
    priority: 'high',
    assignedAt: new Date().toISOString(),
    description: 'Routine inspection of transformer and circuit breakers. Check oil levels and SF6 pressure.',
    checklist: [
      { id: 'c1', label: 'Check transformer oil level', checked: false, required: true },
      { id: 'c2', label: 'Inspect breaker condition', checked: false, required: true },
      { id: 'c3', label: 'Measure SF6 pressure', checked: false, required: true },
      { id: 'c4', label: 'Check cooling system', checked: false, required: false },
      { id: 'c5', label: 'Inspect busbar connections', checked: false, required: false },
    ],
  },
];

// Task endpoints (legacy support)
app.get('/api/worker/tasks', (req, res) => {
  console.log('Fetching tasks...');
  res.json(tasks);
});

app.get('/api/worker/tasks/:taskId', (req, res) => {
  const task = tasks.find((t) => t.id === req.params.taskId);
  if (task) {
    res.json(task);
  } else {
    res.status(404).json({ message: 'Task not found' });
  }
});

app.patch('/api/worker/tasks/:taskId/status', (req, res) => {
  const task = tasks.find((t) => t.id === req.params.taskId);
  if (task) {
    task.status = req.body.status;
    console.log(`Task ${req.params.taskId} status updated to ${req.body.status}`);
    
    // Broadcast update to all connected clients
    io.emit('task:updated', {
      taskId: req.params.taskId,
      changes: { status: req.body.status },
    });
    
    res.json({ success: true });
  } else {
    res.status(404).json({ message: 'Task not found' });
  }
});

// Report submission
app.post('/api/worker/reports', upload.fields([
  { name: 'photos', maxCount: 10 },
  { name: 'videos', maxCount: 5 },
]), (req, res) => {
  console.log('Report received:');
  console.log('- Task ID:', req.body.taskId);
  console.log('- Severity:', req.body.severity);
  console.log('- Notes:', req.body.notes);
  console.log('- Photos:', req.files?.photos?.length || 0);
  console.log('- Videos:', req.files?.videos?.length || 0);
  console.log('- Checklist:', req.body.checklistData);
  
  res.json({
    success: true,
    reportId: 'report_' + Date.now(),
  });
});

// Push notification registration
app.post('/api/worker/register-device', (req, res) => {
  console.log('Push token registered:', req.body.pushToken);
  res.json({ success: true });
});

// Logging endpoint
app.post('/api/logs', (req, res) => {
  console.log('[CLIENT LOG]', req.body.level.toUpperCase(), ':', req.body.message);
  if (req.body.data) {
    console.log('Data:', req.body.data);
  }
  res.json({ success: true });
});

// ============= QR CODE EQUIPMENT TRACKING ENDPOINTS =============

// Scan QR code and get equipment details
app.get('/api/equipment/scan/:qrCode', authMiddleware, async (req, res) => {
  try {
    const { qrCode } = req.params;
    console.log(`📱 QR Code scanned: ${qrCode} by ${req.user.email}`);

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
  } catch (error) {
    console.error('QR scan error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve equipment data',
      error: error.message
    });
  }
});

// Get all equipment list
app.get('/api/equipment/list', authMiddleware, async (req, res) => {
  try {
    const { type, status } = req.query;
    
    let query = 'SELECT * FROM equipment WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (type) {
      query += ` AND equipment_type = $${paramIndex}`;
      params.push(type);
      paramIndex++;
    }

    if (status) {
      query += ` AND operational_status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    query += ' ORDER BY equipment_name ASC';

    const result = await pool.query(query, params);

    res.json({
      success: true,
      count: result.rows.length,
      equipment: result.rows
    });
  } catch (error) {
    console.error('Get equipment list error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch equipment list',
      error: error.message
    });
  }
});

// Add new reading for equipment
app.post('/api/equipment/:equipmentId/reading', authMiddleware, async (req, res) => {
  try {
    const { equipmentId } = req.params;
    const { readingType, readingValue, unit, notes } = req.body;

    if (!readingType || readingValue === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Reading type and value are required'
      });
    }

    // Determine status based on reading value and type
    let status = 'normal';
    if (readingType === 'Temperature' && readingValue > 50) status = 'warning';
    if (readingType === 'Temperature' && readingValue > 60) status = 'critical';
    if (readingType === 'Oil Level' && readingValue < 70) status = 'warning';
    if (readingType === 'Load' && readingValue > 90) status = 'warning';

    const result = await pool.query(
      `INSERT INTO equipment_readings 
       (equipment_id, reading_type, reading_value, unit, status, recorded_by, notes, alert_triggered)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [equipmentId, readingType, readingValue, unit, status, req.user.userId, notes, status === 'critical']
    );

    // Update equipment temperature and other fields if applicable
    if (readingType === 'Temperature') {
      await pool.query(
        'UPDATE equipment SET temperature = $1, updated_at = CURRENT_TIMESTAMP WHERE equipment_id = $2',
        [readingValue, equipmentId]
      );
    } else if (readingType === 'Oil Level') {
      await pool.query(
        'UPDATE equipment SET oil_level = $1, updated_at = CURRENT_TIMESTAMP WHERE equipment_id = $2',
        [readingValue, equipmentId]
      );
    } else if (readingType === 'Load') {
      await pool.query(
        'UPDATE equipment SET load_percentage = $1, updated_at = CURRENT_TIMESTAMP WHERE equipment_id = $2',
        [readingValue, equipmentId]
      );
    }

    res.json({
      success: true,
      reading: result.rows[0],
      message: 'Reading recorded successfully'
    });

    console.log(`📊 New reading recorded: ${readingType} = ${readingValue}${unit || ''}`);
  } catch (error) {
    console.error('Add reading error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record reading',
      error: error.message
    });
  }
});

// Report equipment issue/repair
app.post('/api/equipment/:equipmentId/repair', authMiddleware, async (req, res) => {
  try {
    const { equipmentId } = req.params;
    const { issueDescription, issueType, severity, repairAction, partsReplaced, cost, downtimeHours } = req.body;

    if (!issueDescription) {
      return res.status(400).json({
        success: false,
        message: 'Issue description is required'
      });
    }

    const result = await pool.query(
      `INSERT INTO equipment_repairs 
       (equipment_id, issue_description, issue_type, severity, repair_action, 
        parts_replaced, cost, downtime_hours, reported_by, reported_by_name, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        equipmentId, issueDescription, issueType, severity || 'medium',
        repairAction, partsReplaced ? JSON.stringify(partsReplaced) : null,
        cost, downtimeHours, req.user.userId, req.user.name || req.user.email,
        repairAction ? 'completed' : 'pending'
      ]
    );

    // Update equipment health score
    const severityImpact = { low: 2, medium: 5, high: 10, critical: 20 };
    const impact = severityImpact[severity] || 5;
    
    await pool.query(
      `UPDATE equipment 
       SET health_score = GREATEST(0, health_score - $1),
           operational_status = CASE WHEN $2 = 'critical' THEN 'maintenance' ELSE operational_status END,
           updated_at = CURRENT_TIMESTAMP
       WHERE equipment_id = $3`,
      [impact, severity, equipmentId]
    );

    res.json({
      success: true,
      repair: result.rows[0],
      message: 'Repair record created successfully'
    });

    console.log(`🔧 Repair reported: ${issueType} - ${severity}`);
  } catch (error) {
    console.error('Report repair error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to report repair',
      error: error.message
    });
  }
});

// Complete repair
app.patch('/api/equipment/repair/:repairId/complete', authMiddleware, async (req, res) => {
  try {
    const { repairId } = req.params;
    const { repairAction, partsReplaced, cost, downtimeHours } = req.body;

    const result = await pool.query(
      `UPDATE equipment_repairs 
       SET repair_action = $1, parts_replaced = $2, cost = $3, downtime_hours = $4,
           repaired_by = $5, repaired_by_name = $6, repaired_at = CURRENT_TIMESTAMP,
           repair_started_at = COALESCE(repair_started_at, CURRENT_TIMESTAMP),
           status = 'completed'
       WHERE repair_id = $7
       RETURNING *`,
      [
        repairAction,
        partsReplaced ? JSON.stringify(partsReplaced) : null,
        cost,
        downtimeHours,
        req.user.userId,
        req.user.name || req.user.email,
        repairId
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Repair record not found'
      });
    }

    // Improve equipment health score after repair
    await pool.query(
      `UPDATE equipment 
       SET health_score = LEAST(100, health_score + 10),
           operational_status = 'operational',
           updated_at = CURRENT_TIMESTAMP
       WHERE equipment_id = $1`,
      [result.rows[0].equipment_id]
    );

    res.json({
      success: true,
      repair: result.rows[0],
      message: 'Repair completed successfully'
    });

    console.log(`✅ Repair completed: ${repairId}`);
  } catch (error) {
    console.error('Complete repair error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to complete repair',
      error: error.message
    });
  }
});

// Add inspection record
app.post('/api/equipment/:equipmentId/inspection', authMiddleware, async (req, res) => {
  try {
    const { equipmentId } = req.params;
    const { inspectionType, inspectionResult, findings, recommendations, checklistData, nextInspectionDate } = req.body;

    const result = await pool.query(
      `INSERT INTO equipment_inspections 
       (equipment_id, inspector_id, inspector_name, inspection_type, inspection_result,
        findings, recommendations, checklist_data, next_inspection_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        equipmentId,
        req.user.userId,
        req.user.name || req.user.email,
        inspectionType,
        inspectionResult,
        findings,
        recommendations,
        checklistData ? JSON.stringify(checklistData) : null,
        nextInspectionDate
      ]
    );

    // Update equipment inspection dates
    await pool.query(
      `UPDATE equipment 
       SET last_inspection_date = CURRENT_TIMESTAMP,
           next_inspection_date = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE equipment_id = $2`,
      [nextInspectionDate, equipmentId]
    );

    res.json({
      success: true,
      inspection: result.rows[0],
      message: 'Inspection recorded successfully'
    });

    console.log(`📋 Inspection completed: ${inspectionType} - ${inspectionResult}`);
  } catch (error) {
    console.error('Add inspection error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record inspection',
      error: error.message
    });
  }
});

// ============= INTELLIGENT TASK ASSIGNMENT SYSTEM =============

// Worker and Task Assignment Management
const connectedWorkers = new Map();
const assignedTasks = new Map();
const taskAssignmentIntervals = new Map();
let taskCounter = 1;

// Enhanced task templates with more variety and intelligence
const taskTemplates = [
  {
    type: 'Transformer Inspection',
    substations: [
      'Substation Alpha - 400kV',
      'Substation Delta - 400kV', 
      'Power Grid Central - 765kV',
      'Distribution Center East - 220kV'
    ],
    descriptions: [
      'URGENT: High temperature alert detected on main transformer. Immediate inspection required.',
      'Scheduled inspection of power transformer. Check all safety parameters and cooling systems.',
      'Post-maintenance verification of transformer systems and protective relays.',
      'Routine transformer maintenance following scheduled outage.'
    ],
    priorities: ['high', 'critical'],
    securityLevel: 'Level 4 - Critical Infrastructure',
    estimatedTime: '45 minutes',
    checklists: [
      [
        { id: 'c1', label: 'Check transformer oil temperature', checked: false, required: true },
        { id: 'c2', label: 'Inspect cooling system operation', checked: false, required: true },
        { id: 'c3', label: 'Verify alarm system functionality', checked: false, required: true },
        { id: 'c4', label: 'Check oil level and quality', checked: false, required: false },
        { id: 'c5', label: 'Test emergency shutdown systems', checked: false, required: true },
      ],
      [
        { id: 't1', label: 'Measure insulation resistance', checked: false, required: true },
        { id: 't2', label: 'Check tap changer operation', checked: false, required: true },
        { id: 't3', label: 'Inspect bushing condition', checked: false, required: false },
        { id: 't4', label: 'Test protective relays', checked: false, required: true },
        { id: 't5', label: 'Verify grounding connections', checked: false, required: true },
      ]
    ]
  },
  {
    type: 'Generator Maintenance',
    substations: [
      'Power Plant Echo - 220kV',
      'Backup Generation Facility - 132kV',
      'Emergency Power Station - 400kV',
      'Diesel Generator Site West - 66kV'
    ],
    descriptions: [
      'Scheduled maintenance for backup generator unit. Routine inspection and testing required.',
      'Emergency generator requires immediate attention following recent power outage event.',
      'Preventive maintenance on standby generator systems and fuel supply.',
      'Generator performance testing and calibration of control systems.'
    ],
    priorities: ['medium', 'high'],
    securityLevel: 'Level 3 - Restricted Access',
    estimatedTime: '90 minutes',
    checklists: [
      [
        { id: 'g1', label: 'Start generator and check operation', checked: false, required: true },
        { id: 'g2', label: 'Inspect fuel system and levels', checked: false, required: true },
        { id: 'g3', label: 'Test automatic transfer switch', checked: false, required: false },
        { id: 'g4', label: 'Check battery backup system', checked: false, required: true },
      ],
      [
        { id: 'gen1', label: 'Check engine oil pressure and temperature', checked: false, required: true },
        { id: 'gen2', label: 'Test cooling system and radiator', checked: false, required: true },
        { id: 'gen3', label: 'Verify control panel functions', checked: false, required: false },
        { id: 'gen4', label: 'Inspect exhaust system', checked: false, required: true },
      ]
    ]
  },
  {
    type: 'Circuit Breaker Check',
    substations: [
      'Distribution Hub Foxtrot - 132kV',
      'Switching Station Bravo - 220kV',
      'Main Breaker Station Charlie - 400kV',
      'Feeder Protection Unit - 66kV'
    ],
    descriptions: [
      'High-priority circuit breaker inspection following recent power fluctuations.',
      'Routine maintenance on main circuit breakers and protection systems.',
      'Post-fault inspection of protection systems and relay coordination.',
      'Scheduled breaker testing and SF6 gas system maintenance.'
    ],
    priorities: ['high', 'medium'],
    securityLevel: 'Level 2 - Authorized Personnel',
    estimatedTime: '30 minutes',
    checklists: [
      [
        { id: 'cb1', label: 'Test breaker operation (open/close)', checked: false, required: true },
        { id: 'cb2', label: 'Inspect SF6 gas pressure', checked: false, required: true },
        { id: 'cb3', label: 'Check control circuits', checked: false, required: false },
        { id: 'cb4', label: 'Test protection relay settings', checked: false, required: true },
      ],
      [
        { id: 'br1', label: 'Check contact resistance', checked: false, required: true },
        { id: 'br2', label: 'Test trip and close coils', checked: false, required: true },
        { id: 'br3', label: 'Inspect auxiliary contacts', checked: false, required: false },
        { id: 'br4', label: 'Verify interlocking systems', checked: false, required: true },
      ]
    ]
  },
  {
    type: 'Substation Security Patrol',
    substations: [
      'Security Perimeter Alpha',
      'Critical Infrastructure Zone Beta',
      'High Voltage Compound Gamma',
      'Remote Station Security Delta'
    ],
    descriptions: [
      'Monthly security patrol and perimeter fence integrity inspection.',
      'Surveillance system maintenance and camera functionality testing.',
      'Access control system verification and security updates.',
      'Night shift security check and lighting system inspection.'
    ],
    priorities: ['medium', 'low'],
    securityLevel: 'Level 3 - Security Clearance Required',
    estimatedTime: '60 minutes',
    checklists: [
      [
        { id: 's1', label: 'Inspect perimeter fencing', checked: false, required: true },
        { id: 's2', label: 'Test security cameras and recording', checked: false, required: true },
        { id: 's3', label: 'Check access gates and electronic locks', checked: false, required: true },
        { id: 's4', label: 'Test motion detection sensors', checked: false, required: false },
        { id: 's5', label: 'Verify alarm system connectivity', checked: false, required: true },
      ]
    ]
  },
  {
    type: 'Cable System Inspection',
    substations: [
      'Underground Cable Network A',
      'Overhead Line Junction B',
      'Cable Termination Station C',
      'Distribution Cable Route D'
    ],
    descriptions: [
      'Thermal imaging inspection of cable connections and terminations.',
      'Preventive maintenance on cable joints and underground systems.',
      'Cable fault investigation and insulation testing procedures.',
      'Overhead cable inspection following severe weather conditions.'
    ],
    priorities: ['medium', 'high'],
    securityLevel: 'Level 2 - Authorized Personnel',
    estimatedTime: '75 minutes',
    checklists: [
      [
        { id: 'cab1', label: 'Perform thermal imaging scan', checked: false, required: true },
        { id: 'cab2', label: 'Check cable terminations and joints', checked: false, required: true },
        { id: 'cab3', label: 'Test insulation resistance', checked: false, required: false },
        { id: 'cab4', label: 'Inspect cable support structures', checked: false, required: true },
        { id: 'cab5', label: 'Check cable marking and identification', checked: false, required: false },
      ]
    ]
  }
];

// Function to generate intelligent task assignment for specific worker
function generateTaskForWorker(workerId, workerInfo) {
  // Select task template based on worker experience and rotation
  const templateIndex = (taskCounter + parseInt(workerId.slice(-4), 16)) % taskTemplates.length;
  const template = taskTemplates[templateIndex];
  
  // Randomize other elements
  const substationIndex = Math.floor(Math.random() * template.substations.length);
  const descriptionIndex = Math.floor(Math.random() * template.descriptions.length);
  const checklistIndex = Math.floor(Math.random() * template.checklists.length);
  const priorityIndex = Math.floor(Math.random() * template.priorities.length);
  
  // Generate varied coordinates for different workers
  const workerHash = workerId.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
  const latOffset = (workerHash % 40 - 20) / 100; // -0.2 to +0.2
  const lngOffset = ((workerHash * 7) % 40 - 20) / 100;
  
  const task = {
    id: `task_${workerId}_${Date.now()}`,
    substationId: `sub_${taskCounter}_${Math.random().toString(36).substr(2, 4)}`,
    substationName: template.substations[substationIndex],
    lat: 20.61 + latOffset,
    lng: 78.97 + lngOffset,
    status: 'assigned',
    priority: template.priorities[priorityIndex],
    securityLevel: template.securityLevel,
    taskType: template.type,
    estimatedTime: template.estimatedTime,
    assignedTo: workerId,
    workerName: workerInfo?.name || `Worker ${workerId.slice(-4)}`,
    assignedAt: new Date().toISOString(),
    description: template.descriptions[descriptionIndex],
    checklist: template.checklists[checklistIndex],
    taskNumber: taskCounter,
  };
  
  taskCounter++;
  return task;
}

// WebSocket connection handling with intelligent assignment
io.on('connection', (socket) => {
  console.log(`🔌 Worker connected: ${socket.id}`);
  
  // Send welcome message
  socket.emit('connected', { 
    message: 'Connected to INDRA Intelligent Task Assignment System',
    serverId: process.pid,
    timestamp: new Date().toISOString()
  });
  
  // Register worker with user information
  socket.on('worker:register', (workerInfo) => {
    connectedWorkers.set(socket.id, {
      ...workerInfo,
      connectedAt: new Date().toISOString(),
      tasksAssigned: 0,
      tasksCompleted: 0,
      lastTaskTime: null
    });
    console.log(`👤 Worker registered: ${workerInfo.name} (${workerInfo.email}) - Socket: ${socket.id}`);
  });

  // Start intelligent task assignment with randomized intervals
  const startTaskAssignment = () => {
    const assignmentInterval = setInterval(() => {
      const workerInfo = connectedWorkers.get(socket.id);
      if (!workerInfo) {
        console.log(`⚠️  Unregistered worker ${socket.id}, sending generic task`);
        // Create basic worker info for unregistered workers
        const basicWorkerInfo = {
          name: `Worker ${socket.id.slice(-4)}`,
          email: `worker${socket.id.slice(-4)}@indra.com`,
          role: 'worker'
        };
        connectedWorkers.set(socket.id, {
          ...basicWorkerInfo,
          connectedAt: new Date().toISOString(),
          tasksAssigned: 0,
          tasksCompleted: 0,
          lastTaskTime: null
        });
      }

      // Generate unique task for this specific worker
      const currentWorkerInfo = connectedWorkers.get(socket.id);
      const newTask = generateTaskForWorker(socket.id, currentWorkerInfo);
      
      // Track the assignment
      assignedTasks.set(newTask.id, {
        ...newTask,
        socketId: socket.id,
      });
      
      // Update worker statistics
      currentWorkerInfo.tasksAssigned++;
      currentWorkerInfo.lastTaskTime = new Date().toISOString();
      connectedWorkers.set(socket.id, currentWorkerInfo);
      
      socket.emit('task:assigned', newTask);
      console.log(`📋 Task #${newTask.taskNumber} assigned: "${newTask.taskType}" → ${currentWorkerInfo.name} (Total: ${currentWorkerInfo.tasksAssigned})`);
      
    }, 8000 + Math.random() * 7000); // Random interval 8-15 seconds
    
    taskAssignmentIntervals.set(socket.id, assignmentInterval);
  };

  // Start assignment after short delay
  setTimeout(startTaskAssignment, 2000);

  // Handle task status updates
  socket.on('task:statusUpdate', (data) => {
    const { taskId, status, progress } = data;
    const task = assignedTasks.get(taskId);
    if (task) {
      const previousStatus = task.status;
      task.status = status;
      task.progress = progress;
      task.updatedAt = new Date().toISOString();
      assignedTasks.set(taskId, task);
      
      const workerInfo = connectedWorkers.get(socket.id);
      
      // Update completion count
      if (status === 'completed' && previousStatus !== 'completed') {
        workerInfo.tasksCompleted++;
        connectedWorkers.set(socket.id, workerInfo);
        
        // Immediately assign new task on completion
        console.log(`🎉 Task completed by ${workerInfo?.name}! Assigning new task...`);
        setTimeout(() => {
          const newTask = generateTaskForWorker(socket.id, workerInfo);
          assignedTasks.set(newTask.id, { ...newTask, socketId: socket.id });
          workerInfo.tasksAssigned++;
          workerInfo.lastTaskTime = new Date().toISOString();
          connectedWorkers.set(socket.id, workerInfo);
          socket.emit('task:assigned', newTask);
          console.log(`🚀 Instant new task: "${newTask.taskType}" → ${workerInfo.name}`);
        }, 1000); // 1 second delay for smooth UX
      }
      
      console.log(`📊 Task ${taskId} status: ${status} by ${workerInfo?.name || socket.id}`);
      
      // Broadcast to all workers for coordination
      io.emit('task:statusBroadcast', {
        taskId,
        status,
        workerName: workerInfo?.name,
        updatedAt: task.updatedAt
      });
    }
  });

  // Handle explicit requests for new tasks
  socket.on('worker:requestNewTask', (data) => {
    const workerInfo = connectedWorkers.get(socket.id);
    if (workerInfo) {
      const newTask = generateTaskForWorker(socket.id, workerInfo);
      assignedTasks.set(newTask.id, { ...newTask, socketId: socket.id });
      workerInfo.tasksAssigned++;
      workerInfo.lastTaskTime = new Date().toISOString();
      connectedWorkers.set(socket.id, workerInfo);
      socket.emit('task:assigned', newTask);
      console.log(`📋 Manual task request: "${newTask.taskType}" → ${workerInfo.name}`);
    }
  });

  // Handle worker location updates
  socket.on('worker:locationUpdate', (locationData) => {
    const workerInfo = connectedWorkers.get(socket.id);
    if (workerInfo) {
      workerInfo.lastLocation = locationData;
      workerInfo.locationUpdatedAt = new Date().toISOString();
      connectedWorkers.set(socket.id, workerInfo);
    }
  });

  // Provide worker statistics
  socket.on('worker:getStats', () => {
    const stats = {
      connectedWorkers: connectedWorkers.size,
      totalTasks: assignedTasks.size,
      workerStats: Array.from(connectedWorkers.values()).map(w => ({
        name: w.name,
        tasksAssigned: w.tasksAssigned,
        tasksCompleted: w.tasksCompleted,
        connectedAt: w.connectedAt
      }))
    };
    socket.emit('worker:stats', stats);
  });

  // Clean up on disconnect
  socket.on('disconnect', () => {
    const workerInfo = connectedWorkers.get(socket.id);
    if (workerInfo) {
      console.log(`👋 Worker disconnected: ${workerInfo.name} (${workerInfo.tasksAssigned} assigned, ${workerInfo.tasksCompleted} completed)`);
    } else {
      console.log(`🔌 Unknown worker disconnected: ${socket.id}`);
    }
    
    // Clean up assignments for this worker
    for (const [taskId, task] of assignedTasks.entries()) {
      if (task.socketId === socket.id) {
        assignedTasks.delete(taskId);
      }
    }
    
    // Clear assignment interval
    const interval = taskAssignmentIntervals.get(socket.id);
    if (interval) {
      clearInterval(interval);
      taskAssignmentIntervals.delete(socket.id);
    }
    
    connectedWorkers.delete(socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 INDRA Mock Server running on http://0.0.0.0:${PORT}`);
  console.log(`📱 Update your .env file with: API_BASE_URL=http://YOUR_IP:${PORT}/api`);
  console.log(`🔌 WebSocket URL: ws://YOUR_IP:${PORT}\n`);
});
