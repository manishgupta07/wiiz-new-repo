// src/pages/ManageScheduledWorkflows.js
import React, { useState, useEffect } from 'react';
import { FaPlay, FaStop, FaTrash, FaEye, FaInfoCircle } from 'react-icons/fa';
import { FiX, FiLoader } from 'react-icons/fi';
import * as apiService from './services/apiService';
import './ManageScheduledWorkflows.css';

// Component for displaying execution logs
const ScheduleLogsModal = ({ isOpen, onClose, schedule, workflowName }) => {
    // ... (This component remains unchanged from the previous step)
};

// New component for displaying schedule details
const ScheduleDetailsModal = ({ isOpen, onClose, schedule: initialSchedule, workflowName }) => {
    const [details, setDetails] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (isOpen && initialSchedule) {
            const fetchDetails = async () => {
                setIsLoading(true);
                setError(null);
                try {
                    const response = await apiService.getScheduleDetails(initialSchedule.workflow_id);
                    if (response.success) {
                        setDetails(response.data);
                    } else {
                        throw new Error(response.message || "Failed to fetch schedule details.");
                    }
                } catch (err) {
                    setError(err.message);
                } finally {
                    setIsLoading(false);
                }
            };
            fetchDetails();
        }
    }, [isOpen, initialSchedule]);

    const formatTime = (timeObj) => {
        if (!timeObj) return 'N/A';
        const hour = String(timeObj.hour).padStart(2, '0');
        const minute = String(timeObj.minute).padStart(2, '0');
        const second = String(timeObj.second).padStart(2, '0');
        return `${hour}:${minute}:${second}`;
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content medium" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Details for "{workflowName}"</h2>
                    <button onClick={onClose} className="modal-close-btn"><FiX size={24} /></button>
                </div>
                <div className="modal-body">
                    {isLoading ? (
                        <div className="loading-state"><FiLoader className="spinner" /> Loading details...</div>
                    ) : error ? (
                        <div className="error-state">{error}</div>
                    ) : !details ? (
                         <p className="no-workflows-message">No details found.</p>
                    ) : (
                        <div className="details-grid">
                            <div className="details-section">
                                <h3>Configuration</h3>
                                <dl>
                                    <dt>Schedule ID</dt><dd>{details.schedule.schedule_id}</dd>
                                    <dt>Workflow ID</dt><dd>{details.schedule.workflow_id}</dd>
                                    <dt>Schedule Type</dt><dd className="capitalize">{details.schedule.schedule_type}</dd>
                                    <dt>Trigger Times</dt><dd>{details.schedule.trigger_times.map(formatTime).join(', ')}</dd>
                                    <dt>Timezone</dt><dd>{details.schedule.timezone}</dd>
                                    <dt>Max Runs</dt><dd>{details.schedule.max_runs ?? 'Unlimited'}</dd>
                                    <dt>Created At</dt><dd>{new Date(details.schedule.created_at).toLocaleString()}</dd>
                                    <dt>Next Run</dt><dd>{new Date(details.schedule.next_run).toLocaleString()}</dd>
                                </dl>
                            </div>
                             <div className="details-section">
                                <h3>Statistics</h3>
                                <dl>
                                    <dt>Total Executions</dt><dd>{details.stats.total_executions}</dd>
                                    <dt>Successful Runs</dt><dd>{details.stats.successful}</dd>
                                    <dt>Failed Runs</dt><dd>{details.stats.failed}</dd>
                                    <dt>Last Execution</dt><dd>{details.stats.last_execution ? new Date(details.stats.last_execution).toLocaleString() : 'N/A'}</dd>
                                </dl>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const ManageScheduledWorkflows = ({ isOpen, onClose, user }) => {
  const [schedules, setSchedules] = useState([]);
  const [workflowNameMap, setWorkflowNameMap] = useState(new Map());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null); // --- MODIFICATION START: New state for delete
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);
  const [selectedScheduleForLogs, setSelectedScheduleForLogs] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedScheduleForDetails, setSelectedScheduleForDetails] = useState(null);

   useEffect(() => {
    if (isOpen && user) {
      const fetchData = async () => {
        setIsLoading(true);
        setError(null);
        try {
          const teamIdToSend = user.role === 'admin' ? null : user.team_id;

          const [schedulesResponse, workflowsResponse] = await Promise.all([
            apiService.listSchedules(),
            apiService.listWorkflows(user.org_id, teamIdToSend, 1, 9999) 
          ]);

          if (schedulesResponse.success) {
            const sortedSchedules = (schedulesResponse.data || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            setSchedules(sortedSchedules);
          } else {
            throw new Error(schedulesResponse.message || "Failed to fetch schedules.");
          }
          
          if (workflowsResponse.data) {
            const map = new Map();
            workflowsResponse.data.forEach(wf => map.set(wf.workflow_id, wf.workflow_name));
            setWorkflowNameMap(map);
          }

        } catch (err) {
          setError(err.message);
          console.error("Error fetching schedules data:", err);
        } finally {
          setIsLoading(false);
        }
      };
      fetchData();
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleToggleActive = async (schedule) => {
    setTogglingId(schedule.schedule_id);
    try {
      const newStatus = !schedule.is_active;
      await apiService.toggleScheduleActive(schedule.workflow_id, newStatus);
      setSchedules(prevSchedules =>
        prevSchedules.map(s =>
          s.schedule_id === schedule.schedule_id ? { ...s, is_active: newStatus ? 1 : 0 } : s
        )
      );
    } catch (err) {
      alert(`Failed to toggle schedule status: ${err.message}`);
    } finally {
      setTogglingId(null);
    }
  };

  // --- MODIFICATION START: Updated delete handler ---
  const handleDeleteSchedule = async (schedule) => {
    const workflowName = workflowNameMap.get(schedule.workflow_id) || `ID: ${schedule.workflow_id.substring(0,8)}`;
    if (!window.confirm(`Are you sure you want to delete the schedule for "${workflowName}"? This action cannot be undone.`)) {
        return;
    }

    setDeletingId(schedule.schedule_id);
    try {
      // The API endpoint uses the workflow_id to identify the schedule to delete
      await apiService.deleteSchedule(schedule.workflow_id);
      // On success, filter the deleted schedule out of the local state
      setSchedules(prevSchedules =>
        prevSchedules.filter(s => s.schedule_id !== schedule.schedule_id)
      );
      alert('Schedule deleted successfully.');
    } catch (err) {
      alert(`Failed to delete schedule: ${err.message}`);
      console.error("Delete schedule error:", err);
    } finally {
      setDeletingId(null);
    }
  };
  // --- MODIFICATION END ---

  const handleOpenLogsModal = (schedule) => {
    setSelectedScheduleForLogs(schedule);
    setIsLogsModalOpen(true);
  };
  
  const handleOpenDetailsModal = (schedule) => {
    setSelectedScheduleForDetails(schedule);
    setIsDetailsModalOpen(true);
  };

  const formatTime = (timeObj) => {
    if (!timeObj) return '';
    const hour = String(timeObj.hour).padStart(2, '0');
    const minute = String(timeObj.minute).padStart(2, '0');
    return `${hour}:${minute}`;
  };

  return (
    <>
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content large" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h2>Manage Scheduled Workflows</h2>
            <button onClick={onClose} className="modal-close-btn"><FiX size={24} /></button>
          </div>
          <div className="modal-body">
            {isLoading ? (
              <div className="loading-state"><FiLoader className="spinner" /> <p>Loading Schedules...</p></div>
            ) : error ? (
              <div className="error-state">{error}</div>
            ) : schedules.length === 0 ? (
              <p className="no-workflows-message">No scheduled workflows found.</p>
            ) : (
              <div className="table-container">
                <table className="schedules-table">
                  <thead>
                    <tr>
                      <th>Workflow Name</th>
                      <th>Status</th>
                      <th>Schedule Type</th>
                      <th>Trigger Time(s)</th>
                      <th>Timezone</th>
                      <th>Next Run</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedules.map(schedule => (
                      <tr key={schedule.schedule_id}>
                        <td title={`Workflow ID: ${schedule.workflow_id}`}>
                          {workflowNameMap.get(schedule.workflow_id) || `Unknown (${schedule.workflow_id.substring(0, 8)}...)`}
                        </td>
                        <td>
                          <span className={`status-pill ${schedule.is_active ? 'active' : 'inactive'}`}>{schedule.is_active ? 'Active' : 'Inactive'}</span>
                        </td>
                        <td className="capitalize">{schedule.schedule_type}</td>
                        <td>{schedule.trigger_times.map(formatTime).join(', ')}</td>
                        <td>{schedule.timezone}</td>
                        <td>{new Date(schedule.next_run).toLocaleString()}</td>
                        <td className="schedule-actions">
                           {/* --- MODIFICATION START: Update disabled state for toggle button --- */}
                          <button onClick={() => handleToggleActive(schedule)} className="action-btn toggle-btn" title={schedule.is_active ? 'Pause Schedule' : 'Resume Schedule'} disabled={togglingId === schedule.schedule_id || deletingId === schedule.schedule_id}>
                            {togglingId === schedule.schedule_id ? <FiLoader className="spinner" /> : schedule.is_active ? <FaStop /> : <FaPlay />}
                          </button>
                          {/* --- MODIFICATION END --- */}
                          <button onClick={() => handleOpenDetailsModal(schedule)} className="action-btn details-btn" title="View Details"><FaInfoCircle /></button>
                          {/* <button onClick={() => handleOpenLogsModal(schedule)} className="action-btn logs-btn" title="View Logs"><FaEye /></button> */}
                          {/* --- MODIFICATION START: Update delete button logic --- */}
                          <button onClick={() => handleDeleteSchedule(schedule)} className="action-btn delete-btn" title="Delete Schedule" disabled={deletingId === schedule.schedule_id || togglingId === schedule.schedule_id}>
                            {deletingId === schedule.schedule_id ? <FiLoader className="spinner" /> : <FaTrash />}
                          </button>
                          {/* --- MODIFICATION END --- */}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
      <ScheduleLogsModal isOpen={isLogsModalOpen} onClose={() => setIsLogsModalOpen(false)} schedule={selectedScheduleForLogs} workflowName={selectedScheduleForLogs ? workflowNameMap.get(selectedScheduleForLogs.workflow_id) || 'Unknown' : ''}/>
      <ScheduleDetailsModal isOpen={isDetailsModalOpen} onClose={() => setIsDetailsModalOpen(false)} schedule={selectedScheduleForDetails} workflowName={selectedScheduleForDetails ? workflowNameMap.get(selectedScheduleForDetails.workflow_id) || 'Unknown' : ''} />
    </>
  );
};

export default ManageScheduledWorkflows;