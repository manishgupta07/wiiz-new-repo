// src/components/IfElseNode.js

import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { FaTrash, FaPlay } from 'react-icons/fa'; // Import icons
import './IfElseNode.css'; 

// Add `id` to props to identify the node for actions
const IfElseNode = ({ data, id }) => {
  return (
    <div className="if-else-node">
      {/* Container for action buttons, visible on hover */}
      <div className="if-else-node-actions">
        {data.onRunNode && (
          <button 
            onClick={() => data.onRunNode(id)} 
            className="action-button" 
            title="Test Run Node"
          >
            <FaPlay />
          </button>
        )}
        <button 
          onClick={() => data.onDelete(id)} 
          className="action-button" 
          title="Delete Node"
        >
          <FaTrash />
        </button>
      </div>

      <div className="if-else-node-header">
        <div className="icon-container">{data.icon}</div>
        <div className="if-else-node-title">
            <span>{data.title || 'If/Else'}</span>
            <span className="subtitle">{data.subtitle}</span>
        </div>
      </div>

      <Handle
        type="target"
        position={Position.Left}
        id="input"
        className="handle-if-else"
        isConnectable={true}
      />

      <Handle
        type="source"
        position={Position.Right}
        id="true"
        className="handle-if-else handle-true"
        style={{ top: '35%' }}
        isConnectable={true}
      />
      <div className="handle-label handle-label-true">true</div>

      <Handle
        type="source"
        position={Position.Right}
        id="false"
        className="handle-if-else handle-false"
        style={{ top: '65%' }}
        isConnectable={true}
      />
      <div className="handle-label handle-label-false">false</div>
    </div>
  );
};

export default memo(IfElseNode);