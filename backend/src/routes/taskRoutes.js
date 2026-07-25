const express = require('express');
const router = express.Router();
const multer = require('multer');
const {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  addComment,
  uploadAttachment,
  getAttachmentUrl,
} = require('../controllers/taskController');
const { protect } = require('../middleware/auth');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
});

router.use(protect);

// Nested under a project: /api/projects/:projectId/tasks
router.route('/projects/:projectId/tasks').get(getTasks).post(createTask);

// Direct task operations: /api/tasks/:id
router.route('/tasks/:id').patch(updateTask).delete(deleteTask);
router.post('/tasks/:id/comments', addComment);
router.post('/tasks/:id/attachments', upload.single('file'), uploadAttachment);
router.get('/tasks/:id/attachments/:key/url', getAttachmentUrl);

module.exports = router;
