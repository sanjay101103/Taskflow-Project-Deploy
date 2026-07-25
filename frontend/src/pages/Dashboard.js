import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../services/api';

export default function Dashboard() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/projects');
      setProjects(data.projects);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/projects', { name, description });
      setShowModal(false);
      setName('');
      setDescription('');
      fetchProjects();
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="container" style={{ paddingTop: 32, paddingBottom: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h1 style={{ fontSize: 24 }}>Your Projects</h1>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Project</button>
        </div>

        {loading ? (
          <p style={{ color: '#64748b' }}>Loading projects...</p>
        ) : projects.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <p style={{ color: '#64748b' }}>No projects yet. Create your first one to get started.</p>
          </div>
        ) : (
          <div style={styles.grid}>
            {projects.map((p) => (
              <Link key={p._id} to={`/projects/${p._id}`} style={{ textDecoration: 'none' }}>
                <div className="card" style={styles.projectCard}>
                  <div style={{ ...styles.colorBar, background: p.color }} />
                  <h3 style={{ marginBottom: 6 }}>{p.name}</h3>
                  <p style={{ color: '#64748b', fontSize: 13, marginBottom: 12 }}>
                    {p.description || 'No description'}
                  </p>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>{p.members.length} member(s)</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div style={styles.overlay} onClick={() => setShowModal(false)}>
          <div className="card" style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: 16 }}>Create New Project</h2>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                className="input"
                placeholder="Project name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <textarea
                className="input"
                placeholder="Description (optional)"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 },
  projectCard: { cursor: 'pointer', transition: 'transform 0.15s', position: 'relative', overflow: 'hidden' },
  colorBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 4 },
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.4)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  modal: { width: 400, background: 'white' },
};
