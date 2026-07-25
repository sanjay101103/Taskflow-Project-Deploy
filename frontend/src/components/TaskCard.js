import React from 'react';

const priorityColors = { low: '#22c55e', medium: '#f59e0b', high: '#ef4444' };

export default function TaskCard({ task, onClick, onDragStart }) {
  return (
    <div
      className="card"
      draggable
      onDragStart={(e) => onDragStart(e, task)}
      onClick={() => onClick(task)}
      style={styles.card}
    >
      <div style={styles.header}>
        <span style={{ ...styles.priority, background: priorityColors[task.priority] }}>
          {task.priority}
        </span>
        {task.attachments?.length > 0 && <span style={styles.badge}>📎 {task.attachments.length}</span>}
      </div>
      <h4 style={styles.title}>{task.title}</h4>
      {task.dueDate && (
        <div style={styles.due}>Due {new Date(task.dueDate).toLocaleDateString()}</div>
      )}
      <div style={styles.footer}>
        {task.assignee ? (
          <div style={styles.assignee(task.assignee.avatarColor)}>
            {task.assignee.name.charAt(0).toUpperCase()}
          </div>
        ) : (
          <span style={{ fontSize: 11, color: '#94a3b8' }}>Unassigned</span>
        )}
        {task.comments?.length > 0 && (
          <span style={{ fontSize: 11, color: '#94a3b8' }}>💬 {task.comments.length}</span>
        )}
      </div>
    </div>
  );
}

const styles = {
  card: { cursor: 'grab', marginBottom: 10, padding: 14 },
  header: { display: 'flex', justifyContent: 'space-between', marginBottom: 8 },
  priority: {
    fontSize: 10,
    fontWeight: 700,
    color: 'white',
    padding: '2px 8px',
    borderRadius: 20,
    textTransform: 'uppercase',
  },
  badge: { fontSize: 11, color: '#64748b' },
  title: { fontSize: 14, marginBottom: 8, lineHeight: 1.4 },
  due: { fontSize: 11, color: '#94a3b8', marginBottom: 8 },
  footer: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  assignee: (color) => ({
    width: 22,
    height: 22,
    borderRadius: '50%',
    background: color || '#4f46e5',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 10,
    fontWeight: 700,
  }),
};
