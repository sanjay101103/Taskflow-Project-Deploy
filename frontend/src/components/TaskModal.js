import React, { useState } from 'react';
import api from '../services/api';

export default function TaskModal({ task, members, onClose, onUpdated, onDeleted }) {
  const [comment, setComment] = useState('');
  const [posting, setPosting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const updateField = async (field, value) => {
    const { data } = await api.patch(`/tasks/${task._id}`, { [field]: value });
    onUpdated(data.task);
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setPosting(true);
    try {
      await api.post(`/tasks/${task._id}/comments`, { text: comment });
      setComment('');
      await api.get(`/projects/${task.project}`); // trigger no-op; comments come via socket
    } catch (e) {
      console.error(e);
    } finally {
      setPosting(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      await api.post(`/tasks/${task._id}/attachments`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (key, filename) => {
    const { data } = await api.get(`/tasks/${task._id}/attachments/${encodeURIComponent(key)}/url`);
    const link = document.createElement('a');
    link.href = data.url;
    link.download = filename;
    link.click();
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this task permanently?')) return;
    await api.delete(`/tasks/${task._id}`);
    onDeleted(task._id);
    onClose();
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div className="card" style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <input
            className="input"
            defaultValue={task.title}
            onBlur={(e) => e.target.value !== task.title && updateField('title', e.target.value)}
            style={{ fontWeight: 700, fontSize: 18, border: 'none', padding: 0 }}
          />
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>

        <textarea
          className="input"
          rows={3}
          defaultValue={task.description}
          placeholder="Add a description..."
          onBlur={(e) => e.target.value !== task.description && updateField('description', e.target.value)}
          style={{ marginTop: 12 }}
        />

        <div style={styles.row}>
          <div style={styles.field}>
            <label style={styles.label}>Status</label>
            <select
              className="input"
              defaultValue={task.status}
              onChange={(e) => updateField('status', e.target.value)}
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Priority</label>
            <select
              className="input"
              defaultValue={task.priority}
              onChange={(e) => updateField('priority', e.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        <div style={styles.row}>
          <div style={styles.field}>
            <label style={styles.label}>Assignee</label>
            <select
              className="input"
              defaultValue={task.assignee?._id || ''}
              onChange={(e) => updateField('assignee', e.target.value || null)}
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m._id} value={m._id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Due date</label>
            <input
              className="input"
              type="date"
              defaultValue={task.dueDate ? task.dueDate.slice(0, 10) : ''}
              onChange={(e) => updateField('dueDate', e.target.value || null)}
            />
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <label style={styles.label}>Attachments</label>
          {task.attachments?.map((a) => (
            <div key={a.key} style={styles.attachment} onClick={() => handleDownload(a.key, a.filename)}>
              📎 {a.filename}
            </div>
          ))}
          <input type="file" onChange={handleFileUpload} disabled={uploading} style={{ marginTop: 8, fontSize: 13 }} />
        </div>

        <div style={{ marginTop: 16 }}>
          <label style={styles.label}>Comments</label>
          <div style={styles.comments}>
            {task.comments?.map((c) => (
              <div key={c._id} style={styles.comment}>
                <strong>{c.author?.name || 'Unknown'}: </strong>
                <span>{c.text}</span>
              </div>
            ))}
          </div>
          <form onSubmit={handleComment} style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <input
              className="input"
              placeholder="Write a comment..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <button className="btn btn-primary" disabled={posting}>Post</button>
          </form>
        </div>

        <button className="btn btn-danger" onClick={handleDelete} style={{ marginTop: 20 }}>
          Delete Task
        </button>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
  },
  modal: { width: 520, maxHeight: '85vh', overflowY: 'auto', background: 'white' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  closeBtn: { background: 'none', border: 'none', fontSize: 18, color: '#94a3b8' },
  row: { display: 'flex', gap: 12, marginTop: 14 },
  field: { flex: 1 },
  label: { fontSize: 12, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 6 },
  attachment: { fontSize: 13, padding: '6px 0', cursor: 'pointer', color: '#4f46e5' },
  comments: { maxHeight: 150, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 },
  comment: { fontSize: 13, background: '#f8fafc', padding: '8px 10px', borderRadius: 8 },
};
