// src/components/Console.js

import React, { useState, useEffect, useRef } from 'react';
import { FiChevronDown, FiTerminal, FiGitPullRequest } from 'react-icons/fi';
import './Console.css';

// --- NEW COMPONENT: JsonTreeView for rendering draggable JSON keys ---
const JsonTreeView = ({ data, path = [], nodeId }) => {
  if (data === null || typeof data !== 'object') {
    return <span className="json-value">{JSON.stringify(data)}</span>;
  }

  const handleDragStart = (e, key) => {
    // Construct the path string, e.g., 'data.sessionId'
    const fullPath = [...path, key].join('.');
    // Create a template variable string using the dynamic node ID
    const templateVar = `{{${nodeId}.${fullPath}}}`;
    e.dataTransfer.setData('application/json-path', templateVar);
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div className="json-tree">
      {Object.entries(data).map(([key, value]) => (
        <div key={key} className="json-node">
          <span
            className="json-key"
            draggable="true"
            onDragStart={(e) => handleDragStart(e, key)}
            title={`Drag to use {{${nodeId}.${[...path, key].join('.')}}}`}
          >
            "{key}"
          </span>
          <span className="json-colon">: </span>
          {typeof value === 'object' && value !== null ? (
            <JsonTreeView data={value} path={[...path, key]} nodeId={nodeId} />
          ) : (
            <span className="json-value">{JSON.stringify(value)}</span>
          )}
        </div>
      ))}
    </div>
  );
};


// A simple component to render the node output nicely
const OutputViewer = ({ outputData }) => {
  if (!outputData) {
    return <div className="output-viewer-placeholder">Run a single node to see its output here.</div>;
  }

  const { node_id, node_type, node_status, node_output } = outputData;

  const isJsonObject = typeof node_output === 'object' && node_output !== null;

  return (
    <div className="output-viewer">
      <div className="output-header">
        <span className={`output-status-dot output-status-${node_status}`}></span>
        <span className="output-node-info">{node_type} ({node_id})</span>
        <span className={`output-status-badge output-status-${node_status}`}>{node_status}</span>
      </div>
      <div className="output-body">
        {isJsonObject ? (
            // Use the new draggable tree view for objects, passing the node_id
            <JsonTreeView data={node_output} nodeId={node_id} />
        ) : (
            // Fallback to preformatted text for strings or other primitives
            <pre>{String(node_output)}</pre>
        )}
      </div>
    </div>
  );
};


const Console = ({ logs, nodeCount, connectionCount, nodeOutput }) => {
  const [isOpen, setIsOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('console');
  const logContainerRef = useRef(null);

  // Auto-scroll to the bottom when a new log is added
  useEffect(() => {
    if (activeTab === 'console' && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, activeTab]);
  
  // When new output arrives, automatically switch to the output tab
  useEffect(() => {
    if (nodeOutput) {
      setActiveTab('output');
    }
  }, [nodeOutput]);

  const toggleOpen = () => setIsOpen(!isOpen);

  return (
    <div className={`console-panel ${isOpen ? 'open' : 'closed'}`}>
      <header className="console-header">
        <div className="header-left" onClick={toggleOpen}>
          <FiChevronDown className={`toggle-arrow ${isOpen ? 'open' : ''}`} />
          {/* Tabs for Console and Node Output */}
          <div className="console-tabs">
            <button
              className={`console-tab ${activeTab === 'console' ? 'active' : ''}`}
              onClick={(e) => { e.stopPropagation(); setActiveTab('console'); }}
            >
              <FiTerminal />
              <span>Console</span>
              <span className="log-count">{logs.length}</span>
            </button>
            <button
              className={`console-tab ${activeTab === 'output' ? 'active' : ''}`}
              onClick={(e) => { e.stopPropagation(); setActiveTab('output'); }}
            >
              <FiGitPullRequest />
              <span>Node Output</span>
            </button>
          </div>
        </div>
        <div className="workflow-stats">
          {nodeCount} nodes • {connectionCount} connections
        </div>
      </header>
      {isOpen && (
        <div className="console-body">
          {activeTab === 'console' ? (
            <div className="log-container" ref={logContainerRef}>
              {logs.map((log) => (
                <div key={log.id} className="log-entry-console">
                  <span className="log-timestamp">{log.timestamp}</span>
                  <span className={`log-level log-level-${log.type}`}>[{log.type.charAt(0).toUpperCase() + log.type.slice(1)}]</span>
                  <span className="log-message">{log.message}</span>
                </div>
              ))}
            </div>
          ) : (
            <OutputViewer outputData={nodeOutput} />
          )}
        </div>
      )}
    </div>
  );
};

export default Console;