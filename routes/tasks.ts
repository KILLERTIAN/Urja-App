import express, { Request, Response } from 'express';
import { pool } from '../database';
import { authMiddleware } from '../middleware/auth';

const router = express.Router();

// Get all tasks (admin view)
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT 
        t.*,
        u.name as assigned_worker_name,
        u.email as assigned_worker_email,
        u.phone_number as assigned_worker_phone
      FROM tasks t
      LEFT JOIN users u ON t.assigned_worker_id = u.user_id
      ORDER BY t.created_at DESC
    `);

    res.json({
      success: true,
      tasks: result.rows,
      count: result.rows.length
    });
  } catch (error: any) {
    console.error('Get tasks error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tasks',
      error: error.message
    });
  }
});

// Get worker tasks (mobile app)
router.get('/worker/:workerId', async (req: Request, res: Response) => {
  try {
    const { workerId } = req.params;
    
    const result = await pool.query(`
      SELECT 
        t.*,
        u.name as assigned_worker_name,
        u.email as assigned_worker_email
      FROM tasks t
      LEFT JOIN users u ON t.assigned_worker_id = u.user_id
      WHERE t.assigned_worker_id = $1
      ORDER BY 
        CASE t.priority
          WHEN 'urgent' THEN 1
          WHEN 'high' THEN 2
          WHEN 'medium' THEN 3
          WHEN 'low' THEN 4
        END,
        t.created_at DESC
    `, [workerId]);

    res.json({
      success: true,
      tasks: result.rows,
      message: `${result.rows.length} tasks found`
    });
  } catch (error: any) {
    console.error('Get worker tasks error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch worker tasks',
      error: error.message
    });
  }
});

// Create new task (admin only)
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      substationName,
      substationId,
      lat,
      lng,
      description,
      priority,
      assignedWorkerId,
      checklist
    } = req.body;

    console.log('📝 Creating task with data:', {
      substationName,
      substationId,
      lat,
      lng,
      description,
      priority,
      assignedWorkerId,
      checklistLength: checklist?.length || 0
    });

    // Validate required fields
    if (!substationName || !description || !assignedWorkerId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: substationName, description, assignedWorkerId'
      });
    }

    // Generate task_id manually to ensure it works
    const taskId = `TASK-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const result = await pool.query(`
      INSERT INTO tasks (
        task_id,
        substation_name,
        substation_id,
        lat,
        lng,
        description,
        priority,
        assigned_worker_id,
        checklist,
        status,
        created_at,
        updated_at,
        assigned_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'assigned', NOW(), NOW(), NOW())
      RETURNING *
    `, [
      taskId,
      substationName,
      substationId || `SUB-${Date.now()}`,
      lat || 19.1197,
      lng || 72.9078,
      description,
      priority || 'medium',
      assignedWorkerId,
      JSON.stringify(checklist || [])
    ]);

    const task = result.rows[0];

    // Get worker info
    const workerResult = await pool.query(
      'SELECT name, email, phone_number FROM users WHERE user_id = $1',
      [assignedWorkerId]
    );

    const worker = workerResult.rows[0];

    console.log(`✅ Task created: ${task.task_id} assigned to ${worker?.name || 'Unknown'}`);

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      task: {
        ...task,
        assigned_worker_name: worker?.name,
        assigned_worker_email: worker?.email,
        assigned_worker_phone: worker?.phone_number
      }
    });
  } catch (error: any) {
    console.error('Create task error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create task',
      error: error.message
    });
  }
});

// Update task status
router.patch('/:taskId/status', async (req: Request, res: Response) => {
  try {
    const { taskId } = req.params;
    const { status } = req.body;

    const result = await pool.query(`
      UPDATE tasks
      SET status = $1, updated_at = NOW()
      WHERE task_id = $2
      RETURNING *
    `, [status, taskId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    console.log(`✅ Task ${taskId} status updated to: ${status}`);

    res.json({
      success: true,
      message: 'Task status updated',
      task: result.rows[0]
    });
  } catch (error: any) {
    console.error('Update task status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update task status',
      error: error.message
    });
  }
});

// Submit task report
router.post('/:taskId/report', async (req: Request, res: Response) => {
  try {
    const { taskId } = req.params;
    const {
      workerId,
      notes,
      severity,
      checklistData,
      photos,
      videos
    } = req.body;

    // Create report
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
      severity || 'normal',
      JSON.stringify(checklistData || []),
      JSON.stringify(photos || []),
      JSON.stringify(videos || [])
    ]);

    // Update task status to completed
    await pool.query(`
      UPDATE tasks
      SET status = 'completed', updated_at = NOW()
      WHERE task_id = $1
    `, [taskId]);

    console.log(`✅ Report submitted for task: ${taskId}`);

    res.json({
      success: true,
      message: 'Report submitted successfully',
      report: reportResult.rows[0]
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

// Get task reports (admin view)
router.get('/reports', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT 
        r.*,
        t.substation_name,
        t.description as task_description,
        u.name as worker_name,
        u.email as worker_email
      FROM task_reports r
      JOIN tasks t ON r.task_id = t.task_id
      JOIN users u ON r.worker_id = u.user_id
      ORDER BY r.submitted_at DESC
    `);

    res.json({
      success: true,
      reports: result.rows,
      count: result.rows.length
    });
  } catch (error: any) {
    console.error('Get reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch reports',
      error: error.message
    });
  }
});

// Get single task by ID
router.get('/:taskId', async (req: Request, res: Response) => {
  try {
    const { taskId } = req.params;
    
    const result = await pool.query(`
      SELECT 
        t.*,
        u.name as assigned_worker_name,
        u.email as assigned_worker_email,
        u.phone_number as assigned_worker_phone
      FROM tasks t
      LEFT JOIN users u ON t.assigned_worker_id = u.user_id
      WHERE t.task_id = $1
    `, [taskId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    res.json({
      success: true,
      task: result.rows[0]
    });
  } catch (error: any) {
    console.error('Get task error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch task',
      error: error.message
    });
  }
});

export default router;
