const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');

// @route  GET /api/projects  (projects the user owns or is a member of)
exports.getProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    })
      .populate('owner', 'name email avatarColor')
      .populate('members', 'name email avatarColor')
      .sort({ createdAt: -1 });

    res.json({ projects });
  } catch (err) {
    next(err);
  }
};

// @route  POST /api/projects
exports.createProject = async (req, res, next) => {
  try {
    const { name, description, color } = req.body;
    if (!name) return res.status(400).json({ message: 'Project name is required' });

    const project = await Project.create({
      name,
      description,
      color,
      owner: req.user._id,
      members: [req.user._id],
    });

    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
};

// @route  GET /api/projects/:id
exports.getProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email avatarColor')
      .populate('members', 'name email avatarColor');

    if (!project) return res.status(404).json({ message: 'Project not found' });

    res.json({ project });
  } catch (err) {
    next(err);
  }
};

// @route  POST /api/projects/:id/members  { email }
exports.addMember = async (req, res, next) => {
  try {
    const { email } = req.body;
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (String(project.owner) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the project owner can add members' });
    }

    const userToAdd = await User.findOne({ email: email.toLowerCase() });
    if (!userToAdd) return res.status(404).json({ message: 'No user found with that email' });

    if (project.members.includes(userToAdd._id)) {
      return res.status(409).json({ message: 'User is already a member of this project' });
    }

    project.members.push(userToAdd._id);
    await project.save();

    const io = req.app.get('io');
    io.to(`project:${project._id}`).emit('member:added', { projectId: project._id, user: userToAdd });

    res.json({ project });
  } catch (err) {
    next(err);
  }
};

// @route  DELETE /api/projects/:id
exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (String(project.owner) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the project owner can delete this project' });
    }

    await Task.deleteMany({ project: project._id });
    await project.deleteOne();

    res.json({ message: 'Project deleted successfully' });
  } catch (err) {
    next(err);
  }
};
