const express = require('express');
const TaskModel = require('../models/taskModel');
const { authenticate } = require('../middleware/auth');
const { validateTask, sanitizeString } = require('../validators');

const router = express.Router();

// All task routes require authentication
router.use(authenticate);

/**
 * GET /api/tasks
 * Get all tasks for the authenticated user
 * Query params: status, priority, search
 */
router.get('/', (req, res) => {
  try {
    const taskModel = new TaskModel(req.app.get('db'));
    const { status, priority, search } = req.query;
    const tasks = taskModel.findByUser(req.user.id, { status, priority, search });
    res.json({ tasks });
  } catch (err) {
    console.error('Get tasks error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/tasks/stats
 * Get task statistics for the authenticated user
 */
router.get('/stats', (req, res) => {
  try {
    const taskModel = new TaskModel(req.app.get('db'));
    const stats = taskModel.getStats(req.user.id);
    res.json({ stats });
  } catch (err) {
    console.error('Get stats error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/tasks
 * Create a new task
 */
router.post('/', (req, res) => {
  try {
    const validation = validateTask(req.body);
    if (!validation.valid) {
      return res.status(400).json({ errors: validation.errors });
    }

    const taskModel = new TaskModel(req.app.get('db'));
    const task = taskModel.create({
      user_id: req.user.id,
      title: sanitizeString(req.body.title),
      description: sanitizeString(req.body.description || ''),
      priority: req.body.priority || 'medium',
      status: req.body.status || 'todo',
      due_date: req.body.due_date || null
    });

    res.status(201).json({ message: 'Task created', task });
  } catch (err) {
    console.error('Create task error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/tasks/:id
 * Update a task
 */
router.put('/:id', (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    if (isNaN(taskId)) {
      return res.status(400).json({ error: 'Invalid task ID' });
    }

    // Validate only provided fields
    if (req.body.title !== undefined || req.body.priority !== undefined || req.body.status !== undefined) {
      const taskData = {
        title: req.body.title || 'placeholder',
        ...req.body
      };
      const validation = validateTask(taskData);
      // Filter out errors for fields not being updated
      const relevantErrors = validation.errors.filter(err => {
        if (req.body.title === undefined && err.includes('title')) return false;
        return true;
      });
      if (relevantErrors.length > 0) {
        return res.status(400).json({ errors: relevantErrors });
      }
    }

    const taskModel = new TaskModel(req.app.get('db'));
    const task = taskModel.update(taskId, req.user.id, req.body);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({ message: 'Task updated', task });
  } catch (err) {
    console.error('Update task error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/tasks/:id
 * Delete a task
 */
router.delete('/:id', (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    if (isNaN(taskId)) {
      return res.status(400).json({ error: 'Invalid task ID' });
    }

    const taskModel = new TaskModel(req.app.get('db'));
    const deleted = taskModel.delete(taskId, req.user.id);

    if (!deleted) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({ message: 'Task deleted' });
  } catch (err) {
    console.error('Delete task error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

