import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import { WorkflowStage, Notification, ActivityLog, User } from '../types';

interface DashboardProps { user: User | null; }

const STAGE_COLORS = ['secondary','primary','info','success','warning','dark'];
const NOTIF_ICONS: Record<string,string> = { reminder:'⏰', warning:'⚠️', success:'✅', info:'ℹ️' };
const ACTION_ICONS: Record<string,string> = { CREATE_DOC:'📄', ADVANCE_STAGE:'🔄', DELETE_DOC:'🗑️', CREATE_ISO:'📐', DEFAULT:'📌' };

const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const [stages, setStages] = useState<WorkflowStage[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [stagesRes, notifRes, actRes] = await Promise.all([
        api.get('/stages/summary'),
        api.get('/notifications'),
        api.get('/activity'),
      ]);
      setStages(stagesRes.data.data);
      setNotifications(notifRes.data.data);
      setActivity(actRes.data.data);
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const markRead = async (id: number) => {
    await api.put(`/notifications/${id}/read`);
    setNotifications(n => n.map(x => x.NotificationID === id ? { ...x, IsRead: true } : x));
  };

  const markAllRead = async () => {
    await api.put('/notifications/read-all');
    setNotifications(n => n.map(x => ({ ...x, IsRead: true })));
  };

  const totalDocs = stages.reduce((s, st) => s + (st.DocumentCount || 0), 0);
  const totalIsos = stages.reduce((s, st) => s + (st.IsometricCount || 0), 0);
  const unread = notifications.filter(n => !n.IsRead).length;

  const formatTime = (d: string) => {
    const diff = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
    return new Date(d).toLocaleDateString();
  };

  return (
    <div className="p-4" style={{ background: '#f8f9fa', minHeight: '100vh' }}>

      {/* Header with live clock */}
      <div className="d-flex justify-content-between align-items-start mb-4">
        <div>
          <h4 className="fw-bold mb-0">Welcome back, {user?.FullName} 👋</h4>
          <p className="text-muted mb-0 small">Project Engineering Dashboard — {user?.RoleName}</p>
        </div>
        <div className="text-end">
          <div className="fw-bold" style={{ fontSize: 22, fontVariantNumeric: 'tabular-nums' }}>
            {now.toLocaleTimeString()}
          </div>
          <div className="text-muted small">{now.toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Total Documents', value: totalDocs, color: 'primary', icon: '📄' },
          { label: 'Total Isometrics', value: totalIsos, color: 'success', icon: '📐' },
          { label: 'Active Stages', value: stages.length, color: 'warning', icon: '🔄' },
          { label: 'Notifications', value: unread, color: 'danger', icon: '🔔' },
        ].map(({ label, value, color, icon }) => (
          <div key={label} className="col-md-3 col-sm-6">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex align-items-center gap-3">
                <div className={`rounded-circle bg-${color} bg-opacity-10 d-flex align-items-center justify-content-center`}
                  style={{ width: 50, height: 50, fontSize: 22, flexShrink: 0 }}>{icon}</div>
                <div>
                  <div className="text-muted small">{label}</div>
                  <div className={`fw-bold text-${color}`} style={{ fontSize: 28 }}>{value}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Power BI Visualization */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-header bg-white border-bottom d-flex justify-content-between align-items-center">
          <h6 className="mb-0 fw-semibold">📊 Project Analytics</h6>
          <small className="text-muted">Power BI Integration</small>
        </div>
        <div className="card-body p-0">
          {/* 
            TO CONNECT REAL POWER BI:
            Replace the div below with:
            <iframe
              title="Power BI Report"
              width="100%" height="450"
              src="YOUR_POWER_BI_EMBED_URL"
              frameBorder="0" allowFullScreen
            />
          */}
          <div style={{ background: 'linear-gradient(135deg,#1a1a2e,#16213e,#0f3460)', borderRadius: '0 0 8px 8px', padding: '2rem' }}>
            <div className="text-center text-white mb-4">
              <div style={{ fontSize: 13, opacity: 0.6, letterSpacing: 2 }}>POWER BI VISUALIZATION</div>
            </div>
            {/* Mock bar chart */}
            <div className="d-flex align-items-end justify-content-center gap-3 mb-4" style={{ height: 160 }}>
              {stages.map((stage, idx) => {
                const total = (stage.DocumentCount || 0) + (stage.IsometricCount || 0);
                const maxTotal = Math.max(...stages.map(s => (s.DocumentCount||0)+(s.IsometricCount||0)), 1);
                const pct = Math.round((total / maxTotal) * 140);
                const colors = ['#4361ee','#3a86ff','#48cae4','#06d6a0','#ffd166','#ef476f'];
                return (
                  <div key={stage.StageID} className="d-flex flex-column align-items-center gap-1">
                    <div className="text-white small fw-bold">{total}</div>
                    <div style={{ width: 36, height: pct || 4, background: colors[idx % colors.length], borderRadius: '4px 4px 0 0', transition: 'height 0.5s ease' }} />
                    <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 10, textAlign: 'center', maxWidth: 60 }}>{stage.StageName}</div>
                  </div>
                );
              })}
            </div>
            {/* Stage progress bar */}
            <div className="d-flex gap-1 mb-2">
              {stages.map((stage, idx) => {
                const total = (stage.DocumentCount||0)+(stage.IsometricCount||0);
                const grand = totalDocs + totalIsos || 1;
                const pct = (total / grand) * 100;
                const colors = ['#4361ee','#3a86ff','#48cae4','#06d6a0','#ffd166','#ef476f'];
                return <div key={stage.StageID} style={{ flex: 1, height: 8, background: colors[idx%colors.length], borderRadius: 4, opacity: pct > 0 ? 1 : 0.2 }} title={`${stage.StageName}: ${total}`} />;
              })}
            </div>
            <div className="text-center" style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11 }}>
              Replace this section with your Power BI embed URL in Dashboard.tsx
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {/* Notifications */}
        <div className="col-md-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white border-bottom d-flex justify-content-between align-items-center">
              <h6 className="mb-0 fw-semibold">
                🔔 Notifications
                {unread > 0 && <span className="badge bg-danger ms-2 rounded-pill">{unread}</span>}
              </h6>
              {unread > 0 && (
                <button className="btn btn-sm btn-link text-muted p-0" onClick={markAllRead}>Mark all read</button>
              )}
            </div>
            <div className="card-body p-0" style={{ maxHeight: 320, overflowY: 'auto' }}>
              {loading ? (
                <div className="p-3 text-center text-muted small">Loading...</div>
              ) : notifications.length === 0 ? (
                <div className="p-3 text-center text-muted small">No notifications</div>
              ) : notifications.map(n => (
                <div key={n.NotificationID}
                  className={`d-flex gap-3 p-3 border-bottom ${!n.IsRead ? 'bg-warning bg-opacity-10' : ''}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => !n.IsRead && markRead(n.NotificationID)}>
                  <div style={{ fontSize: 20, flexShrink: 0 }}>{NOTIF_ICONS[n.Type] || 'ℹ️'}</div>
                  <div style={{ flex: 1 }}>
                    <div className="fw-semibold" style={{ fontSize: 13 }}>{n.Title}</div>
                    <div className="text-muted" style={{ fontSize: 12 }}>{n.Message}</div>
                    <div className="text-muted" style={{ fontSize: 11 }}>{formatTime(n.CreatedAt)}</div>
                    {n.ReminderAt && <div className="text-warning small">⏰ Reminder: {new Date(n.ReminderAt).toLocaleString()}</div>}
                  </div>
                  {!n.IsRead && <div className="rounded-circle bg-primary" style={{ width: 8, height: 8, flexShrink: 0, marginTop: 4 }} />}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="col-md-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white border-bottom">
              <h6 className="mb-0 fw-semibold">🕐 Recent Activity</h6>
            </div>
            <div className="card-body p-0" style={{ maxHeight: 320, overflowY: 'auto' }}>
              {loading ? (
                <div className="p-3 text-center text-muted small">Loading...</div>
              ) : activity.length === 0 ? (
                <div className="p-3 text-center text-muted small">No activity yet</div>
              ) : activity.map(log => (
                <div key={log.LogID} className="d-flex gap-3 p-3 border-bottom">
                  <div style={{ fontSize: 18, flexShrink: 0 }}>{ACTION_ICONS[log.Action] || ACTION_ICONS.DEFAULT}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13 }}>{log.Description}</div>
                    <div className="d-flex gap-2 mt-1">
                      <span className="text-muted" style={{ fontSize: 11 }}>👤 {log.UserName || 'System'}</span>
                      <span className="text-muted" style={{ fontSize: 11 }}>· {formatTime(log.CreatedAt)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Stage breakdown table */}
      <div className="card border-0 shadow-sm mt-4">
        <div className="card-header bg-white border-bottom">
          <h6 className="mb-0 fw-semibold">📋 Stage Status Overview</h6>
        </div>
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr><th>Stage</th><th>Documents</th><th>Isometrics</th><th>Total</th><th>Progress</th></tr>
            </thead>
            <tbody>
              {stages.map((stage, idx) => {
                const total = (stage.DocumentCount||0) + (stage.IsometricCount||0);
                const grand = totalDocs + totalIsos || 1;
                const pct = Math.round((total/grand)*100);
                return (
                  <tr key={stage.StageID}>
                    <td><span className={`badge bg-${STAGE_COLORS[idx%STAGE_COLORS.length]}`}>{stage.StageName}</span></td>
                    <td>{stage.DocumentCount||0}</td>
                    <td>{stage.IsometricCount||0}</td>
                    <td className="fw-semibold">{total}</td>
                    <td style={{ minWidth: 140 }}>
                      <div className="progress mb-0" style={{ height: 8 }}>
                        <div className={`progress-bar bg-${STAGE_COLORS[idx%STAGE_COLORS.length]}`} style={{ width: `${pct}%` }} />
                      </div>
                      <small className="text-muted">{pct}%</small>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
