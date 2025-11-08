// src/pages/CustomNode.js

import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { FaTrash, FaPlay } from 'react-icons/fa';
import './CustomNode.css';
 
const CustomNode = ({ data, type, isConnectable, id }) => {
  // Special rendering for the AI Agent Node


   // --- START: ADD THIS ENTIRE BLOCK OF CODE ---
  const isEmbeddingNode = ['openAiEmbeddingNode', 'bytePlusEmbeddingNode', 'embeddingNode'].includes(type);

  if (isEmbeddingNode) {
    return (
      <div className="custom-node">
        {/* Single SOURCE handle at the top for embedding nodes */}
        <Handle
          type="source"
          position={Position.Top}
          isConnectable={isConnectable}
          className="handle-tool-top"
        />
        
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
              <button onClick={() => data.onRunNode && data.onRunNode(id)} className="action-button" title="Test Run Node"><FaPlay /></button>
            )}
            <button onClick={() => data.onDelete(id)} className="action-button" title="Delete Node"><FaTrash /></button>
          </div>
        </div>
        {data.isDebugMode && (
          <div className="debug-mode-indicator">DEBUG</div>
        )}
      </div>
    );
  }
  // --- END: ADD THIS BLOCK OF CODE ---
  if (type === 'aiAgentNode') {
    return (
      <div className="custom-node ai-agent-node" style={{ borderTop: `5px solid ${data.color}` }}>
        <div className="node-header">
          <div className="node-icon-title">
            {data.icon}
            <div className="node-title-subtitle">
              <span className="title">{data.title || 'AI Agent'}</span>
              <span className="subtitle">{data.subtitle}</span>
            </div>
          </div>
          <div className="node-actions">
            {/* The onRunNode button is now always rendered, but its visibility is controlled by CSS */}
            {data.onRunNode && (
              <button onClick={() => data.onRunNode && data.onRunNode(id)} className="action-button" title="Test Run Node"><FaPlay /></button>
            )}
            <button onClick={() => data.onDelete(id)} className="action-button" title="Delete Node"><FaTrash /></button>
          </div>
        </div>
        
        {/* Input Handle */}
        <Handle
          type="target"
          position={Position.Left}
          id="input"
          className="handle-ai-agent handle-left"
          isConnectable={isConnectable}
        />
        <div className="handle-label handle-label-left">Input</div>

        {/* Output Handle */}
        <Handle
          type="source"
          position={Position.Right}
          id="output"
          className="handle-ai-agent handle-right"
          isConnectable={isConnectable}
        />
        <div className="handle-label handle-label-right">Output</div>

        {/* Tools Handle */}
        <Handle
          type="target"
          position={Position.Bottom}
          id="tools"
          className="handle-ai-agent handle-bottom"
          isConnectable={isConnectable}
        />
        <div className="handle-label handle-label-bottom">Tools</div>
        
        {data.isDebugMode && (
          <div className="debug-mode-indicator">DEBUG</div>
        )}
      </div>
    );
  }
  else if (type === 'aiAgentToolNode') {
    return (
      <div className="custom-node ai-agent-node" style={{ borderTop: `5px solid ${data.color}` }}>
        <div className="node-header">
          <div className="node-icon-title">
            {data.icon}
            <div className="node-title-subtitle">
              <span className="title">{data.title || 'AI Agent Tool'}</span>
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
        
        {/* Handle to connect TO a parent agent */}
        <Handle
          type="source"
          position={Position.Top}
          id="output"
          className="handle-ai-agent handle-top"
          isConnectable={isConnectable}
        />
        {/* <div className="handle-label handle-label-top">To Agent</div> */}

        {/* Handle to connect FROM sub-tools */}
        <Handle
          type="target"
          position={Position.Bottom}
          id="tools"
          className="handle-ai-agent handle-bottom"
          isConnectable={isConnectable}
        />
        <div className="handle-label handle-label-bottom">Tools</div>
        
        {data.isDebugMode && (
          <div className="debug-mode-indicator">DEBUG</div>
        )}
      </div>
    );
  }

   const isToolNode = data.title && data.title.endsWith('Tool');

  if (isToolNode) {
    return (
      <div className="custom-node">
        {/* Single handle at the top for tool nodes */}
        <Handle
          type="source" // A tool provides functionality, so it's a source
          position={Position.Top}
          isConnectable={isConnectable}
          className="handle-tool-top" // Custom class for positioning
        />
        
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
              <button onClick={() => data.onRunNode && data.onRunNode(id)} className="action-button" title="Test Run Node"><FaPlay /></button>
            )}
            <button onClick={() => data.onDelete(id)} className="action-button" title="Delete Node"><FaTrash /></button>
          </div>
        </div>
        {data.isDebugMode && (
          <div className="debug-mode-indicator">DEBUG</div>
        )}
      </div>
    );
  }

  // Default rendering for all other nodes
  return (
    <div className="custom-node" >
      <Handle type="target" position={Position.Left} isConnectable={isConnectable} />
      <div className="node-header">
        <div className="node-icon-title">
          {data.icon}
          <div className="node-title-subtitle">
            <span className="title">{data.title}</span>
            <span className="subtitle">{data.subtitle}</span>
          </div>
        </div>
        <div className="node-actions">
            {/* --- MODIFICATION START: Added the onRunNode button for default nodes --- */}
            {data.onRunNode && (
              <button onClick={() => data.onRunNode && data.onRunNode(id)} className="action-button" title="Test Run Node"><FaPlay /></button>
            )}
            {/* --- MODIFICATION END --- */}
            <button onClick={() => data.onDelete(id)} className="action-button" title="Delete Node"><FaTrash /></button>
        </div>
      </div>
      {(type === 'textNode' || type === 'inputNode') && (
        <div className="node-content">
          <p>{data.text ? (data.text.length > 50 ? data.text.substring(0, 50) + '...' : data.text) : 'Empty'}</p>
        </div>
      )}
      <Handle type="source" position={Position.Right} isConnectable={isConnectable} />
      {data.isDebugMode && (
        <div className="debug-mode-indicator">DEBUG</div>
      )}
    </div>
  );
};

export default memo(CustomNode);