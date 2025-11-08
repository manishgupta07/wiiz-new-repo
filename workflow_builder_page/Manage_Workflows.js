import React, { useState } from 'react';
import { FaFolderOpen, FaTrash } from 'react-icons/fa';
import { FiX } from 'react-icons/fi'; // Corrected icon import
import './Manage_Workflows.css';

const Manage_Workflows = ({
  isOpen,
  onClose,
  workflows,
  templates, // New prop for template data
  onLoad,
  onDelete,
  currentPage,
  totalPages,
  onPageChange
}) => {
  const [activeTab, setActiveTab] = useState('user'); // 'user' or 'template'

  if (!isOpen) return null;

  // Reusable function to render a list of items (workflows or templates)
  const renderList = (items, isTemplate = false) => {
    if (!items || items.length === 0) {
      return (
        <p className="no-workflows-message">
          No saved {isTemplate ? 'templates' : 'workflows'} found.
        </p>
      );
    }
    return (
      <ul className="workflow-list">
        {items.map((wf) => (
          <li key={wf.workflow_id} className="workflow-item">
            <div className="workflow-info">
              <span className="workflow-name">{wf.workflow_name}</span>
              <span className="workflow-date">
                Last updated: {new Date(wf.update_datetime).toLocaleString()}
              </span>
            </div>
            <div className="workflow-actions">
              <button
                onClick={() => onLoad(wf.workflow_id)}
                className="action-btn load-btn"
                title="Load"
              >
                <FaFolderOpen />
              </button>
              <button
                onClick={() => onDelete(wf.workflow_id, wf.workflow_name)}
                className="action-btn delete-btn"
                title="Delete"
              >
                <FaTrash />
              </button>
            </div>
          </li>
        ))}
      </ul>
    );
  };


  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Manage Workflows</h2>
          <button onClick={onClose} className="modal-close-btn">
            <FiX size={24} />
          </button>
        </div>

        <div className="modal-tabs">
          <button
            className={`tab-btn ${activeTab === 'user' ? 'active' : ''}`}
            onClick={() => setActiveTab('user')}
          >
            My Workflows
          </button>
          <button
            className={`tab-btn ${activeTab === 'template' ? 'active' : ''}`}
            onClick={() => setActiveTab('template')}
          >
            Templates
          </button>
        </div>

        <div className="modal-body">
          {activeTab === 'user'
            ? renderList(workflows, false)
            : renderList(templates, true)}
        </div>

        {/* Pagination is only shown for user workflows */}
        {activeTab === 'user' && totalPages > 1 && (
          <div className="modal-footer">
            <div className="pagination-controls">
                <button
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage <= 1}
                className="pagination-button"
                >
                &laquo; Previous
                </button>
                <span className="pagination-info">
                Page {currentPage} of {totalPages}
                </span>
                <button
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage >= totalPages}
                className="pagination-button"
                >
                Next &raquo;
                </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Manage_Workflows;