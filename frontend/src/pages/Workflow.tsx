import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { WorkflowStage } from '../types';

const STAGE_COLORS = ['secondary', 'primary', 'info', 'success', 'warning', 'dark'];

interface StageSummary extends WorkflowStage {
  DocumentCount: number;
  IsometricCount: number;
}

const Workflow: React.FC = () => {
  const [stages, setStages] = useState<StageSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/stages/summary')
      .then(res => setStages(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const totalItems = stages.reduce((s, st) => s + st.DocumentCount + st.IsometricCount, 0);

  if (loading) return <div className="p-4 text-muted">Loading workflow...</div>;

  return (
    <div className="p-4">
      <h4 className="fw-bold mb-1">Workflow Tracker</h4>
      <p className="text-muted mb-4">Stage-based progress across all documents and isometrics</p>

      {/* Pipeline visual */}
      <div className="card border-0 shadow-sm mb-4 p-3">
        <div className="d-flex align-items-center gap-0 overflow-auto">
          {stages.map((stage, idx) => {
            const count = stage.DocumentCount + stage.IsometricCount;
            const pct = totalItems ? Math.round((count / totalItems) * 100) : 0;
            const color = STAGE_COLORS[idx % STAGE_COLORS.length];
            const isLast = idx === stages.length - 1;
            return (
              <React.Fragment key={stage.StageID}>
                <div className="text-center" style={{ minWidth: 100 }}>
                  <div
                    className={`rounded-circle d-flex align-items-center justify-content-center mx-auto mb-1 bg-${color} text-white fw-bold`}
                    style={{ width: 48, height: 48, fontSize: 14 }}
                  >
                    {count}
                  </div>
                  <div className="small fw-semibold" style={{ fontSize: 11 }}>{stage.StageName}</div>
                  <div className="text-muted" style={{ fontSize: 10 }}>{pct}%</div>
                </div>
                {!isLast && (
                  <div className="flex-grow-1 border-top border-2 border-secondary mx-1" style={{ minWidth: 20 }} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Stage cards */}
      <div className="row g-3">
        {stages.map((stage, idx) => {
          const color = STAGE_COLORS[idx % STAGE_COLORS.length];
          const total = stage.DocumentCount + stage.IsometricCount;
          const pct = totalItems ? Math.round((total / totalItems) * 100) : 0;
          return (
            <div key={stage.StageID} className="col-md-4">
              <div className="card border-0 shadow-sm h-100">
                <div className={`card-header bg-${color} text-white border-0`}>
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-semibold">{stage.StageName}</span>
                    <span className="badge bg-white text-dark">{total}</span>
                  </div>
                </div>
                <div className="card-body">
                  <p className="text-muted small mb-3">{stage.Description}</p>

                  <div className="mb-2">
                    <div className="d-flex justify-content-between mb-1">
                      <small className="text-muted">Documents</small>
                      <small className="fw-semibold">{stage.DocumentCount}</small>
                    </div>
                    <div className="progress" style={{ height: 6 }}>
                      <div
                        className={`progress-bar bg-${color}`}
                        style={{ width: `${stage.DocumentCount / (stage.DocumentCount + stage.IsometricCount || 1) * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <div className="d-flex justify-content-between mb-1">
                      <small className="text-muted">Isometrics</small>
                      <small className="fw-semibold">{stage.IsometricCount}</small>
                    </div>
                    <div className="progress" style={{ height: 6 }}>
                      <div
                        className={`progress-bar bg-${color}`}
                        style={{ width: `${stage.IsometricCount / (stage.DocumentCount + stage.IsometricCount || 1) * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className="border-top pt-2">
                    <div className="d-flex justify-content-between">
                      <small className="text-muted">Share of total pipeline</small>
                      <small className="fw-semibold">{pct}%</small>
                    </div>
                    <div className="progress mt-1" style={{ height: 8 }}>
                      <div
                        className={`progress-bar bg-${color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="card-footer bg-white border-top d-flex align-items-center gap-2">
                  <span className="badge border text-muted" style={{ fontSize: 10 }}>
                    Step {stage.StageOrder} of {stages.length}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Workflow;
