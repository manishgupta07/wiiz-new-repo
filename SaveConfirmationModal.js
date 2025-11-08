// src/components/SaveConfirmationModal.js
import React from 'react';
import { FiX } from 'react-icons/fi';
import './Manage_Workflows.css'; // Re-use the same modal styles

const SaveConfirmationModal = ({ isOpen, onClose, onOverwrite, onSaveAsNew }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '450px' }}>
        <div className="modal-header">
          <h2>Workflow Already Saved</h2>
          <button onClick={onClose} className="modal-close-btn"><FiX /></button>
        </div>
        <div className="modal-body">
          <p style={{ margin: '0 0 24px 0', color: '#6d6d6dff' }}>
            This workflow already exists. What would you like to do?
          </p>
          <div className="save-modal-actions">
            <button className="modal-action-btn" onClick={onOverwrite}>Overwrite Existing</button>
            <button className="modal-action-btn" onClick={onSaveAsNew}>Save as a New Workflow</button>
            <button className="modal-action-btn secondary" onClick={onClose}>Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SaveConfirmationModal;