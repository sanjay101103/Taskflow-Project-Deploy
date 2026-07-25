import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import api from '../services/api';
import { getSocket } from '../services/socket';

const COLUMNS = [
  { key: 'todo', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'done', label: 'Done' },
];

export default function ProjectBoard() {
  const { id: projectId } = useParams();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showNewTask, setShowNewTask] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [showMemberBox, setShowMemberBox] = useState(false);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    fetchProject();
    fetchTasks();
    const socket = getSocket();
    if (!socket) return;

    socket.emit('project:join', projectId);
    setConnected(socket.connected);

    const onTaskCreated = (task) => setTasks((prev) => [task, ...prev]);
    const onTaskUpdated = (task) =>
      setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
    const onTaskDeleted = ({ taskId }) =>
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
    const onMemberAdded = () => fetchProject();

    socket.on('task:created', onTaskCreated);
    socket.on('task:updated', onTaskUpdated);
    socket.on('task:deleted', onTaskDeleted);
    socket.on('member:added', onMemberAdded);
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    return () => {
      socket.emit('project:leave', projectId);
      socket.off('task:created', onTaskCreated);
      socket.off('task:updated', onTaskUpdated);
      socket.off('task:deleted', onTaskDeleted);
      socket.off('member:added', onMemberAdded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  const fetchProject = async () => {
    const { data } = await api.get(`/projects/${projectId}`);
    setProject(data.project);
  };

  const fetchTasks = async () => {
    const { data } = await api.get(`/projects/${projectId}/tasks`);
    setTasks(data.tasks);
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await api.post(`/projects/${projectId}/tasks`, { title: newTitle });
    setNewTitle('');
    setShowNewTask(false);
    // task list updates automatically via the 'task:created' socket event
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${projectId}/members`, { email: memberEmail });
      setMemberEmail('');
      setShowMemberBox(false);
      fetchProject();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not add member');
    }
  };

  const handleDragStart = (e, task) => {
    e.dataTransfer.setData('taskId', task._id);
  };

  const handleDrop = useCallback(async (e, status) => {
    const taskId = e.dataTransfer.getData('taskId');
    setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, status } : t)));
    await api.patch(`/tasks/${taskId}`, { status });
  }, []);

  const handleTaskUpdated = (updated) => {
    setTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
    setSelectedTask(updated);
  };

  const handleTaskDeleted = (taskId) => {
    setTasks((prev) => prev.filter((t) => t._id !== taskId));
  };

  if (!project) return <div><Navbar /><p className="container" style={{paddingTop: 32}}>Loading...</p></div>;

  return (
    <div>
      <Navbar />
      <div className="container" style={{ paddingTop: 32, paddingBottom: 32 }}>
        <Link to="/" style={{ fontSize: 13, color: '#64748b' }}>← Back to projects</Link>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '12px 0 24px' }}>
          <div>
            <h1 style={{ fontSize: 24 }}>{project.name}</h1>
            <p style={{ color: '#64748b', fontSize: 14 }}>{project.description}</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={styles.liveDot(connected)} title={connected ? 'Live' : 'Offline'} />
            <span style={{ fontSize: 12, color: '#94a3b8' }}>{connected ? 'Live' : 'Connecting...'}</span>
            <button className="btn btn-secondary" onClick={() => setShowMemberBox(!showMemberBox)}>+ Member</button>
            <button className="btn btn-primary" onClick={() => setShowNewTask(!showNewTask)}>+ New Task</button>
          </div>
        </div>

        {showMemberBox && (
          <form onSubmit={handleAddMember} className="card" style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <input
              className="input"
              placeholder="Member's email address"
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              required
            />
            <button className="btn btn-primary">Add</button>
          </form>
        )}

        {showNewTask && (
          <form onSubmit={handleCreateTask} className="card" style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <input
              className="input"
              placeholder="Task title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              autoFocus
              required
            />
            <button className="btn btn-primary">Add</button>
          </form>
        )}

        <div style={styles.board}>
          {COLUMNS.map((col) => (
            <div
              key={col.key}
              style={styles.column}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, col.key)}
            >
              <h3 style={styles.columnTitle}>
                {col.label} <span style={styles.count}>{tasks.filter((t) => t.status === col.key).length}</span>
              </h3>
              {tasks
                .filter((t) => t.status === col.key)
                .map((task) => (
                  <TaskCard key={task._id} task={task} onClick={setSelectedTask} onDragStart={handleDragStart} />
                ))}
            </div>
          ))}
        </div>
      </div>

      {selectedTask && (
        <TaskModal
          task={tasks.find((t) => t._id === selectedTask._id) || selectedTask}
          members={project.members}
          onClose={() => setSelectedTask(null)}
          onUpdated={handleTaskUpdated}
          onDeleted={handleTaskDeleted}
        />
      )}
    </div>
  );
}

const styles = {
  board: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 },
  column: { background: '#f1f5f9', borderRadius: 12, padding: 12, minHeight: 400 },
  columnTitle: { fontSize: 14, fontWeight: 700, marginBottom: 12, color: '#475569' },
  count: { fontWeight: 400, color: '#94a3b8', fontSize: 12 },
  liveDot: (connected) => ({
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: connected ? '#22c55e' : '#cbd5e1',
    display: 'inline-block',
  }),
};
