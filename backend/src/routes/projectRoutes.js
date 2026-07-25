const express = require('express');
const router = express.Router();
const {
  getProjects,
  createProject,
  getProject,
  addMember,
  deleteProject,
} = require('../controllers/projectController');
const { protect } = require('../middleware/auth');

router.use(protect); // all project routes require authentication

router.route('/').get(getProjects).post(createProject);
router.route('/:id').get(getProject).delete(deleteProject);
router.post('/:id/members', addMember);

module.exports = router;
