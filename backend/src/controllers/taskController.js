const Task = require('../models/Task');
const Project = require('../models/Project');
const { uploadFile, getFileUrl, deleteFile } = require('../config/s3');
const { v4: uuidv4 } = require('uuid');

// @route  GET /api/projects/:projectId/tasks
exports.getTasks = async (req, res, next) => {
  try {
    const tasks = await Task.find({ project: req.params.projectId })
      .populate('assignee', 'name email avatarColor')
      .populate('createdBy', 'name email avatarColor')
      .populate('comments.author', 'name email avatarColor')
      .sort({ createdAt: -1 });

    res.json({ tasks });
  } catch (err) {
    next(err);
  }
};

// @route  POST /api/projects/:projectId/tasks
exports.createTask = async (req, res, next) => {
  try {
    const { title, description, priority, assignee, dueDate } = req.body;
    if (!title) return res.status(400).json({ message: 'Task title is required' });

    const project = await Project.findById(req.params.projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const task = await Task.create({
      project: project._id,
      title,
      description,
      priority,
      assignee: assignee || null,
      dueDate: dueDate || null,
      createdBy: req.user._id,
    });

    const populated = await task.populate('assignee createdBy', 'name email avatarColor');

    // Broadcast real-time update to everyone viewing this project
    const io = req.app.get('io');
    io.to(`project:${project._id}`).emit('task:created', populated);

    res.status(201).json({ task: populated });
  } catch (err) {
    next(err);
  }
};

// @route  PATCH /api/tasks/:id
exports.updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const allowedFields = ['title', 'description', 'status', 'priority', 'assignee', 'dueDate'];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) task[field] = req.body[field];
    });

    await task.save();
    const populated = await task.populate('assignee createdBy', 'name email avatarColor');

    const io = req.app.get('io');
    io.to(`project:${task.project}`).emit('task:updated', populated);

    res.json({ task: populated });
  } catch (err) {
    next(err);
  }
};

// @route  DELETE /api/tasks/:id
exports.deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    // Clean up any attached files in S3
    for (const attachment of task.attachments) {
      try {
        await deleteFile(attachment.key);
      } catch (e) {
        console.warn(`Failed to delete S3 object ${attachment.key}:`, e.message);
      }
    }

    const projectId = task.project;
    await task.deleteOne();

    const io = req.app.get('io');
    io.to(`project:${projectId}`).emit('task:deleted', { taskId: req.params.id });

    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    next(err);
  }
};

// @route  POST /api/tasks/:id/comments  { text }
exports.addComment = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ message: 'Comment text is required' });

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    task.comments.push({ author: req.user._id, text });
    await task.save();

    const populated = await task.populate('comments.author', 'name email avatarColor');

    const io = req.app.get('io');
    io.to(`project:${task.project}`).emit('task:commented', {
      taskId: task._id,
      comment: populated.comments[populated.comments.length - 1],
    });

    res.status(201).json({ comments: populated.comments });
  } catch (err) {
    next(err);
  }
};

// @route  POST /api/tasks/:id/attachments  (multipart/form-data, field: file)
exports.uploadAttachment = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const key = `tasks/${task._id}/${uuidv4()}-${req.file.originalname}`;
    await uploadFile(req.file.buffer, key, req.file.mimetype);

    task.attachments.push({
      key,
      filename: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
    });
    await task.save();

    const io = req.app.get('io');
    io.to(`project:${task.project}`).emit('task:attachment_added', { taskId: task._id });

    res.status(201).json({ attachments: task.attachments });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/tasks/:id/attachments/:key/url  (returns a signed download URL)
exports.getAttachmentUrl = async (req, res, next) => {
  try {
    const url = await getFileUrl(decodeURIComponent(req.params.key));
    res.json({ url });
  } catch (err) {
    next(err);
  }
};
