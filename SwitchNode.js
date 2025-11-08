// src/components/SwitchNode.js

import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { FiPlus } from 'react-icons/fi';
// --- MODIFICATION: Import FaPlay and FaTrash ---
import { FaTrash, FaPlay } from 'react-icons/fa';
import './SwitchNode.css';

// --- MODIFICATION: Add `id` to the props ---
const SwitchNode = ({ data, id }) => {
  const cases = data.config?.cases || [];

  const handleAddClick = (e) => {
    e.stopPropagation();
    if (data.onAddCase) {
      data.onAddCase();
    }
  };

  return (
    // --- MODIFICATION: The main class is now 'custom-node' for consistent styling ---
    <div className="custom-node react-flow__node-switch-new">
      {/* --- MODIFICATION START: Added the entire node header section --- */}
      <div className="node-header">
        <div className="node-icon-title">
          {data.icon}
          <div className="node-title-subtitle">
            <span className="title">{data.title}</span>
            <span className="subtitle">{data.subtitle}</span>
          </div>
        </div>
        <div className="node-actions">
          {data.onRunNode && (
            <button onClick={() => data.onRunNode && data.onRunNode(id)} className="action-button" title="Test Run Node">
              <FaPlay />
            </button>
          )}
          <button onClick={() => data.onDelete(id)} className="action-button" title="Delete Node">
            <FaTrash />
          </button>
        </div>
      </div>
      {/* --- MODIFICATION END --- */}
      
      <Handle type="target" position={Position.Left} className="switch-node-handle target" />
      
      {/* --- MODIFICATION: Wrapped original content in a div for better layout control --- */}
      <div className="switch-node-body">
        <div className="node-content">
          <div className="node-label">
            <div className="node-subtitle" style={{textAlign: 'center', marginBottom: '8px'}}>mode: Rules</div>
          </div>
        </div>

        <div className="node-outputs">
          {cases.map((_, index) => (
            <div className="output-row" key={`case-${index}`}>
              <div className="output-label">{index}</div>
              <div className="output-line"></div>
              <Handle type="source" position={Position.Right} id={`case_${index}`} className="switch-node-handle source" />
            </div>
          ))}
          <div className="output-row add-row">
              <div className="output-label"></div>
              <div className="output-line"></div>
              <button className="add-case-button" onClick={handleAddClick} title="Add New Case">
                  <FiPlus />
              </button>
          </div>
          <div className="output-row default-row">
              <div className="output-label">D</div>
               <div className="output-line"></div>
              <Handle type="source" position={Position.Right} id="default" className="switch-node-handle source" />
          </div>
        </div>
      </div>

      {/* --- MODIFICATION: Added debug mode indicator --- */}
      {data.isDebugMode && (
        <div className="debug-mode-indicator">DEBUG</div>
      )}
    </div>
  );
};

export default memo(SwitchNode);