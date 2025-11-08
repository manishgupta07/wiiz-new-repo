// Create a new file: src/pages/MilvusCustomNode.js

import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { FaTrash, FaPlay } from 'react-icons/fa';
import './CustomNode.css';

const MilvusCustomNode = ({ data, isConnectable, id }) => {
  return (
    <div className="custom-node" style={{ borderTop: `5px solid ${data.color}` }}>
      <div className="node-header">
        <div className="node-icon-title">
          {data.icon}
          <div className="node-title-subtitle">
            <span className="title">{data.title || 'Milvus'}</span>
            <span className="subtitle">{data.subtitle}</span>
          </div>
        </div>
        <div className="node-actions">
          {data.onRunNode && (
            <button onClick={() => data.onRunNode && data.onRunNode(id)} className="action-button" title="Test Run Node"><FaPlay /></button>
          )}
          <button onClick={() => data.onDelete(id)} className="action-button" title="Delete Node"><FaTrash /></button>
        </div>
      </div>
      
      <Handle
        type="target"
        position={Position.Left}
        id="input"
        className="handle-default"
        isConnectable={isConnectable}
      />

      <Handle
        type="source"
        position={Position.Right}
        id="output"
        className="handle-default"
        isConnectable={isConnectable}
      />

      <Handle
        type="target"
        position={Position.Bottom}
        id="embedding_tool"
        className="handle-default handle-bottom"
        isConnectable={isConnectable}
      />
      <div className="handle-label handle-label-bottom">Embedding</div>
      
      {data.isDebugMode && (
        <div className="debug-mode-indicator">DEBUG</div>
      )}
    </div>
  );
};

export default memo(MilvusCustomNode);