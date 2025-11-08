// src/components/WorkflowNameEditor.js
// --- MODIFIED: Added useState, useRef, and useEffect to the import ---
import React, { useState, useRef, useEffect } from 'react';
import { FiEdit2 } from 'react-icons/fi';
import './WorkflowNameEditor.css';

const WorkflowNameEditor = ({ workflowName, onRename }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(workflowName);
  const inputRef = useRef(null);

  useEffect(() => {
    setName(workflowName);
  }, [workflowName]);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const handleBlur = () => {
    if (name.trim() && name.trim() !== workflowName) {
      onRename(name.trim());
    } else {
      setName(workflowName); // Revert if empty or unchanged
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleBlur();
    } else if (e.key === 'Escape') {
      setName(workflowName);
      setIsEditing(false);
    }
  };

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="workflow-name-input"
      />
    );
  }

  return (
    <div className="workflow-name-display" onDoubleClick={() => setIsEditing(true)} title="Double-click to rename">
      {/* --- MODIFIED: Added a class to the span for better CSS targeting --- */}
      <span className="workflow-name-text">{name || 'Untitled Workflow'}</span>
      <FiEdit2 className="edit-icon" onClick={() => setIsEditing(true)} />
    </div>
  );
};

export default WorkflowNameEditor;