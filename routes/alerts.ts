import express, { Request, Response } from 'express';
import { pool } from '../database';

const router = express.Router();

// Sample alert templates for generation
const ALERT_TEMPLATES = [
  {
    type: "Temperature Anomaly",
    message: "Transformer oil temperature exceeding normal operating range",
    severity: "high",
    recommendation: "Inspect cooling system and check oil levels immediately"
  },
  {
    type: "Load Imbalance",
    message: "Significant load imbalance detected across phases",
    severity: "medium",
    recommendation: "Redistribute load and check phase connections"
  },
  {
    type: "Voltage Fluctuation",
    message: "Unusual voltage fluctuations detected in the last hour",
    severity: "high",
    recommendation: "Check voltage regulators and tap changers"
  },
  {
    type: "Insulation Degradation",
    message: "ML model predicts potential insulation failure within 30 days",
    severity: "critical",
    recommendation: "Schedule immediate insulation testing and maintenance"
  },
  {
    type: "Harmonic Distortion",
    message: "Total harmonic distortion exceeding IEEE standards",
    severity: "medium",
    recommendation: "Install harmonic filters and check non-linear loads"
  },
  {
    type: "Circuit Breaker Wear",
    message: "Predicted circuit breaker contact wear based on operation count",
    severity: "high",
    recommendation: "Schedule preventive maintenance for circuit breaker"
  },
  {
    type: "Oil Quality Alert",
    message: "Transformer oil analysis indicates moisture contamination",
    severity: "critical",
    recommendation: "Perform oil filtration or replacement immediately"
  },
  {
    type: "Bushing Condition",
    message: "Abnormal capacitance readings detected in HV bushing",
    severity: "high",
    recommendation: "Inspect bushing for cracks and moisture ingress"
  },
];

const SUBSTATIONS = [
  { name: "Powai 220kV Substation", id: "sub-001", lat: 19.1197, lng: 72.9078 },
  { name: "Andheri 132kV Substation", id: "sub-002", lat: 19.1136, lng: 72.8697 },
  { name: "Bandra 400kV Substation", id: "sub-003", lat: 19.0596, lng: 72.8295 },
  { name: "Vikhroli 132kV Substation", id: "sub-004", lat: 19.1076, lng: 72.9256 },
];

// Get all active alerts
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT * FROM ml_alerts
      WHERE status = 'active'
      ORDER BY 
        CASE severity
          WHEN 'critical' THEN 1
          WHEN 'high' THEN 2
          WHEN 'medium' THEN 3
          WHEN 'low' THEN 4
        END,
        created_at DESC
    `);

    res.json({
      success: true,
      alerts: result.rows,
      count: result.rows.length
    });
  } catch (error: any) {
    console.error('Get alerts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch alerts',
      error: error.message
    });
  }
});

// Generate sample ML alerts (for demo purposes)
router.post('/generate', async (req: Request, res: Response) => {
  try {
    const count = req.body.count || 3;
    const alerts = [];

    for (let i = 0; i < count; i++) {
      const template = ALERT_TEMPLATES[Math.floor(Math.random() * ALERT_TEMPLATES.length)];
      const substation = SUBSTATIONS[Math.floor(Math.random() * SUBSTATIONS.length)];
      const models = ['LSTM', 'Random Forest', 'XGBoost', 'Neural Network'];
      
      const result = await pool.query(`
        INSERT INTO ml_alerts (
          alert_type,
          message,
          severity,
          recommendation,
          substation_name,
          substation_id,
          lat,
          lng,
          confidence,
          model_name,
          status,
          created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'active', NOW())
        RETURNING *
      `, [
        template.type,
        template.message,
        template.severity,
        template.recommendation,
        substation.name,
        substation.id,
        substation.lat,
        substation.lng,
        (Math.random() * 0.24 + 0.75).toFixed(2), // 0.75 to 0.99
        models[Math.floor(Math.random() * models.length)]
      ]);

      alerts.push(result.rows[0]);
    }

    console.log(`✅ Generated ${alerts.length} ML alerts`);

    res.json({
      success: true,
      message: `Generated ${alerts.length} alerts`,
      alerts: alerts
    });
  } catch (error: any) {
    console.error('Generate alerts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate alerts',
      error: error.message
    });
  }
});

// Resolve an alert (mark as resolved)
router.patch('/:alertId/resolve', async (req: Request, res: Response) => {
  try {
    const { alertId } = req.params;
    const { taskId } = req.body;

    const result = await pool.query(`
      UPDATE ml_alerts
      SET status = 'resolved', resolved_at = NOW(), task_id = $1
      WHERE alert_id = $2
      RETURNING *
    `, [taskId || null, alertId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }

    console.log(`✅ Alert ${alertId} resolved`);

    res.json({
      success: true,
      message: 'Alert resolved',
      alert: result.rows[0]
    });
  } catch (error: any) {
    console.error('Resolve alert error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resolve alert',
      error: error.message
    });
  }
});

// Delete an alert
router.delete('/:alertId', async (req: Request, res: Response) => {
  try {
    const { alertId } = req.params;

    const result = await pool.query(
      'DELETE FROM ml_alerts WHERE alert_id = $1 RETURNING *',
      [alertId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Alert not found'
      });
    }

    res.json({
      success: true,
      message: 'Alert deleted'
    });
  } catch (error: any) {
    console.error('Delete alert error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete alert',
      error: error.message
    });
  }
});

export default router;
