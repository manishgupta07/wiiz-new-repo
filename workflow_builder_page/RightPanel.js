



// src/components/RightPanel.js

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { FiX, FiPlus, FiSend, FiUpload, FiFileText, FiLoader, FiCpu, FiDatabase, FiArchive, FiPlusCircle, FiTrash2, FiLink, FiCheckCircle, FiSettings, FiRefreshCw } from 'react-icons/fi';
import { FaChevronDown, FaChevronRight, FaMicrosoft } from 'react-icons/fa';
import * as apiService from './services/apiService';
import './RightPanel.css';
import { useAuth } from '../context/AuthContext';
import SwitchNodePanel from './SwitchNodePanel';
import GmailNodePanel from './GmailNodePanel';

const buildToolsPayload = (agentNodeId, nodes, edges) => {
  const allConnectedTools = [];
  const visitedAgentTools = new Set();

  const findToolsRecursive = (currentAgentId) => {
    if (visitedAgentTools.has(currentAgentId)) {
      return;
    }
    visitedAgentTools.add(currentAgentId);

    const toolNodeMapping = {
      apiCallToolNode: 'api_call', wikipediaScraperToolNode: 'wikipedia_scraper', ocrToolNode: 'ocr_tool',
      mcpToolNode: 'mcp_tool', universalMcpAdapterNode: 'mcp_tool', outlookToolNode: 'outlook'
    };
    const allToolNodeTypes = Object.keys(toolNodeMapping);
    allToolNodeTypes.push('aiAgentToolNode');

    const directlyConnectedNodes = edges
      .filter(e => e.target === currentAgentId)
      .map(edge => nodes.find(n => n.id === edge.source))
      .filter(sourceNode => sourceNode && allToolNodeTypes.includes(sourceNode.type));

    const mcpAdapters = directlyConnectedNodes.filter(n => n.type === 'universalMcpAdapterNode');
    const subAgents = directlyConnectedNodes.filter(n => n.type === 'aiAgentToolNode');
    const otherSimpleTools = directlyConnectedNodes.filter(n => n.type !== 'universalMcpAdapterNode' && n.type !== 'aiAgentToolNode');

    const mcpGroups = mcpAdapters.reduce((acc, node) => {
      const config = node.data.config || {};
      const mcpId = config.mcp_id || config.mcp_name;
      if (mcpId && !acc[mcpId]) {
        acc[mcpId] = {
          mcp_id: config.mcp_id || "",
          mcp_name: config.mcp_name || "",
          tool_name: [],
          description: config.description || node.data.subtitle,
          parameters: config.parameters || {},
        };
      }
      if (mcpId) {
        acc[mcpId].tool_name.push(...(config.tool_name || []));
      }
      return acc;
    }, {});
    allConnectedTools.push(...Object.values(mcpGroups));

    otherSimpleTools.forEach(node => {
      const config = node.data.config || {};
      allConnectedTools.push({
        tool_name: toolNodeMapping[node.type],
        description: node.data.subtitle,
        parameters: config
      });
    });

    subAgents.forEach(subAgentNode => {
      findToolsRecursive(subAgentNode.id);
    });
  };

  findToolsRecursive(agentNodeId);
  return allConnectedTools;
};

const buildLlmParamsPayload = (baseParams, source_type, prompt_message = null) => {
  const llm_params_payload = {
    source_type: source_type,
  };

  if (prompt_message) llm_params_payload.prompt_message = prompt_message;

  llm_params_payload.llm_provider = baseParams.llm_provider;
  llm_params_payload.api_key = baseParams.api_key || "";
  llm_params_payload.model_name = baseParams.model;
  if (baseParams.session_id) llm_params_payload.session_id = baseParams.session_id;
  llm_params_payload.memory_type = baseParams.memory_type;
  llm_params_payload.memory_category = baseParams.memory_category;

  const memoryType = baseParams.memory_type;
  const memoryParams = baseParams.params || {};
  if (memoryType === 'semantiq') {
    llm_params_payload.semantiq_params = { ...memoryParams };
  } else if (memoryType === 'episodic_memory') {
    llm_params_payload.semantiq_params = {
      "uri": "http://43.204.160.77:19530",
      "collection_name": "document_store",
      "mode": "query"
    };
  }

  llm_params_payload.available_tools = baseParams.available_tools || [];
  if (baseParams.max_tokens) llm_params_payload.max_tokens = Number(baseParams.max_tokens);
  if (baseParams.temperature) llm_params_payload.temperature = Number(baseParams.temperature);

  return llm_params_payload;
};

// END: PASTE THIS ENTIRE CODE BLOCK

// --- DATA STRUCTURE FOR OPERATORS ---
const operatorGroups = [
  {
    group_name: "String",
    icon: "AB",
    options: [
      { value: "equals", label: "is equal to", requires_value: true },
      { value: "not_equals", label: "is not equal to", requires_value: true },
      { value: "contains", label: "contains", requires_value: true },
      { value: "not_contains", label: "does not contain", requires_value: true },
      { value: "starts_with", label: "starts with", requires_value: true },
      { value: "ends_with", label: "ends with", requires_value: true },
      { value: "is_empty", label: "is empty", requires_value: false },
      { value: "is_not_empty", label: "is not empty", requires_value: false }
    ]
  },
  {
    group_name: "Number",
    icon: "#",
    options: [
      { value: "greater_than", label: "is greater than", requires_value: true, value_type: "number" },
      { value: "less_than", label: "is less than", requires_value: true, value_type: "number" },
      { value: "greater_than_or_equal", label: "is greater than or equal to", requires_value: true, value_type: "number" },
      { value: "less_than_or_equal", label: "is less than or equal to", requires_value: true, value_type: "number" },
    ]
  },
  {
    group_name: "Boolean",
    icon: "✓",
    options: [
      { value: "is_true", label: "is true", requires_value: false },
      { value: "is_false", label: "is false", requires_value: false }
    ]
  },
  {
    group_name: "Array",
    icon: "[]",
    options: [
      { value: "in_list", label: "is in list", requires_value: true, value_type: "array" },
      { value: "not_in_list", label: "is not in list", requires_value: true, value_type: "array" }
    ]
  }
];

// --- LOCAL OPERATOR SELECTOR COMPONENT ---
const OperatorSelector = ({ operatorGroups, selectedOperator, onSelect }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState('String');
  const wrapperRef = useRef(null);

  const selectedOperatorDetails = useMemo(() => {
    for (const group of operatorGroups) {
      const found = group.options.find(opt => opt.value === selectedOperator);
      if (found) {
        return { ...found, groupIcon: group.icon };
      }
    }
    // Fallback if no operator is selected yet
    return { label: 'Select Operator', groupIcon: 'AB' };
  }, [selectedOperator, operatorGroups]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef]);

  const handleOptionSelect = (value) => {
    onSelect(value);
    setIsOpen(false);
  };

  return (
    <div className="operator-selector" ref={wrapperRef}>
      <div className={`selector-display ${isOpen ? 'open' : ''}`} onClick={() => setIsOpen(!isOpen)}>
        <span className="display-icon">{selectedOperatorDetails.groupIcon}</span>
        <span className="display-label">{selectedOperatorDetails.label}</span>
        <FaChevronDown className="display-chevron" />
      </div>

      {isOpen && (
        <div className="selector-dropdown">
          <div className="dropdown-content">
            <div className="operator-groups">
              {operatorGroups.map(group => (
                <div
                  key={group.group_name}
                  className={`group-item ${activeGroup === group.group_name ? 'active' : ''}`}
                  onMouseEnter={() => setActiveGroup(group.group_name)}
                >
                  <span className="group-icon">{group.icon}</span>
                  {group.group_name}
                </div>
              ))}
            </div>
            <div className="operator-options">
              {operatorGroups
                .find(g => g.group_name === activeGroup)
                ?.options.map(option => (
                  <div
                    key={option.value}
                    className={`option-item ${selectedOperator === option.value ? 'selected' : ''}`}
                    onClick={() => handleOptionSelect(option.value)}
                  >
                    {option.label}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};





const OutlookComposerModal = ({ isOpen, onClose, onSend, isSending, integrationId }) => {
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [bcc, setBcc] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  if (!isOpen) return null;

  const handleSend = () => {
    if (!to.trim()) {
      alert("The 'To' field is required.");
      return;
    }
    const emailData = {
      to: to.split(',').map(email => email.trim()).filter(Boolean),
      cc: cc.split(',').map(email => email.trim()).filter(Boolean),
      bcc: bcc.split(',').map(email => email.trim()).filter(Boolean),
      subject,
      body,
      integration_id: integrationId,
    };
    onSend(emailData);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content composer-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Compose Test Email</h2>
          <button onClick={onClose} className="modal-close-btn"><FiX size={24} /></button>
        </div>
        <div className="composer-body">
          <div className="composer-header-fields">
            <div className="composer-field"><label>To</label><input type="text" value={to} onChange={(e) => setTo(e.target.value)} placeholder="recipient@example.com" /></div>
            <div className="composer-field"><label>Cc</label><input type="text" value={cc} onChange={(e) => setCc(e.target.value)} /></div>
            <div className="composer-field"><label>Bcc</label><input type="text" value={bcc} onChange={(e) => setBcc(e.target.value)} /></div>
            <div className="composer-field subject"><input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Add a subject" /></div>
          </div>
          <div className="composer-textarea"><textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Type / to insert files and more" /></div>
        </div>
        <div className="composer-footer">
          <button className="send-button" onClick={handleSend} disabled={isSending || !to.trim()}>
            {isSending ? <FiLoader className="spinner" /> : <FiSend />}
            <span>{isSending ? 'Sending...' : 'Send'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};


const LLM_NODE_TYPES = ['openAiGptNode', 'bytePlusNode', 'groqNode', 'anthropicNode', 'geminiNode'];
const EMBEDDING_NODE_TYPES = ['openAiEmbeddingNode', 'bytePlusEmbeddingNode', 'embeddingNode'];
const VECTOR_DB_NODE_TYPES = ['milvusNode', 'qdrantNode', 'pineconeNode', 'weaviateNode'];
const AI_SERVICE_NODES = ['textToSpeechNode', 'speechToTextNode'];
const NON_CONFIGURABLE_VALIDATOR_NODES = ['toxicityValidatorNode', 'policyEnforcementNode'];
const TRIGGER_NODES = ['webhookTriggerNode', 'scheduleTriggerNode'];
const LOGIC_NODES = ['matchNode'];
const DATABASE_NODE_TYPES = ['MySQLNode', 'pgSqlNode', 'mongoDbNode', 'supabaseNode'];
const ALL_GUARDRAIL_NODES = ['promptGuardrailNode', 'generationGuardrailNode', 'inputGuardrailNode', 'retrievalGuardrailNode'];
const INTEGRATION_NODES = ['outlookNode','gmailNode'];
const CONFIGURABLE_NODE_TYPES = [
  ...LLM_NODE_TYPES, ...EMBEDDING_NODE_TYPES, ...VECTOR_DB_NODE_TYPES,
  ...AI_SERVICE_NODES, ...NON_CONFIGURABLE_VALIDATOR_NODES, ...TRIGGER_NODES,
  ...LOGIC_NODES, 'apiNode', 'fileIONode', 'fileUploadNode', 'filterNode', 'delayNode',
  ...DATABASE_NODE_TYPES, 'promptValidatorNode', ...ALL_GUARDRAIL_NODES,
  'chunkingNode', 'FinancialReportNode', ...INTEGRATION_NODES, 'aiAgentNode', 'aiAgentToolNode',
  'jupyterExecutorNode', 'universalMcpAdapterNode', 'toolNode', 'apiCallToolNode',
  'wikipediaScraperToolNode', 'ocrToolNode', 'mcpToolNode', 'outlookToolNode',
  'ReportNode' // --- MODIFICATION: Add ReportNode here if needed, but the switch case is better ---
];
const NODE_MODE_OPTIONS = {
  milvusNode: ['store', 'query'],
  qdrantNode: ['upsert', 'query'],
  pineconeNode: ['upsert', 'query', 'delete'],
  weaviateNode: ['store', 'query', 'delete'],
  MySQLNode: ['fetch', 'insert', 'update', 'delete'],
  pgSqlNode: ['fetch', 'insert', 'update', 'delete'],
  mongoDbNode: ['insert', 'find', 'update', 'delete'],
  supabaseNode: ['select', 'insert', 'update', 'delete'],
};
const VECTOR_DB_MODE_PARAMS = {
  milvusNode: { store: ['uri', 'collection_name', 'source_name'], query: ['uri', 'collection_name'] },
  qdrantNode: { upsert: ['url', 'api_key', 'collection_name', 'source_name'], query: ['url', 'api_key', 'collection_name'] },
  pineconeNode: { upsert: ['api_key', 'index_name', 'environment', 'source_name'], query: ['api_key', 'index_name', 'environment'], delete: ['api_key', 'index_name', 'environment'] },
  weaviateNode: { store: ['url', 'api_key', 'class_name', 'source_name'], query: ['url', 'api_key', 'class_name'], delete: ['url', 'api_key', 'class_name'] }
};
const DATABASE_MODE_PARAMS = {
  MySQLNode: { fetch: ['host', 'port', 'user', 'password', 'database', 'table_name', 'columns', 'order_by'], insert: ['host', 'port', 'user', 'password', 'database', 'table_name', 'data'], update: ['host', 'port', 'user', 'password', 'database', 'table_name', 'data'], delete: ['host', 'port', 'user', 'password', 'database', 'table_name'] },
  pgSqlNode: { fetch: ['host', 'port', 'user', 'password', 'database', 'table_name', 'columns', 'where_clause', 'order_by', 'limit'], insert: ['host', 'port', 'user', 'password', 'database', 'table_name', 'data'], update: ['host', 'port', 'user', 'password', 'database', 'table_name', 'data', 'where_clause'], delete: ['host', 'port', 'user', 'password', 'database', 'table_name', 'where_clause'] },
  mongoDbNode: { insert: ['uri', 'database', 'collection', 'document'], find: ['uri', 'database', 'collection', 'query', 'projection', 'limit'], update: ['uri', 'database', 'collection', 'query', 'update_document'], delete: ['uri', 'database', 'collection', 'query'] },
  supabaseNode: { select: ['url', 'anon_key', 'table_name', 'columns', 'order_by'], insert: ['url', 'anon_key', 'table_name', 'data'], update: ['url', 'anon_key', 'table_name', 'data', 'match'], delete: ['url', 'anon_key', 'table_name', 'match'] }
};
const TIMEZONES = [
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Anchorage', 'America/Phoenix', 'America/Halifax', 'America/Sao_Paulo',
  'America/Mexico_City', 'Europe/London', 'Europe/Berlin', 'Europe/Paris',
  'Europe/Madrid', 'Europe/Rome', 'Europe/Moscow', 'Europe/Istanbul',
  'Asia/Kolkata', 'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Singapore',
  'Asia/Seoul', 'Asia/Dubai', 'Asia/Jerusalem'
];

const TestChatPanel = ({ onTestSend, isTesting, testInputValue, setTestInputValue, chatHistory, chatContainerRef, onDrop, onDragOver }) => (
  <div className="chat-container">
    <div className="chat-history" ref={chatContainerRef}>
      {chatHistory.map((msg, index) => (
        <div key={index} className={`chat-message ${msg.role} ${msg.isError ? 'error' : ''}`}>
          <pre>{msg.content}</pre>
        </div>
      ))}
      {isTesting && (
        <div className="chat-message bot loading">
          <span></span>
          <span></span>
          <span></span>
        </div>
      )}
    </div>
    <form className="chat-input-form" onSubmit={onTestSend}>
      <input
        type="text"
        placeholder="Type a message or drop a key here..."
        value={testInputValue}
        onChange={(e) => setTestInputValue(e.target.value)}
        disabled={isTesting}
        onDrop={onDrop}
        onDragOver={onDragOver}
      />
      <button type="submit" disabled={isTesting || !testInputValue.trim()}>
        <FiSend />
      </button>
    </form>
  </div>
);
const GenericConfigPanel = ({ nodeConfig, handleConfigChange, handleJsonChange, nodeType, milvusCollections, isLoadingCollections, guardrails, isLoadingGuardrails }) => {
  const [collectionNameMode, setCollectionNameMode] = useState('existing');
  useEffect(() => { if (VECTOR_DB_NODE_TYPES.includes(nodeType) && nodeConfig.collection_name) { const isExisting = milvusCollections?.includes(nodeConfig.collection_name); setCollectionNameMode(isExisting ? 'existing' : 'new'); } else { setCollectionNameMode('existing'); } }, [nodeConfig.collection_name, milvusCollections, nodeType]);

  const handleCollectionModeChange = (newMode) => { setCollectionNameMode(newMode); if (newMode === 'existing') { handleConfigChange({ target: { name: 'collection_name', value: '' } }); } };

  const renderFormField = (key, value) => {
    if (nodeType === 'outlookNode' && key === 'integration_id') return null;
    const guardrailInternalFields = ['mode', 'subtype', 'guardrail_name']; if (nodeType.includes('GuardrailNode') && guardrailInternalFields.includes(key)) return null;
    const keyString = key.replace(/_/g, ' '); const isSensitiveField = key.toLowerCase().includes('api_key') || key.toLowerCase().includes('apikey') || key.toLowerCase().includes('password') || key.toLowerCase().includes('anon_key');

    if (VECTOR_DB_NODE_TYPES.includes(nodeType) && key === 'collection_name') { return (<div className="form-group" key={key}><label htmlFor={key}>{keyString}</label><div className="radio-group-rightpanel"><label><input type="radio" name="collectionMode" value="existing" checked={collectionNameMode === 'existing'} onChange={() => handleCollectionModeChange('existing')} />Existing</label><label><input type="radio" name="collectionMode" value="new" checked={collectionNameMode === 'new'} onChange={() => handleCollectionModeChange('new')} />New</label></div>{collectionNameMode === 'existing' ? (<select id={key} name={key} value={value} onChange={handleConfigChange} disabled={isLoadingCollections || (!nodeConfig.uri && nodeType === 'milvusNode') || milvusCollections.length === 0}><option value="">{isLoadingCollections ? 'Loading...' : !nodeConfig.uri && nodeType === 'milvusNode' ? 'Enter URI to load' : 'Select a collection'}</option>{milvusCollections.map((collection) => (<option key={collection} value={collection}>{collection}</option>))}</select>) : (<input type="text" id={key} name={key} value={value || ''} onChange={handleConfigChange} placeholder="Enter new collection name" />)}</div>); }
    if (isSensitiveField) { return (<div className="form-group" key={key}><label htmlFor={key}>{keyString}</label><input type="password" id={key} name={key} value={value || ''} onChange={handleConfigChange} placeholder="Enter your sensitive key" autoComplete="new-password" /></div>); }
    
    // if (nodeType.includes('GuardrailNode') && key === 'guardrail_id') { return (<div className="form-group" key={key}><a href="/aistudio/guardrail" target="_blank" rel="noopener noreferrer" className="action-button">Create / View Guardrail</a><div className="label-with-action"><label htmlFor={key}>Guardrail Name</label></div><select id={key} name={key} value={value} onChange={handleConfigChange} disabled={isLoadingGuardrails}><option value="">{isLoadingGuardrails ? 'Loading guardrails...' : 'Select a guardrail'}</option>{guardrails.map((g) => (<option key={g.guardrail_id} value={g.guardrail_id}>{g.guardrail_name}</option>))}</select></div>); }
    if (nodeType.includes('GuardrailNode') && key === 'guardrail_id') {
      return (
        <div className="form-group" key={key}>
          <div className="label-with-action">
            <label htmlFor={key}>Guardrail Name</label>
            <a href="/aistudio/guardrail" target="_blank" rel="noopener noreferrer" className="action-link">
              Manage Guardrails
            </a>
          </div>
          <select 
            id={key} 
            name={key} 
            value={value || ''} // Controlled component: value should be the guardrail_id
            onChange={handleConfigChange} 
            disabled={isLoadingGuardrails}
          >
            <option value="">
              {isLoadingGuardrails ? 'Loading guardrails...' : 'Select a guardrail'}
            </option>
            {guardrails.map((g) => (
              <option key={g.guardrail_id} value={g.guardrail_id}>
                {g.guardrail_name}
              </option>
            ))}
          </select>
        </div>
      );
    }

    const isModeField = (key === 'mode' && VECTOR_DB_NODE_TYPES.includes(nodeType)) || (key === 'operation' && DATABASE_NODE_TYPES.includes(nodeType)); if (isModeField) { const options = NODE_MODE_OPTIONS[nodeType] || []; return (<div className="form-group" key={key}><label htmlFor={key}>{keyString}</label><select id={key} name={key} value={value} onChange={handleConfigChange}>{options.map((option) => (<option key={option} value={option}>{option}</option>))}</select></div>); }
    if (typeof value === 'object' && value !== null) { return (<div className="form-group" key={key}><label htmlFor={key}>{keyString}</label><textarea id={key} name={key} rows="4" value={JSON.stringify(value, null, 2)} onChange={handleJsonChange}></textarea></div>); }
    const inputType = typeof value === 'number' ? 'number' : 'text'; return (<div className="form-group" key={key}><label htmlFor={key}>{keyString}</label><input type={inputType} id={key} name={key} value={value || ''} onChange={handleConfigChange} /></div>);
  };

  if (VECTOR_DB_NODE_TYPES.includes(nodeType)) { const currentMode = nodeConfig.mode || (NODE_MODE_OPTIONS[nodeType] && NODE_MODE_OPTIONS[nodeType][0]); const modeParams = VECTOR_DB_MODE_PARAMS[nodeType]?.[currentMode] || []; return (<div className="form-container">{renderFormField('mode', currentMode)}{modeParams.map(paramKey => renderFormField(paramKey, nodeConfig[paramKey]))}</div>); }
  if (DATABASE_NODE_TYPES.includes(nodeType)) { const currentOperation = nodeConfig.operation || (NODE_MODE_OPTIONS[nodeType] && NODE_MODE_OPTIONS[nodeType][0]); const operationParams = DATABASE_MODE_PARAMS[nodeType]?.[currentOperation] || []; return (<div className="form-container">{renderFormField('operation', currentOperation)}{operationParams.map(paramKey => renderFormField(paramKey, nodeConfig[paramKey]))}</div>); }
  return (<div className="form-container">{Object.entries(nodeConfig).map(([key, value]) => renderFormField(key, value))}</div>);
};
const GenericLlmPanel = ({ node, nodeConfig, handleConfigChange, testChatProps }) => { const [activeTab, setActiveTab] = useState('Config'); return (<> <div className="node-info-card-static">{node.data.icon}<span>{node.data.title}</span></div><div className="panel-tabs-right"><button className={activeTab === 'Config' ? 'active' : ''} onClick={() => setActiveTab('Config')}>Config</button><button className={activeTab === 'Test' ? 'active' : ''} onClick={() => setActiveTab('Test')}>Test</button></div><div className="panel-content">{activeTab === 'Config' && (<GenericConfigPanel nodeConfig={nodeConfig} handleConfigChange={handleConfigChange} nodeType={node.type} />)}{activeTab === 'Test' && <TestChatPanel {...testChatProps} />}</div> </>); };
const GenericTitledPanel = ({ node, children }) => (<> <div className="node-info-card-static">{node.data.icon}<span>{node.data.title}</span></div><div className="panel-content">{children}</div></>);
const renderApiNodeContent = ({ nodeConfig, handleConfigChange, handleJsonChange }) => (<div className="form-container"><div className="form-group"><label>URL</label><input type="text" name="url" value={nodeConfig.url || ''} onChange={handleConfigChange} /></div><div className="form-group"><label>Method</label><select name="method" value={nodeConfig.method || 'GET'} onChange={handleConfigChange}><option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option></select></div><div className="form-group"><label>Headers (JSON)</label><textarea name="headers" rows="4" value={JSON.stringify(nodeConfig.headers || {}, null, 2)} onChange={handleJsonChange}></textarea></div><div className="form-group"><label>Params (JSON)</label><textarea name="params" rows="4" value={JSON.stringify(nodeConfig.params || {}, null, 2)} onChange={handleJsonChange}></textarea></div><div className="form-group"><label>Payload (JSON)</label><textarea name="payload" rows="4" value={JSON.stringify(nodeConfig.payload || {}, null, 2)} onChange={handleJsonChange}></textarea></div></div>);
const AgentSubNodePanel = ({ title, icon, children, isExpanded, onToggle }) => (<div className="agent-sub-panel"><div className="agent-sub-panel-header" onClick={onToggle}><div className="agent-sub-panel-title">{icon}<span>{title}</span></div>{isExpanded ? <FaChevronDown /> : <FaChevronRight />}</div>{isExpanded && <div className="agent-sub-panel-content">{children}</div>}</div>);

const InputNodePanel = ({ node, testChatProps }) => (<> <div className="node-info-card-static">{node.data.icon}<span>{node.data.title}</span></div><div className="panel-content"><TestChatPanel {...testChatProps} /></div></>);


const RightPanel = ({ node, onClose, onNodeDataChange, onShowOutput, canShowOutput, onSetNodeOutput, nodes, edges }) => {

  // START: PASTE THIS ENTIRE NEW HELPER FUNCTION
  const buildLlmParamsPayload = (baseParams, source_type, prompt_message = null, chat_input = null) => {
    const llm_params_payload = {
      source_type: source_type,
    };

    if (prompt_message) llm_params_payload.prompt_message = prompt_message;

    llm_params_payload.llm_provider = baseParams.llm_provider;
    llm_params_payload.api_key = baseParams.api_key || "";
    llm_params_payload.model_name = baseParams.model;
    if (baseParams.session_id) llm_params_payload.session_id = baseParams.session_id;
    llm_params_payload.memory_type = baseParams.memory_type;
    llm_params_payload.memory_category = baseParams.memory_category;

    const memoryType = baseParams.memory_type;
    const memoryParams = baseParams.params || {};
    if (memoryType === 'semantiq') {
      llm_params_payload.semantiq_params = { ...memoryParams };
    } else if (memoryType === 'episodic_memory') {
      llm_params_payload.semantiq_params = {
        "uri": "http://43.204.160.77:19530",
        "collection_name": "document_store",
        "mode": "query"
      };
    }

    llm_params_payload.available_tools = baseParams.available_tools || [];
    // Add other keys like max_tokens and temperature if they exist
    if (baseParams.max_tokens) llm_params_payload.max_tokens = Number(baseParams.max_tokens);
    if (baseParams.temperature) llm_params_payload.temperature = Number(baseParams.temperature);

    return llm_params_payload;
  };
  // END: PASTE THIS ENTIRE NEW HELPER FUNCTION

  const { user } = useAuth();
  const [isEditingText, setIsEditingText] = useState(false);
  const [textContent, setTextContent] = useState('');
  const [nodeConfig, setNodeConfig] = useState({});
  const prevNodeIdRef = useRef(null);
  const [mcpClients, setMcpClients] = useState([]);
  const [isLoadingMcpClients, setIsLoadingMcpClients] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [testInputValue, setTestInputValue] = useState('');
  const chatContainerRef = useRef(null);
  const [jsonInputValues, setJsonInputValues] = useState({});
  const [isUploading, setIsUploading] = useState(false);
  const [stagedFiles, setStagedFiles] = useState([]);
  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [knowledgeBaseFiles, setKnowledgeBaseFiles] = useState([]);
  const [isLoadingKB, setIsLoadingKB] = useState(false);
  const [draggingFileId, setDraggingFileId] = useState(null);
  const [milvusCollections, setMilvusCollections] = useState([]);
  const [isLoadingCollections, setIsLoadingCollections] = useState(false);
  const [guardrails, setGuardrails] = useState([]);
  const [isLoadingGuardrails, setIsLoadingGuardrails] = useState(false);
  const [expandedAgentSections, setExpandedAgentSections] = useState({ llm: true, memory: true });
  const [urlInputValue, setUrlInputValue] = useState('');
  const [isUploadingUrl, setIsUploadingUrl] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [knowledgeBaseImages, setKnowledgeBaseImages] = useState([]);
  const [isLoadingKBImages, setIsLoadingKBImages] = useState(false);
  const [connectedOutlookAccounts, setConnectedOutlookAccounts] = useState([]);
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(false);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [knowledgeBaseNotebooks, setKnowledgeBaseNotebooks] = useState([]);
  const [isLoadingKBNotebooks, setIsLoadingKBNotebooks] = useState(false);
  const [knowledgeBaseAudio, setKnowledgeBaseAudio] = useState([]);
  const [isLoadingKBAudio, setIsLoadingKBAudio] = useState(false);
  const [chatSessionId, setChatSessionId] = useState(null);
  const [agentChatSessionId, setAgentChatSessionId] = useState(null);
  const [agentChatHistory, setAgentChatHistory] = useState([]);
  const [agentTestInputValue, setAgentTestInputValue] = useState('');

  useEffect(() => { if (chatContainerRef.current) { chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight; } }, [chatHistory, agentChatHistory]);

  useEffect(() => {
    if (node) {
      let initialConfig = node.data.config || {};
          // ADD THIS BLOCK for AI Agent Node
    if (node.type === 'aiAgentNode') {
      // Ensure memory defaults are set if not already present
      if (!initialConfig.llm_params) {
        initialConfig.llm_params = {};
      }
      if (!initialConfig.llm_params.memory_type) {
        initialConfig.llm_params.memory_type = 'semantiq';
      }
      if (!initialConfig.llm_params.memory_category) {
        initialConfig.llm_params.memory_category = 'milvus';
      }
      if (!initialConfig.llm_params.params || Object.keys(initialConfig.llm_params.params).length === 0) {
        initialConfig.llm_params.params = {
          uri: "http://43.204.160.77:19530",
          collection_name: "document_store",
          mode: "query"
        };
      }
    }

    setNodeConfig(initialConfig);
      if (ALL_GUARDRAIL_NODES.includes(node.type) && !initialConfig.hasOwnProperty('guardrail_id')) initialConfig.guardrail_id = '';
      if (VECTOR_DB_NODE_TYPES.includes(node.type) && !initialConfig.mode) initialConfig.mode = NODE_MODE_OPTIONS[node.type]?.[0];
      if (DATABASE_NODE_TYPES.includes(node.type) && !initialConfig.operation) initialConfig.operation = NODE_MODE_OPTIONS[node.type]?.[0];

      if (['fileIONode', 'upload_node'].includes(node.type)) {
        if (initialConfig.file_path && !Array.isArray(initialConfig.file_paths)) {
          initialConfig.file_paths = Array.isArray(initialConfig.file_path) ? initialConfig.file_path : [initialConfig.file_path];
        }
        if (!initialConfig.file_paths) {
          initialConfig.file_paths = [];
        }
        delete initialConfig.file_path;
      }

      setNodeConfig(initialConfig);
      setTextContent(node.data.text || '');
      setIsEditingText(false);
      setChatHistory([]);
      setTestInputValue('');
      setStagedFiles([]);
      setIsUploading(false);
      setUrlInputValue('');
      setIsUploadingUrl(false);
      setChatSessionId(null);
      setJsonInputValues({});
      setAgentChatSessionId(null);
      setAgentChatHistory([]);
      setAgentTestInputValue('');

      if (node.type === 'universalMcpAdapterNode') {
        const fetchMcpClients = async () => {
          if (!user?.org_id) return;
          setIsLoadingMcpClients(true);
          try {
            const response = await apiService.listMcpClients(user.org_id);
            if (response.status === 'success' && Array.isArray(response.data)) {
              setMcpClients(response.data);
            }
          } catch (error) {
            console.error("Failed to fetch MCP clients:", error);
            setMcpClients([]); // Clear on error
          } finally {
            setIsLoadingMcpClients(false);
          }
        };
        fetchMcpClients();
      }

      if (node.type === 'outlookNode' || node.type === 'outlookToolNode') {
        const fetchAccounts = async () => {
          setIsLoadingAccounts(true);
          try {
            const response = await apiService.listOutlookAccounts();
            const accounts = response.accounts || [];
            setConnectedOutlookAccounts(accounts);
            if (accounts.length > 0 && initialConfig.integration_id !== accounts[0].integration_id) {
              handleConfigChange({ target: { name: 'integration_id', value: accounts[0].integration_id } });
            }
          } catch (error) { console.error("Failed to fetch connected accounts:", error); setConnectedOutlookAccounts([]); }
          finally { setIsLoadingAccounts(false); }
        };
        fetchAccounts();
      }

      if (['upload_node'].includes(node.type)) {
        const fetchFiles = async () => {
          setIsLoadingKB(true);
          try {
            const response = await apiService.getFilesMetadata(user.org_id);
            setKnowledgeBaseFiles(response.data || []);
          } catch (error) {
            console.error("Failed to fetch knowledge base files:", error);
          } finally {
            setIsLoadingKB(false);
          }
        };
        fetchFiles();
      }
      // if (['ocrNode', 'vlmNode', 'itiNode'].includes(node.type)) { const fetchImages = async () => { setIsLoadingKBImages(true); try { const response = await apiService.getFilesMetadata(['.png', '.jpg', '.jpeg']); setKnowledgeBaseImages(response.data || []); } catch (error) { console.error("Failed to fetch knowledge base images:", error); setKnowledgeBaseImages([]); } finally { setIsLoadingKBImages(false); } }; fetchImages(); }
      if (['itiNode'].includes(node.type)) { 
        const fetchImages = async () => {
          setIsLoadingKBImages(true);
          try {
            const response = await apiService.getFilesMetadata(user.org_id, ['pdf','.png', '.jpg', '.jpeg', '.webp', '.gif']);
            setKnowledgeBaseImages(response.data || []);
          } catch (error) {
            console.error("Failed to fetch knowledge base images:", error);
            setKnowledgeBaseImages([]);
          } finally {
            setIsLoadingKBImages(false);
          }
        };
        fetchImages();
      }
      if (['ocrNode', 'vlmNode'].includes(node.type)) {
        const fetchImagesAndDocs = async () => {
          setIsLoadingKBImages(true); // We can reuse the same loading state
          try {
            const response = await apiService.getFilesMetadata(user.org_id, ['.png', '.jpg', '.jpeg', '.pdf', '.docx']);
            setKnowledgeBaseImages(response.data || []); // We can reuse the same state variable
          } catch (error) {
            console.error("Failed to fetch knowledge base images/docs:", error);
            setKnowledgeBaseImages([]);
          } finally {
            setIsLoadingKBImages(false);
          }
        };
        fetchImagesAndDocs();
      
      }
      if (node.type === 'speechToTextNode') { const fetchAudio = async () => { setIsLoadingKBAudio(true); try { const response = await apiService.getFilesMetadata(['.mp3', '.wav', '.ogg', '.m4a']); setKnowledgeBaseAudio(response.data || []); } catch (error) { console.error("Failed to fetch knowledge base audio files:", error); setKnowledgeBaseAudio([]); } finally { setIsLoadingKBAudio(false); } }; fetchAudio(); }
      if (node.type === 'jupyterExecutorNode') { const fetchNotebooks = async () => { setIsLoadingKBNotebooks(true); try { const response = await apiService.getFilesMetadata(['.ipynb']); setKnowledgeBaseNotebooks(response.data || []); } catch (error) { console.error("Failed to fetch knowledge base notebooks:", error); setKnowledgeBaseNotebooks([]); } finally { setIsLoadingKBNotebooks(false); } }; fetchNotebooks(); }
      // if (ALL_GUARDRAIL_NODES.includes(node.type)) { const fetchGuardrails = async () => { setIsLoadingGuardrails(true); try { const response = await apiService.getGuardrails(); setGuardrails(response.data?.filter(g => g.guardrail_name?.trim()) || []); } catch (error) { console.error("Failed to fetch guardrails:", error); } finally { setIsLoadingGuardrails(false); } }; fetchGuardrails(); }
      if (ALL_GUARDRAIL_NODES.includes(node.type)) {
          const fetchGuardrails = async () => {
            if (!user?.org_id) return; // Don't fetch if org_id is missing
            setIsLoadingGuardrails(true);
            try {
              // Pass the user's organization ID to the API call
              const response = await apiService.getGuardrails(user.org_id); 
              // Filter out guardrails that have a null or empty name, as they can't be displayed
              setGuardrails(response.data?.filter(g => g.guardrail_name && g.guardrail_name.trim()) || []);
            } catch (error) {
              console.error("Failed to fetch guardrails:", error);
              setGuardrails([]); // Clear guardrails on error
            } finally {
              setIsLoadingGuardrails(false);
            }
          };
          fetchGuardrails();
        }
    
    }
 }, [node?.id, refreshTrigger, user?.org_id]);





  useEffect(() => {
    if (node?.type === 'milvusNode' && nodeConfig.uri) {
      const fetchCollections = async () => { setIsLoadingCollections(true); setMilvusCollections([]); try { const response = await apiService.getDbMetadata('milvus', { uri: nodeConfig.uri }); if (response.status === 'success' && Array.isArray(response.data)) { setMilvusCollections(response.data); } else { console.error("API did not return a successful list of collections:", response.message); } } catch (error) { console.error("Failed to fetch Milvus collections:", error); } finally { setIsLoadingCollections(false); } };
      const timerId = setTimeout(fetchCollections, 500);
      return () => clearTimeout(timerId);
    } else if (node?.type === 'milvusNode') { setMilvusCollections([]); }
  }, [node?.type, nodeConfig.uri]);

  useEffect(() => {
    // Set default config values for specific nodes when they are first selected
    if (node && node.type === 'ReportNode' && !nodeConfig.output_format) {
      const newConfig = { ...nodeConfig, output_format: 'pdf' };
      setNodeConfig(newConfig);
      onNodeDataChange(node.id, { config: newConfig });
    }
  }, [node, nodeConfig, onNodeDataChange]);




  useEffect(() => {
    // Set default config values for the IfNode when it's first selected
    if (node && node.type === 'IfNode' && !node.data.config?.conditions) {
      const defaultConfig = {
        // input_data is removed
        combinator: 'AND',
        // Each condition now has its own 'input' field
        conditions: [{ input: '', operator: 'contains', value: '' }],
      };
      // Merge defaults with any existing config and save
      const newConfig = { ...nodeConfig, ...defaultConfig };
      setNodeConfig(newConfig);
      onNodeDataChange(node.id, { config: newConfig });
    }
  }, [node, nodeConfig, onNodeDataChange]);

  if (!node) return null;




  
  const handleDropOnAgentChatInput = (event) => {
    event.preventDefault();
    const droppedData = event.dataTransfer.getData('application/json-path');
    if (droppedData) {
      const input = event.target;
      const start = input.selectionStart;
      const end = input.selectionEnd;
      const currentValue = input.value || '';
      const newValue = `${currentValue.substring(0, start)}${droppedData}${currentValue.substring(end)}`;

      setAgentTestInputValue(newValue);

      setTimeout(() => {
        input.selectionStart = input.selectionEnd = start + droppedData.length;
        input.focus();
      }, 0);
    }
  };

  const handleDragOverDefault = (e) => e.preventDefault();

  const handleSaveText = () => { onNodeDataChange(node.id, { text: textContent }); setIsEditingText(false); };

  const handleConfigChange = (e) => {
    const { name, value, type: inputType } = e.target;
    let newConfig = { ...nodeConfig };

    if (name === 'operation' && node.type === 'outlookNode') {
      const configForNewOperation = { integration_id: nodeConfig.integration_id, operation: value };
      setNodeConfig(configForNewOperation);
      onNodeDataChange(node.id, { config: configForNewOperation });
      setJsonInputValues({});
      return;
    }
    if (name === 'mode' && VECTOR_DB_NODE_TYPES.includes(node.type)) { const params = VECTOR_DB_MODE_PARAMS[node.type]?.[value] || []; const config = { mode: value }; params.forEach(p => { config[p] = nodeConfig[p] || ''; }); setNodeConfig(config); onNodeDataChange(node.id, { config }); return; }
    if (name === 'operation' && DATABASE_NODE_TYPES.includes(node.type)) { const params = DATABASE_MODE_PARAMS[node.type]?.[value] || []; const config = { operation: value }; params.forEach(p => { config[p] = nodeConfig[p] || ''; }); setNodeConfig(config); onNodeDataChange(node.id, { config }); return; }
    if (name === 'guardrail_id') { const g = guardrails.find(g => g.guardrail_id === value); newConfig.guardrail_id = value; newConfig.guardrail_name = g ? g.guardrail_name : ''; }
    else { newConfig[name] = inputType === 'number' ? parseFloat(value) : value; }

    setNodeConfig(newConfig);
    onNodeDataChange(node.id, { config: newConfig });
  };

  const handleDropOnInput = (event, fieldName) => {
    event.preventDefault();
    const droppedData = event.dataTransfer.getData('application/json-path');
    if (droppedData) {
      const input = event.target;
      const start = input.selectionStart;
      const end = input.selectionEnd;
      const currentValue = input.value || '';
      const newValue = `${currentValue.substring(0, start)}${droppedData}${currentValue.substring(end)}`;

      const newConfig = { ...nodeConfig, [fieldName]: newValue };
      setNodeConfig(newConfig);
      onNodeDataChange(node.id, { config: newConfig });

      setTimeout(() => {
        input.selectionStart = input.selectionEnd = start + droppedData.length;
        input.focus();
      }, 0);
    }
  };

  const handleJsonChange = (e) => { const { name, value } = e.target; try { const parsed = JSON.parse(value); const newConfig = { ...nodeConfig, [name]: parsed }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); } catch (err) { console.error("Invalid JSON format"); } };
  const handleTestSend = async (e) => { e.preventDefault(); if (!testInputValue.trim() || isTesting) return; const userMessage = testInputValue; setChatHistory(prev => [...prev, { role: 'user', content: userMessage }]); setTestInputValue(''); setIsTesting(true); try { const toPascalCase = (str) => str ? str.charAt(0).toUpperCase() + str.slice(1) : ''; const semanticNodeId = node.type.replace(/([A-Z])/g, '_$1').toLowerCase().replace(/^_/, ''); const nodeTypePascal = toPascalCase(node.type); const nodeParameters = { ...nodeConfig, prompt: { final_prompt: userMessage } }; const response = await apiService.executeNode(semanticNodeId, nodeTypePascal, nodeParameters); if (response?.status === 'success' && response.data?.node_output) { setChatHistory(prev => [...prev, { role: 'bot', content: response.data.node_output }]); } else { throw new Error(response?.message || 'API returned an unexpected response.'); } } catch (error) { setChatHistory(prev => [...prev, { role: 'bot', content: `Error: ${error.message || 'An unknown error occurred.'}`, isError: true }]); } finally { setIsTesting(false); } };

  const handleChatNodeTestSend = async (e) => {
    e.preventDefault();
    if (!testInputValue.trim() || isTesting) return;

    const userMessage = testInputValue;
    onNodeDataChange(node.id, { text: userMessage });
    setChatHistory(prev => [...prev, { role: 'user', content: userMessage }]);
    setTestInputValue('');
    setIsTesting(true);

    try {
      const outgoingEdge = edges.find(edge => edge.source === node.id);
      let connectedAgentNode = null;
      if (outgoingEdge) {
        const targetNode = nodes.find(n => n.id === outgoingEdge.target);
        if (targetNode && targetNode.type === 'aiAgentNode') {
          connectedAgentNode = targetNode;
        }
      }

      let chatPayload;
      const currentSessionId = chatSessionId || `session_${Date.now()}`;

      if (connectedAgentNode) {
        const agentConfig = connectedAgentNode.data.config || {};
        const llmParams = agentConfig.llm_params || {};
        const connectedTools = buildToolsPayload(connectedAgentNode.id, nodes, edges);
        const llmParamsWithTools = { ...llmParams, available_tools: connectedTools, session_id: currentSessionId };
        chatPayload = { chatInput: userMessage, sessionId: currentSessionId, llm_params: buildLlmParamsPayload(llmParamsWithTools, "connected_chat") };

      } else {
        chatPayload = { chatInput: userMessage };
        if (chatSessionId) {
          chatPayload.sessionId = currentSessionId;
        }
      }

      const response = await apiService.testChatTrigger(chatPayload);
      onSetNodeOutput({ node_id: node.id, node_type: node.data.title || 'Chat Node', node_status: response.status || 'success', node_output: response });
      if (response?.status === 'success' && response.data?.chat_result) {
        if (response.data.chat_result.sessionId) {
          setChatSessionId(response.data.chat_result.sessionId);
        }
        setChatHistory(prev => [...prev, { role: 'bot', content: "Response received. See 'Node Output' for details." }]);
      } else {
        throw new Error(response?.message || "Received an unexpected response from the server.");
      }
    } catch (error) {
      onSetNodeOutput({
        node_id: node.id,
        node_type: node.data.title || 'Chat Node', node_status: 'error', node_output: { error: error.message || 'An unknown error occurred.' }
      });
      setChatHistory(prev => [...prev, { role: 'bot', content: `Error: ${error.message || 'An unknown error occurred.'}`, isError: true }]);
    } finally {
      setIsTesting(false);
    }
  };

  const handleAgentChatTestSend = async (e) => {
    e.preventDefault();
    if (!agentTestInputValue.trim() || isTesting) return;

    const userMessage = agentTestInputValue;
    setAgentChatHistory(prev => [...prev, { role: 'user', content: userMessage }]);
    setAgentTestInputValue('');
    setIsTesting(true);

    try {
      const llmParamsFromConfig = nodeConfig.llm_params || {};
      const currentSessionId = agentChatSessionId || `session_${Date.now()}`;
      const connectedTools = buildToolsPayload(node.id, nodes, edges);
      const llmParamsWithTools = { ...llmParamsFromConfig, available_tools: connectedTools, session_id: currentSessionId };
      const payload = { chatInput: userMessage, sessionId: currentSessionId, llm_params: buildLlmParamsPayload(llmParamsWithTools, "connected_chat") };

      const response = await apiService.testChatTrigger(payload);

      onSetNodeOutput({ node_id: node.id, node_type: node.data.title, node_status: 'success', node_output: response });

      if (response?.status === 'success' && response.data?.llm_result?.llm_response) {
        const botMessage = response.data.llm_result.llm_response;
        setAgentChatHistory(prev => [...prev, { role: 'bot', content: botMessage }]);
        if (response.data.chat_result?.sessionId) {
          setAgentChatSessionId(response.data.chat_result.sessionId);
        }
      } else {
        const errorMessage = response?.data?.llm_result?.llm_response || response?.message || 'API returned an unexpected response.';
        throw new Error(errorMessage);
      }
    } catch (error) {
      const errorMessage = error.message || 'An unknown error occurred.';
      setAgentChatHistory(prev => [...prev, { role: 'bot', content: `Error: ${errorMessage}`, isError: true }]);
      onSetNodeOutput({
        node_id: node.id,
        node_type: node.data.title, node_status: 'error', node_output: { error: errorMessage }
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleAgentManualTestSend = async () => {
    if (isTesting) return;

    const promptMessage = nodeConfig.prompt_message || '';
    if (!promptMessage.trim()) {
      alert("Please enter a prompt message to test.");
      return;
    }

    setIsTesting(true);
    setAgentChatHistory(prev => [...prev, { role: 'user', content: promptMessage }]);

    try {
      const llmParamsFromConfig = nodeConfig.llm_params || {};
      const currentSessionId = agentChatSessionId || `session_${Date.now()}`;
      const connectedTools = buildToolsPayload(node.id, nodes, edges);
      const llmParamsWithTools = { ...llmParamsFromConfig, available_tools: connectedTools, session_id: currentSessionId };
      const payload = { chatInput: promptMessage, sessionId: currentSessionId, llm_params: buildLlmParamsPayload(llmParamsWithTools, "manual", promptMessage) };

      const response = await apiService.testChatTrigger(payload);

      onSetNodeOutput({ node_id: node.id, node_type: node.data.title, node_status: 'success', node_output: response });

      if (response?.status === 'success' && response.data?.llm_result?.llm_response) {
        const botMessage = response.data.llm_result.llm_response;
        setAgentChatHistory(prev => [...prev, { role: 'bot', content: botMessage }]);
        if (response.data.chat_result?.sessionId) {
          setAgentChatSessionId(response.data.chat_result.sessionId);
        }
      } else {
        throw new Error(response?.message || 'API returned an unexpected response.');
      }

    } catch (error) {
      const errorMessage = error.message || 'An unknown error occurred.';
      setAgentChatHistory(prev => [...prev, { role: 'bot', content: `Error: ${errorMessage}`, isError: true }]);
      onSetNodeOutput({ node_id: node.id, node_type: node.data.title, node_status: 'error', node_output: { error: errorMessage } });
    } finally {
      setIsTesting(false);
    }
  };


  const handleDeleteAccount = async () => { const integrationId = connectedOutlookAccounts[0]?.integration_id; if (!integrationId) { alert("Error: Could not find an account to disconnect."); return; } const accountName = connectedOutlookAccounts[0]?.username || `Account (${integrationId.substring(0, 8)}...)`; if (window.confirm(`Are you sure you want to disconnect the account: ${accountName}? This cannot be undone.`)) { try { await apiService.deleteOutlookAccount(integrationId); alert("Account disconnected successfully."); const response = await apiService.listOutlookAccounts(); setConnectedOutlookAccounts(response.accounts || []); handleConfigChange({ target: { name: 'integration_id', value: '' } }); } catch (error) { console.error("Failed to disconnect account:", error); alert(`Failed to disconnect account: ${error.message}`); } } };
  const renderImageUploadPanel = ({ acceptedFileTypes, fileUrlKey }) => {
    const handleFileSelect = (event) => {
      const file = event.target.files[0];
      if (file && file.type.startsWith('image/')) {
        setStagedFiles([file]);
      } else if (file) {
        alert(`Please select a valid image file (${acceptedFileTypes.join(', ')}).`);
      }
      if (event.target) event.target.value = null;
    };

    const handleUploadStagedFile = async () => {
      if (stagedFiles.length === 0) return;
      setIsUploading(true);
      try {
        if (!user || !user.org_id) {
          throw new Error("Cannot upload file: Organization ID is required.");
        }
        const result = await apiService.uploadFile(stagedFiles[0], user.org_id);
        if (result.status === 'success' && result.message.public_url) {
          const newImageUrl = result.message.public_url;
          const newConfig = { ...nodeConfig, [fileUrlKey]: newImageUrl };
          setNodeConfig(newConfig);
          onNodeDataChange(node.id, { config: newConfig });
          // Refresh the list of images in the KB after upload
          setRefreshTrigger(c => c + 1);
        } else {
          throw new Error(result.message || 'File upload failed to return a URL.');
        }
      } catch (error) {
        console.error('Image file upload failed:', error);
        alert(`Upload failed: ${error.message}`);
      } finally {
        setIsUploading(false);
        setStagedFiles([]);
      }
    };
    
    const handleSelectKBImage = (file) => {
      const newConfig = { ...nodeConfig, [fileUrlKey]: file.file_url };
      setNodeConfig(newConfig);
      onNodeDataChange(node.id, { config: newConfig });
    };

    const handleDragOver = (event) => { event.preventDefault(); if (!isUploading) setIsDragOver(true); };
    const handleDragLeave = () => setIsDragOver(false);
    const handleDrop = (event) => {
      event.preventDefault();
      setIsDragOver(false);
      if (isUploading) return;
      const file = Array.from(event.dataTransfer.files)[0];
      if (file && file.type.startsWith('image/')) {
        setStagedFiles([file]);
      } else if (file) {
        alert("Please drop a valid image file.");
      }
    };

    return (
      <>
        <div className="or-separator"><span>SOURCE IMAGE</span></div>

        <div className="form-group">
          <label>Image URL</label>
          <input
            type="text"
            name={fileUrlKey}
            placeholder="Paste URL or drop node output here"
            value={nodeConfig[fileUrlKey] || ''}
            onChange={handleConfigChange}
            onDrop={(e) => handleDropOnInput(e, fileUrlKey)}
            onDragOver={(e) => e.preventDefault()}
          />
        </div>

        

        {stagedFiles.length > 0 && (
          <div className="staged-files-section">
            <h4>Staged for Upload</h4>
            <div className="staged-files-list">
              <div className="file-chip staged">
                <span>{stagedFiles[0].name}</span>
                <button onClick={() => setStagedFiles([])} title="Cancel upload"><FiX /></button>
              </div>
            </div>
            <button className="upload-button upload-confirm-btn" style={{ width: '100%', marginTop: '10px' }} onClick={handleUploadStagedFile} disabled={isUploading}>
              {isUploading ? <><FiLoader className="spinner" /> Uploading...</> : <><FiUpload /> Upload & Use Image</>}
            </button>
          </div>
        )}

        
        
      </>
    );
  };
  const handleJsonTextChange = (e) => { const { name, value } = e.target; setJsonInputValues(prev => ({ ...prev, [name]: value })); };
  const handleJsonTextBlur = (e) => { const { name, value } = e.target; try { const parsed = JSON.parse(value); const newConfig = { ...nodeConfig, [name]: parsed }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); } catch (err) { console.error("Invalid JSON format for field:", name); alert(`Invalid JSON format in the '${name.replace(/_/g, ' ')}' field. Please correct it.`); } };
  const handleTestOutlookOperation = async () => { if (!nodeConfig.integration_id || !nodeConfig.operation) { alert("Please select an account and an operation first."); return; } setIsTesting(true); try { const payload = { ...nodeConfig }; const operation = payload.operation; delete payload.operation; const response = await apiService.executeOutlookOperation(operation, payload); onSetNodeOutput({ node_id: node.id, node_type: node.data.title || 'Outlook Node', node_status: 'success', node_output: response }); alert(`Successfully tested the '${operation}' operation! Check the "Node Output" tab for the result.`); } catch (error) { onSetNodeOutput({ node_id: node.id, node_type: node.data.title || 'Outlook Node', node_status: 'error', node_output: { error: error.message || 'An unknown error occurred.' } }); alert(`Error testing operation: ${error.message}`); } finally { setIsTesting(false); } };
  const renderOutputNodeContent = () => (<GenericTitledPanel node={node}><div className="form-container"><p style={{ marginBottom: '20px', lineHeight: '1.5', textAlign: 'center', color: '#666' }}><br />Click the button below to view the full output from the last execution.</p><button className="save-button" onClick={onShowOutput} disabled={!canShowOutput} title={canShowOutput ? "View the output of the last run" : "Run the workflow to generate an output."} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><FiFileText /> View Output</button></div></GenericTitledPanel>);
  const renderFileExtractPanel = () => {
    const fileTypes = [
      { value: 'pdf', label: 'PDF' },
      { value: 'docx', label: 'DOCX' },
      { value: 'excel', label: 'Excel' },
      { value: 'csv', label: 'CSV' },
      { value: 'text', label: 'Text' },
      { value: 'json', label: 'JSON' },
      { value: 'image', label: 'Image' },
    ];

    const handleAddUrl = async () => {
      if (!urlInputValue || !urlInputValue.trim()) {
        alert("Please enter a valid URL.");
        return;
      }
      setIsUploadingUrl(true);
      try {
        if (!user || !user.org_id) {
          throw new Error("Cannot add URL: Organization ID is required.");
        }
        const response = await apiService.uploadUrl(urlInputValue, user.org_id);
        if (response && response.message && response.message.public_url) {
          const newUrl = response.message.public_url;
          const currentPaths = nodeConfig.file_paths || [];
          const newConfig = { ...nodeConfig, file_paths: [...currentPaths, newUrl] };
          setNodeConfig(newConfig);
          onNodeDataChange(node.id, { config: newConfig });
          setUrlInputValue('');
          alert("URL added successfully.");
        } else {
          throw new Error(response.message || "Failed to get a URL from the server.");
        }
      } catch (error) {
        console.error('URL processing failed:', error);
        alert(`Failed to add URL: ${error.message}`);
      } finally {
        setIsUploadingUrl(false);
      }
    };

    const handleRemoveConfiguredFile = (urlToRemove) => {
      const currentPaths = nodeConfig.file_paths || [];
      const newPaths = currentPaths.filter(url => url !== urlToRemove);
      const newConfig = { ...nodeConfig, file_paths: newPaths };
      setNodeConfig(newConfig);
      onNodeDataChange(node.id, { config: newConfig });
    };

    const handleDropOnUrlInput = (event) => {
      event.preventDefault();
      const droppedData = event.dataTransfer.getData('application/json-path');
      if (droppedData) {
        const input = event.target;
        const start = input.selectionStart;
        const end = input.selectionEnd;
        const currentValue = input.value || '';
        const newValue = `${currentValue.substring(0, start)}${droppedData}${currentValue.substring(end)}`;
        setUrlInputValue(newValue);
        setTimeout(() => {
          input.selectionStart = input.selectionEnd = start + droppedData.length;
          input.focus();
        }, 0);
      }
    };

    return (
      <GenericTitledPanel node={node}>
        <div className="form-container">
          <div className="form-group">
            <label htmlFor="file-type-select">File Type for Extraction</label>
            <select
              id="file-type-select"
              name="file_type"
              value={nodeConfig.file_type || 'pdf'}
              onChange={handleConfigChange}
              className="file-type-dropdown"
            >
              {fileTypes.map(ft => (
                <option key={ft.value} value={ft.value}>{ft.label}</option>
              ))}
            </select>
          </div>

          <div className="form-group-rightpanel">
            <label>Configured URLs ({(nodeConfig.file_paths || []).length})</label>
            <div className="configured-files-list">
              {(nodeConfig.file_paths || []).length === 0 ? <p className="kb-empty">No URLs configured.</p> : (nodeConfig.file_paths || []).map((url, index) => (
                <div key={index} className="file-chip">
                  <FiLink />
                  <span title={url}>{decodeURIComponent(url.split('/').pop())}</span>
                  <button onClick={() => handleRemoveConfiguredFile(url)} title="Remove URL"><FiX /></button>
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label>Web URL</label>
            <div className="url-input-group">
              <input
                type="text"
                value={urlInputValue}
                onChange={(e) => setUrlInputValue(e.target.value)}
                placeholder="https://example.com or drop output key here"
                disabled={isUploadingUrl}
                onDrop={handleDropOnUrlInput}
                onDragOver={(e) => e.preventDefault()}
              />
              <button
                className="add-url-button"
                onClick={handleAddUrl}
                disabled={isUploadingUrl || !urlInputValue.trim()}
              >
                {isUploadingUrl ? <FiLoader className="spinner" /> : <FiPlusCircle />}
                <span>{isUploadingUrl ? 'Adding...' : 'Add'}</span>
              </button>
            </div>
          </div>
        </div>
      </GenericTitledPanel>
    );
  };

  const renderMultiFileUploadPanel = () => {
    const handleFilesSelect = (event) => {
      const files = Array.from(event.target.files);
      if (files.length > 0) setStagedFiles(prev => [...prev, ...files]);
      if (event.target) event.target.value = null;
    };

    const handleRemoveStagedFile = (indexToRemove) => setStagedFiles(prev => prev.filter((_, index) => index !== indexToRemove));

    //     const handleUploadStagedFiles = async () => {
    //         if (stagedFiles.length === 0) return;
    //         setIsUploading(true);
    //         try {
    //             if (!user || !user.org_id) {
    //     throw new Error("Cannot upload file: Organization ID is required.");
    // }
    // const result = await apiService.uploadFile(stagedFiles[0], user.org_id);

    //             onSetNodeOutput({
    //                 node_id: node.id,
    //                 node_type: node.type,
    //                 node_status: response.success ? 'success' : 'error',
    //                 node_output: response,
    //             });

    //             const successfulFiles = response.data?.files?.filter(f => f.db_saved && f.file_url) || [];

    //             if (successfulFiles.length > 0) {
    //                 const successfulUrls = successfulFiles.map(f => f.file_url);
    //                 const currentPaths = nodeConfig.file_paths || [];
    //                 const newConfig = { ...nodeConfig, file_paths: [...currentPaths, ...successfulUrls] };
    //                 setNodeConfig(newConfig);
    //                 onNodeDataChange(node.id, { config: newConfig });
    //             }
    //             if (response.data?.files) {
    //                 const kbResponse = await apiService.getFilesMetadata();
    //                 if (kbResponse.data) setKnowledgeBaseFiles(kbResponse.data);
    //             }
    //             if (response.data?.failed_uploads > 0) {
    //                 alert(`${response.data.failed_uploads} file(s) failed to upload. Please check the 'Node Output' panel for details.`);
    //             } else {
    //                 alert(`${successfulFiles.length} file(s) uploaded successfully. Check the 'Node Output' panel for details.`);
    //             }
    //         } catch (error) {
    //             console.error('File upload process failed:', error);
    //             alert(`File upload failed: ${error.message}`);
    //             onSetNodeOutput({
    //                 node_id: node.id,
    //                 node_type: node.type,
    //                 node_status: 'error',
    //                 node_output: { error: error.message }
    //             });
    //         } finally {
    //             setIsUploading(false);
    //             setStagedFiles([]);
    //         }
    //     };

    const handleUploadStagedFiles = async () => {
      if (stagedFiles.length === 0) return;
      setIsUploading(true);
      try {
        // Add a guard to ensure the user and org_id exist
        if (!user || !user.org_id) {
          throw new Error("Cannot upload files: Organization ID is required.");
        }
        // Pass the user.org_id to the apiService call
        const response = await apiService.uploadMultipleFiles(stagedFiles, user.org_id);

        onSetNodeOutput({
          node_id: node.id,
          node_type: node.type,
          node_status: response.success ? 'success' : 'error',
          node_output: response,
        });

        const successfulFiles = response.data?.files?.filter(f => f.db_saved && f.file_url) || [];

        if (successfulFiles.length > 0) {
          const successfulUrls = successfulFiles.map(f => f.file_url);
          const currentPaths = nodeConfig.file_paths || [];
          const newConfig = { ...nodeConfig, file_paths: [...currentPaths, ...successfulUrls] };
          setNodeConfig(newConfig);
          onNodeDataChange(node.id, { config: newConfig });
        }
        if (response.data?.files) {
          const kbResponse = await apiService.getFilesMetadata(user.org_id);
          if (kbResponse.data) setKnowledgeBaseFiles(kbResponse.data);
        }
        if (response.data?.failed_uploads > 0) {
          alert(`${response.data.failed_uploads} file(s) failed to upload. Please check the 'Node Output' panel for details.`);
        } else {
          alert(`${successfulFiles.length} file(s) uploaded successfully. Check the 'Node Output' panel for details.`);
        }
      } catch (error) {
        console.error('File upload process failed:', error);
        alert(`File upload failed: ${error.message}`);
        onSetNodeOutput({
          node_id: node.id,
          node_type: node.type,
          node_status: 'error',
          node_output: { error: error.message }
        });
      } finally {
        setIsUploading(false);
        setStagedFiles([]);
      }
    };

    const handleAddUrl = async () => {
      if (!urlInputValue || !urlInputValue.trim()) {
        alert("Please enter a valid URL.");
        return;
      }
      setIsUploadingUrl(true);
      try {
        if (!user || !user.org_id) {
          throw new Error("Cannot add URL: Organization ID is required.");
        }
        const response = await apiService.uploadUrl(urlInputValue, user.org_id);

        onSetNodeOutput({
          node_id: node.id,
          node_type: node.type,
          node_status: response.status,
          node_output: response,
        });

        if (response && response.status === 'success' && response.message && response.message.public_url) {
          const newUrl = response.message.public_url;
          const currentPaths = nodeConfig.file_paths || [];
          const newConfig = { ...nodeConfig, file_paths: [...currentPaths, newUrl] };
          setNodeConfig(newConfig);
          onNodeDataChange(node.id, { config: newConfig });
          setUrlInputValue('');
          alert("URL added successfully. Check the 'Node Output' panel for details.");
        } else {
          throw new Error(response.message || "Failed to get a URL from the server.");
        }
      } catch (error) {
        console.error('URL processing failed:', error);
        alert(`Failed to add URL: ${error.message}`);
        onSetNodeOutput({
          node_id: node.id,
          node_type: node.type,
          node_status: 'error',
          node_output: { error: error.message }
        });
      } finally {
        setIsUploadingUrl(false);
      }
    };

    const handleDropOnUrlInput = (event) => {
      event.preventDefault();
      const droppedData = event.dataTransfer.getData('application/json-path');
      if (droppedData) {
        const input = event.target;
        const start = input.selectionStart;
        const end = input.selectionEnd;
        const currentValue = input.value || '';
        const newValue = `${currentValue.substring(0, start)}${droppedData}${currentValue.substring(end)}`;
        setUrlInputValue(newValue);
        setTimeout(() => {
          input.selectionStart = input.selectionEnd = start + droppedData.length;
          input.focus();
        }, 0);
      }
    };

    const handleDragOver = (event) => { event.preventDefault(); if (!isUploading) setIsDragOver(true); };
    const handleDragLeave = (event) => { event.preventDefault(); setIsDragOver(false); };
    const handleDrop = (event) => {
      event.preventDefault();
      setIsDragOver(false);
      if (isUploading) return;
      const kbFileData = event.dataTransfer.getData('application/json');
      if (kbFileData) {
        try {
          const file = JSON.parse(kbFileData);
          if (file?.file_url) handleSelectKBFile(file);
        } catch (e) {
          console.error("Failed to parse dropped KB file data", e);
        }
        return;
      }
      const files = Array.from(event.dataTransfer.files);
      if (files.length > 0) setStagedFiles(prev => [...prev, ...files]);
    };

    const handleKBFileDragStart = (event, file) => { event.dataTransfer.setData('application/json', JSON.stringify(file)); event.dataTransfer.effectAllowed = 'copy'; setDraggingFileId(file.file_id); };
    const handleSelectKBFile = (file) => {
      const currentPaths = nodeConfig.file_paths || [];
      if (!currentPaths.includes(file.file_url)) {
        const newConfig = { ...nodeConfig, file_paths: [...currentPaths, file.file_url] };
        setNodeConfig(newConfig);
        onNodeDataChange(node.id, { config: newConfig });
      }
    };
    const handleRemoveConfiguredFile = (urlToRemove) => {
      const currentPaths = nodeConfig.file_paths || [];
      const newPaths = currentPaths.filter(url => url !== urlToRemove);
      const newConfig = { ...nodeConfig, file_paths: newPaths };
      setNodeConfig(newConfig);
      onNodeDataChange(node.id, { config: newConfig });
    };

    return (
      <GenericTitledPanel node={node}>
        <div className="form-container">
          <div className="form-group-rightpanel">
            <label>Configured Files & URLs ({(nodeConfig.file_paths || []).length})</label>
            <div className="configured-files-list">
              {(nodeConfig.file_paths || []).length === 0 ? <p className="kb-empty">No files or URLs configured.</p> : (nodeConfig.file_paths || []).map((url, index) => (
                <div key={index} className="file-chip">
                  <FiFileText />
                  <span title={url}>{decodeURIComponent(url.split('/').pop())}</span>
                  <button onClick={() => handleRemoveConfiguredFile(url)} title="Remove item"><FiX /></button>
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label>Add by Web URL</label>
            <div className="url-input-group">
              <input
                type="text"
                value={urlInputValue}
                onChange={(e) => setUrlInputValue(e.target.value)}
                placeholder="https://... or drop output key here"
                disabled={isUploadingUrl}
                onDrop={handleDropOnUrlInput}
                onDragOver={(e) => e.preventDefault()}
              />
              <button
                className="add-url-button"
                onClick={handleAddUrl}
                disabled={isUploadingUrl || !urlInputValue.trim()}
              >
                {isUploadingUrl ? <FiLoader className="spinner" /> : <FiPlusCircle />}
                <span>{isUploadingUrl ? 'Adding...' : 'Add'}</span>
              </button>
            </div>
          </div>

          <div className="or-separator"><span>OR</span></div>

          <div className={`form-group upload-area multiple ${isDragOver ? 'drag-over' : ''}`} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
            <input type="file" multiple ref={fileInputRef} onChange={handleFilesSelect} style={{ display: 'none' }} disabled={isUploading} />
            <input type="file" webkitdirectory="" ref={folderInputRef} onChange={handleFilesSelect} style={{ display: 'none' }} disabled={isUploading} />
            <p>Drag & Drop Files/Folders Here</p>
            <div className="upload-buttons-container">
              <button className="upload-button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>Choose Files</button>
              <button className="upload-button" onClick={() => folderInputRef.current?.click()} disabled={isUploading}>Choose Folder</button>
            </div>
          </div>
          {stagedFiles.length > 0 && (
            <div className="staged-files-section">
              <h4>Staged for Upload ({stagedFiles.length})</h4>
              <div className="staged-files-list">
                {stagedFiles.map((file, index) => (
                  <div key={`${file.name}-${index}`} className="file-chip staged">
                    <span>{file.name}</span>
                    <button onClick={() => handleRemoveStagedFile(index)} title="Cancel upload"><FiX /></button>
                  </div>
                ))}
              </div>
              <button className="upload-button upload-confirm-btn" style={{ width: '100%', marginTop: '10px' }} onClick={handleUploadStagedFiles} disabled={isUploading}>
                <FiUpload /> {isUploading ? `Uploading ${stagedFiles.length} files...` : `Upload ${stagedFiles.length} File(s)`}
              </button>
            </div>
          )}
          <div className="knowledge-base-section">
            <h4>Add from Knowledge Base</h4>
            {isLoadingKB ? <div className="kb-loading"><FiLoader className="spinner" /> Loading files...</div> : (
              <ul className="kb-file-list">
                {knowledgeBaseFiles.length > 0 ? knowledgeBaseFiles.map((file, index) => {
                  const isSelected = (nodeConfig.file_paths || []).includes(file.file_url);
                  return (
                    <li key={file.file_id} onClick={() => !isSelected && handleSelectKBFile(file)} title={isSelected ? "File is already selected" : "Click to add this file"} draggable="true" onDragStart={(e) => handleKBFileDragStart(e, file)} onDragEnd={() => setDraggingFileId(null)} className={`${isSelected ? 'selected' : ''} ${draggingFileId === file.file_id ? 'dragging' : ''}`}>
                      <span className="kb-file-counter">{index + 1}.</span>
                      <div className="kb-file-details">
                        <p><strong>File Name:</strong> <span>{file.file_name || 'Untitled File'}</span></p>
                        <p><strong>File Type:</strong> <span>{file.file_type || 'N/A'}</span></p>
                        <p><strong>Uploaded:</strong> <span>{new Date(file.upload_datetime).toLocaleString()}</span></p>
                      </div>
                    </li>
                  );
                }) : <p className="kb-empty">No files in knowledge base.</p>}
              </ul>
            )}
          </div>
        </div>
      </GenericTitledPanel>
    );
  };
  // THIS IS THE NEW, COMPLETE BLOCK WITH FULL MEMORY CONFIGURATION

  const renderAIAgentToolPanel = () => {
    const toggleAgentSection = (section) => setExpandedAgentSections(prev => ({ ...prev, [section]: !prev[section] }));
    const handleAgentConfigChange = (path, value) => {
      const newConfig = JSON.parse(JSON.stringify(nodeConfig));
      let current = newConfig; for (let i = 0; i < path.length - 1; i++) { current[path[i]] = current[path[i]] || {}; current = current[path[i]]; } current[path[path.length - 1]] = value;
      setNodeConfig(newConfig);
      onNodeDataChange(node.id, { config: newConfig });
    };

    // --- FULL MEMORY FUNCTIONS (COPIED FROM MAIN AGENT) ---
    const handleMemoryTypeChange = (value) => {
      const newConfig = JSON.parse(JSON.stringify(nodeConfig));
      newConfig.llm_params = newConfig.llm_params || {};
      newConfig.llm_params.memory_type = value;

      switch (value) {
        case 'working':
          newConfig.llm_params.memory_category = 'simple';
          newConfig.llm_params.params = {};
          break;
        case 'episodic_memory':
          newConfig.llm_params.memory_category = 'mysql';
          newConfig.llm_params.params = {};
          break;
        case 'semantiq':
          newConfig.llm_params.memory_category = 'milvus';
          newConfig.llm_params.params = {
            uri: "http://43.204.160.77:19530",
            collection_name: "document_store",
            mode: "query"
          };
          break;
        default:
          newConfig.llm_params.memory_category = 'simple';
          newConfig.llm_params.params = {};
      }
      setNodeConfig(newConfig);
      onNodeDataChange(node.id, { config: newConfig });
    };

    const handleMemoryCategoryChange = (value) => {
      handleAgentConfigChange(['llm_params', 'memory_category'], value);
      if (value === 'milvus') {
        handleAgentConfigChange(['llm_params', 'params'], {
          uri: "http://43.204.160.77:19530",
          collection_name: "document_store",
          mode: "query"
        })
      } else {
        handleAgentConfigChange(['llm_params', 'params'], {});
      }
    };

    const renderMemoryParams = () => {
      const llmParams = nodeConfig.llm_params || {};
      const params = llmParams.params || {};
      const category = llmParams.memory_category;

      const renderInput = (key, type = 'text', placeholder = '', value = '') => (
        <div className="form-group" key={key}>
          <label>{key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</label>
          <input type={type} placeholder={placeholder} value={params[key] === undefined ? value : params[key]} onChange={(e) => handleAgentConfigChange(['llm_params', 'params', key], type === 'number' ? parseInt(e.target.value, 10) : e.target.value)} />
        </div>
      );
      const renderPassword = (key) => (
        <div className="form-group" key={key}>
          <label>{key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</label>
          <input type='password' value={params[key] || ''} onChange={(e) => handleAgentConfigChange(['llm_params', 'params', key], e.target.value)} autoComplete="new-password" />
        </div>
      );
      const renderSelect = (key, options, defaultValue = '') => (
        <div className="form-group" key={key}>
          <label>{key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</label>
          <select value={params[key] === undefined ? defaultValue : params[key]} onChange={(e) => handleAgentConfigChange(['llm_params', 'params', key], e.target.value)}>
            {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
          </select>
        </div>
      );
      switch (category) {
        case 'redis': return <> {renderInput('host', 'text', 'localhost')} {renderInput('port', 'number', '', 6379)} {renderInput('db', 'number', '', 0)} </>;
        case 'mysql': return <> {renderInput('host', 'text', 'localhost')} {renderInput('port', 'number', '', 3306)} {renderInput('user')} {renderPassword('password')} {renderInput('database')} </>;
        case 'pgsql': return <> {renderInput('host', 'text', 'localhost')} {renderInput('port', 'number', '', 5432)} {renderInput('user')} {renderPassword('password')} {renderInput('database')} </>;
        case 'supabase': return <> {renderInput('url')} {renderPassword('anon_key')} </>;
        case 'milvus': return <> {renderInput('uri', 'text', 'http://43.204.160.77:19530')} {renderInput('collection_name')} {renderSelect('mode', ['store', 'query'], 'query')} </>;
        case 'qdrant': return <> {renderInput('url')} {renderPassword('api_key')} </>;
        case 'pinecone': return <> {renderPassword('api_key')} {renderInput('environment')} </>;
        case 'weaviate': return <> {renderInput('url')} {renderPassword('api_key')} </>;
        default: return <p className="kb-empty" style={{ marginTop: '10px' }}>No configuration required for this category.</p>;
      }
    };

    const llmProviders = ['groq', 'openai', 'byteplus'];

    return (
      <GenericTitledPanel node={node}>
        <div className="form-container">
          <div className="form-group"><label>Agent Name</label><input type="text" value={nodeConfig.agent_name || ''} onChange={(e) => handleAgentConfigChange(['agent_name'], e.target.value)} /></div>
          <div className="form-group"><label>Description</label><textarea rows="2" placeholder="Describe what this sub-agent does" value={nodeConfig.description || ''} onChange={(e) => handleAgentConfigChange(['description'], e.target.value)} /></div>

          <AgentSubNodePanel title="LLM Configuration" icon={<FiCpu size={16} />} isExpanded={expandedAgentSections.llm} onToggle={() => toggleAgentSection('llm')}>
            <div className="form-group"><label>LLM Provider</label><select value={nodeConfig.llm_params?.llm_provider || ''} onChange={e => handleAgentConfigChange(['llm_params', 'llm_provider'], e.target.value)}>{llmProviders.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}</select></div>
            <div className="form-group"><label>Model</label><input type="text" value={nodeConfig.llm_params?.model || ''} onChange={(e) => handleAgentConfigChange(['llm_params', 'model'], e.target.value)} /></div>
            <div className="form-group"><label>API Key</label><input type="password" value={nodeConfig.llm_params?.api_key || ''} onChange={(e) => handleAgentConfigChange(['llm_params', 'api_key'], e.target.value)} /></div>
            <div className="form-group"><label>Max Tokens</label><input type="number" value={nodeConfig.llm_params?.max_tokens || ''} onChange={(e) => handleAgentConfigChange(['llm_params', 'max_tokens'], e.target.value === '' ? null : parseInt(e.target.value, 10))} /></div>
            <div className="form-group"><label>Temperature</label><input type="number" step="0.1" min="0" max="1" value={nodeConfig.llm_params?.temperature || ''} onChange={(e) => handleAgentConfigChange(['llm_params', 'temperature'], e.target.value === '' ? null : parseFloat(e.target.value))} /></div>
          </AgentSubNodePanel>

          <AgentSubNodePanel title="Memory" icon={<FiArchive size={16} />} isExpanded={expandedAgentSections.memory} onToggle={() => toggleAgentSection('memory')}>
            <div className="form-group"><label>Memory Type</label>
              <select value={nodeConfig.llm_params?.memory_type || ''} onChange={e => handleMemoryTypeChange(e.target.value)}>
                <option value="working">Working Memory</option>
                <option value="episodic_memory">Episodic Memory</option>
                <option value="semantiq">Semantic Memory</option>
              </select>
            </div>
            {nodeConfig.llm_params?.memory_type === 'working_memory' && (
              <div className="form-group"><label>Memory Category</label>
                <select value={nodeConfig.llm_params.memory_category || ''} onChange={e => handleMemoryCategoryChange(e.target.value)}>
                  <option value="simple">Simple</option>
                  <option value="redis">Redis</option>
                </select>
              </div>
            )}
            {nodeConfig.llm_params?.memory_type === 'episodic_memory' && (
              <div className="form-group"><label>Memory Category</label>
                <select value={nodeConfig.llm_params.memory_category || ''} onChange={e => handleMemoryCategoryChange(e.target.value)}>
                  <option value="mysql">MySQL</option>
                  <option value="pgsql">PostgreSQL</option>
                  <option value="supabase">Supabase</option>
                </select>
              </div>
            )}
            {nodeConfig.llm_params?.memory_type === 'semantiq' && (
              <div className="form-group"><label>Memory Category</label>
                <select value={nodeConfig.llm_params.memory_category || ''} onChange={e => handleMemoryCategoryChange(e.target.value)}>
                  <option value="milvus">Milvus</option>
                  <option value="qdrant">Qdrant</option>
                  <option value="pinecone">Pinecone</option>
                  <option value="weaviate">Weaviate</option>
                </select>
              </div>
            )}
            {renderMemoryParams()}
          </AgentSubNodePanel>
        </div>
      </GenericTitledPanel>
    );
  };

  const renderTextNodeContent = () => (<GenericTitledPanel node={node}><div className="form-group-right-panel"><label htmlFor="text-content">Content</label>{isEditingText ? (<><textarea id="text-content" rows="10" value={textContent} onChange={(e) => setTextContent(e.target.value)} placeholder="Enter text..."></textarea><button className="save-button" onClick={handleSaveText}>Save</button></>) : (<><div className="text-display-box"><pre>{node.data.text || 'No text set.'}</pre></div><button className="edit-button" onClick={() => setIsEditingText(true)}>Edit</button></>)}</div></GenericTitledPanel>);
  const renderWebhookTriggerNodeContent = () => { const handleLocalConfigChange = (e) => { const { name, value } = e.target; const newConfig = { ...nodeConfig, [name]: value }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); }; return (<GenericTitledPanel node={node}><div className="form-container"><div className="form-group"><label>Method</label><select name="method" value={nodeConfig.method || 'POST'} onChange={handleLocalConfigChange}><option value="GET">GET</option><option value="POST">POST</option></select></div><div className="form-group"><label>Content Type</label><select name="content_type" value={nodeConfig.content_type || 'application/json'} onChange={handleLocalConfigChange}><option value="application/json">application/json</option><option value="text/plain">text/plain</option></select></div><div className="form-group"><label>Endpoint URL</label><input type="text" name="endpoint_url" value={nodeConfig.endpoint_url || ''} onChange={handleLocalConfigChange} placeholder="e.g., /my-webhook-endpoint" /></div></div></GenericTitledPanel>); };
  const renderScheduleTriggerNodeContent = () => { const handleLocalConfigChange = (e) => { const { name, value, type } = e.target; const newConfig = { ...nodeConfig, [name]: type === 'number' ? parseInt(value, 10) || 0 : value }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); }; const handleTimeChange = (index, field, value) => { const currentTimes = Array.isArray(nodeConfig.trigger_times) ? nodeConfig.trigger_times : []; const newTimes = [...currentTimes]; let numValue = parseInt(value, 10); if (isNaN(numValue)) numValue = 0; if (field === 'hour') numValue = Math.max(0, Math.min(23, numValue)); else numValue = Math.max(0, Math.min(59, numValue)); newTimes[index] = { ...newTimes[index], [field]: numValue }; const newConfig = { ...nodeConfig, trigger_times: newTimes }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); }; const addTime = () => { const currentTimes = Array.isArray(nodeConfig.trigger_times) ? nodeConfig.trigger_times : []; const newTimes = [...currentTimes, { hour: 0, minute: 0, second: 0 }]; const newConfig = { ...nodeConfig, trigger_times: newTimes }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); }; const removeTime = (index) => { const currentTimes = Array.isArray(nodeConfig.trigger_times) ? nodeConfig.trigger_times : []; const newTimes = currentTimes.filter((_, i) => i !== index); const newConfig = { ...nodeConfig, trigger_times: newTimes }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); }; return (<GenericTitledPanel node={node}><div className="form-container"><div className="form-group"><label>Schedule Type</label><select name="schedule_type" value={nodeConfig.schedule_type || 'daily'} onChange={handleLocalConfigChange}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div><div className="form-group"><label>Timezone</label><select name="timezone" value={nodeConfig.timezone || 'Asia/Kolkata'} onChange={handleLocalConfigChange}>{TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}</select></div><div className="form-group"><label>Max Runs</label><input type="number" name="max_runs" min="0" value={nodeConfig.max_runs ?? 1} onChange={handleLocalConfigChange} /></div><div className="form-group"><label>Trigger Times (HH:MM:SS)</label>{(nodeConfig.trigger_times || []).map((time, index) => (<div key={index} className="multi-input-row"><input type="number" value={time.hour ?? 0} onChange={(e) => handleTimeChange(index, 'hour', e.target.value)} placeholder="HH" min="0" max="23" /><span>:</span><input type="number" value={time.minute ?? 0} onChange={(e) => handleTimeChange(index, 'minute', e.target.value)} placeholder="MM" min="0" max="59" /><span>:</span><input type="number" value={time.second ?? 0} onChange={(e) => handleTimeChange(index, 'second', e.target.value)} placeholder="SS" min="0" max="59" /><button className="remove-time-btn" onClick={() => removeTime(index)} title="Remove time"><FiX /></button></div>))}<button className="add-time-btn" onClick={addTime}>+ Add Time</button></div></div></GenericTitledPanel>); };
  const renderOcrNodeContent = () => { const handleFileSelectForOcr = (event) => { const file = event.target.files[0]; if (file?.type.startsWith('image/')) { setStagedFiles([file]); } else if (file) { alert("Please select a valid image file (e.g., PNG, JPG, JPEG)."); } if (event.target) event.target.value = null; }; const handleUploadForOcr = async () => { if (stagedFiles.length === 0) return; setIsUploading(true); try { const result = await apiService.uploadFile(stagedFiles[0]); if (result.status === 'success' && result.message.public_url) { const newImageUrl = result.message.public_url; const newConfig = { ...nodeConfig, image_input: newImageUrl }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); } else { throw new Error(result.message || 'File upload failed to return a URL.'); } } catch (error) { console.error('OCR file upload failed:', error); alert(`Upload failed: ${error.message}`); } finally { setIsUploading(false); setStagedFiles([]); } }; const handleDragOver = (event) => { event.preventDefault(); if (!isUploading) setIsDragOver(true); }; const handleDragLeave = (event) => { event.preventDefault(); setIsDragOver(false); }; const handleDrop = (event) => { event.preventDefault(); setIsDragOver(false); if (isUploading) return; const file = Array.from(event.dataTransfer.files)[0]; if (file?.type.startsWith('image/')) { setStagedFiles([file]); } else if (file) { alert("Please drop a valid image file."); } }; return (<GenericTitledPanel node={node}><div className="form-container"><div className="form-group"><label>API Key</label><input type="password" name="api_key" value={nodeConfig.api_key || ''} onChange={handleConfigChange} autoComplete="new-password" /></div><div className="form-group"><label>Model</label><input type="text" name="model" value={nodeConfig.model || ''} onChange={handleConfigChange} /></div><div className="or-separator"><span>SOURCE IMAGE</span></div><div className="form-group"><label>Image URL</label><input type="text" name="image_input" placeholder="Paste URL or drop node output here" value={nodeConfig.image_input || ''} onChange={handleConfigChange} onDrop={(e) => handleDropOnInput(e, 'image_input')} onDragOver={(e) => e.preventDefault()} /></div><div className="or-separator"><span>OR</span></div><div className={`form-group upload-area ${isDragOver ? 'drag-over' : ''}`} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}><input type="file" ref={fileInputRef} onChange={handleFileSelectForOcr} style={{ display: 'none' }} accept="image/*" /><p>Upload Image File</p><div className="upload-buttons-container"><button className="upload-button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>Choose Image</button></div></div>{stagedFiles.length > 0 && (<div className="staged-files-section"><h4>Staged for Upload</h4><div className="staged-files-list"><div className="file-chip staged"><span>{stagedFiles[0].name}</span><button onClick={() => setStagedFiles([])} title="Cancel upload"><FiX /></button></div></div><button className="upload-button upload-confirm-btn" style={{ width: '100%', marginTop: '10px' }} onClick={handleUploadForOcr} disabled={isUploading}>{isUploading ? <><FiLoader className="spinner" /> Uploading...</> : <><FiUpload /> Upload & Use Image</>}</button></div>)}</div></GenericTitledPanel>); };
  const renderVlmNodeContent = () => { const handleFileSelectForVlm = (event) => { const file = event.target.files[0]; if (file?.type.startsWith('image/')) { setStagedFiles([file]); } else if (file) { alert("Please select a valid image file (e.g., PNG, JPG, JPEG)."); } if (event.target) event.target.value = null; }; const handleUploadForVlm = async () => { if (stagedFiles.length === 0) return; setIsUploading(true); try { const result = await apiService.uploadFile(stagedFiles[0]); if (result.status === 'success' && result.message.public_url) { const newImageUrl = result.message.public_url; const newConfig = { ...nodeConfig, file_url: newImageUrl }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); } else { throw new Error(result.message || 'File upload failed to return a URL.'); } } catch (error) { console.error('VLM file upload failed:', error); alert(`Upload failed: ${error.message}`); } finally { setIsUploading(false); setStagedFiles([]); } }; const handleDragOver = (event) => { event.preventDefault(); if (!isUploading) setIsDragOver(true); }; const handleDragLeave = (event) => { event.preventDefault(); setIsDragOver(false); }; const handleDrop = (event) => { event.preventDefault(); setIsDragOver(false); if (isUploading) return; const file = Array.from(event.dataTransfer.files)[0]; if (file?.type.startsWith('image/')) { setStagedFiles([file]); } else if (file) { alert("Please drop a valid image file."); } }; return (<GenericTitledPanel node={node}><div className="form-container"><div className="form-group"><label>API Key</label><input type="password" name="api_key" value={nodeConfig.api_key || ''} onChange={handleConfigChange} autoComplete="new-password" /></div><div className="form-group"><label>API Endpoint</label><input type="text" name="api_endpoint" placeholder="https://..." value={nodeConfig.api_endpoint || ''} onChange={handleConfigChange} /></div><div className="form-group"><label>Model</label><input type="text" name="model" value={nodeConfig.model || ''} onChange={handleConfigChange} /></div><div className="form-group"><label>Prompt</label><textarea name="prompt" rows="3" value={nodeConfig.prompt || ''} onChange={handleConfigChange}></textarea></div><div className="or-separator"><span>SOURCE IMAGE</span></div><div className="form-group"><label>Image URL</label><input type="text" name="file_url" placeholder="Paste URL or drop node output here" value={nodeConfig.file_url || ''} onChange={handleConfigChange} onDrop={(e) => handleDropOnInput(e, 'file_url')} onDragOver={(e) => e.preventDefault()} /></div><div className="or-separator"><span>OR</span></div><div className={`form-group upload-area ${isDragOver ? 'drag-over' : ''}`} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}><input type="file" ref={fileInputRef} onChange={handleFileSelectForVlm} style={{ display: 'none' }} accept="image/*" /><p>Upload Image File</p><div className="upload-buttons-container"><button className="upload-button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>Choose Image</button></div></div>{stagedFiles.length > 0 && (<div className="staged-files-section"><h4>Staged for Upload</h4><div className="staged-files-list"><div className="file-chip staged"><span>{stagedFiles[0].name}</span><button onClick={() => setStagedFiles([])} title="Cancel upload"><FiX /></button></div></div><button className="upload-button upload-confirm-btn" style={{ width: '100%', marginTop: '10px' }} onClick={handleUploadForVlm} disabled={isUploading}>{isUploading ? <><FiLoader className="spinner" /> Uploading...</> : <><FiUpload /> Upload & Use Image</>}</button></div>)}</div></GenericTitledPanel>); };

  // const renderItiNodeContent = () => {
  //   return (
  //     <GenericTitledPanel node={node}>
  //       <div className="form-container">
  //         <div className="form-group">
  //           <label>API Key</label>
  //           <input type="password" name="api_key" value={nodeConfig.api_key || ''} onChange={handleConfigChange} autoComplete="new-password" />
  //         </div>
  //         <div className="form-group">
  //           <label>API Endpoint</label>
  //           <input type="text" name="api_endpoint" placeholder="https://..." value={nodeConfig.api_endpoint || ''} onChange={handleConfigChange} />
  //         </div>
  //         <div className="form-group">
  //           <label>Model</label>
  //           <input type="text" name="model" value={nodeConfig.model || ''} onChange={handleConfigChange} />
  //         </div>
  //         <div className="form-group">
  //           <label>Prompt</label>
  //           <textarea name="prompt" rows="3" placeholder="Describe the changes to make..." value={nodeConfig.prompt || ''} onChange={handleConfigChange}></textarea>
  //         </div>
          
  //         {/* Use the new reusable image panel */}
  //         {renderImageUploadPanel({
  //           acceptedFileTypes: ['image/png', 'image/jpeg', 'image/jpg'],
  //           fileUrlKey: 'file_url' // This is the key in the node's config to update
  //         })}

  //       </div>
  //     </GenericTitledPanel>
  //   );
  // };


// src/components/RightPanel.js

  const renderItiNodeContent = () => {
    return (
      <GenericTitledPanel node={node}>
        <div className="form-container">
          <div className="form-group">
            <label>API Key</label>
            <input type="password" name="api_key" value={nodeConfig.api_key || ''} onChange={handleConfigChange} autoComplete="new-password" />
          </div>
          <div className="form-group">
            <label>API Endpoint</label>
            <input type="text" name="api_endpoint" placeholder="https://..." value={nodeConfig.api_endpoint || ''} onChange={handleConfigChange} />
          </div>
          <div className="form-group">
            <label>Model</label>
            <input type="text" name="model" value={nodeConfig.model || ''} onChange={handleConfigChange} />
          </div>
          <div className="form-group">
            <label>Prompt</label>
            <textarea name="prompt" rows="3" placeholder="Describe the changes to make..." value={nodeConfig.prompt || ''} onChange={handleConfigChange}></textarea>
          </div>
          
          {/* Use the new reusable image panel with an EXTENDED list of file types */}
          {renderImageUploadPanel({
            acceptedFileTypes: [
              'image/png', 
              'image/jpeg', 
              'image/jpg',
              'image/pdf',
             
            ],
            fileUrlKey: 'file_url'
          })}

        </div>
      </GenericTitledPanel>
    );
  };
  
  const renderSpeechToTextNodeContent = () => { const handleFileSelectForStt = (event) => { const file = event.target.files[0]; if (file?.type.startsWith('audio/')) setStagedFiles([file]); else if (file) alert("Please select a valid audio file (e.g., MP3, WAV, OGG)."); if (event.target) event.target.value = null; }; const handleUploadForStt = async () => { if (stagedFiles.length === 0) return; setIsUploading(true); try { const result = await apiService.uploadFile(stagedFiles[0]); if (result.status === 'success' && result.message.public_url) { const newAudioUrl = result.message.public_url; const newConfig = { ...nodeConfig, file_url: newAudioUrl }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); const response = await apiService.getFilesMetadata(['.mp3', '.wav', '.ogg', '.m4a']); if (response.data) setKnowledgeBaseAudio(response.data); } else { throw new Error(result.message || 'File upload failed to return a URL.'); } } catch (error) { console.error('STT file upload failed:', error); alert(`Upload failed: ${error.message}`); } finally { setIsUploading(false); setStagedFiles([]); } }; const handleSelectKBAudio = (file) => { const syntheticEvent = { target: { name: 'file_url', value: file.file_url } }; handleConfigChange(syntheticEvent); }; const handleDragOver = (event) => { event.preventDefault(); if (!isUploading) setIsDragOver(true); }; const handleDragLeave = (event) => { event.preventDefault(); setIsDragOver(false); }; const handleDrop = (event) => { event.preventDefault(); setIsDragOver(false); if (isUploading) return; const file = Array.from(event.dataTransfer.files)[0]; if (file?.type.startsWith('audio/')) setStagedFiles([file]); else if (file) alert("Please drop a valid audio file (e.g., MP3, WAV, OGG)."); }; return (<GenericTitledPanel node={node}><div className="form-container"><div className="form-group"><label>API Key</label><input type="password" name="api_key" value={nodeConfig.api_key || ''} onChange={handleConfigChange} autoComplete="new-password" /></div><div className="form-group"><label>Model</label><input type="text" name="model" value={nodeConfig.model || ''} onChange={handleConfigChange} /></div><div className="or-separator"><span>SOURCE AUDIO</span></div><div className="form-group"><label>Audio URL</label><input type="text" name="file_url" placeholder="Paste source audio URL here" value={nodeConfig.file_url || ''} onChange={handleConfigChange} /></div><div className="or-separator"><span>OR</span></div><div className={`form-group upload-area ${isDragOver ? 'drag-over' : ''}`} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}><input type="file" ref={fileInputRef} onChange={handleFileSelectForStt} style={{ display: 'none' }} accept="audio/*" /><p>Upload Audio File</p><div className="upload-buttons-container"><button className="upload-button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>Choose Audio</button></div></div>{stagedFiles.length > 0 && (<div className="staged-files-section"><h4>Staged for Upload</h4><div className="staged-files-list"><div className="file-chip staged"><span>{stagedFiles[0].name}</span><button onClick={() => setStagedFiles([])} title="Cancel upload"><FiX /></button></div></div><button className="upload-button upload-confirm-btn" style={{ width: '100%', marginTop: '10px' }} onClick={handleUploadForStt} disabled={isUploading}>{isUploading ? <><FiLoader className="spinner" /> Uploading...</> : <><FiUpload /> Upload & Use Audio</>}</button></div>)}<div className="or-separator"><span>OR</span></div><div className="knowledge-base-section">
  <h4>Select from Knowledge Base</h4>{isLoadingKBAudio ? <div className="kb-loading"><FiLoader className="spinner" /> Loading audio files...</div> : (<ul className="kb-file-list">{knowledgeBaseAudio.length > 0 ? knowledgeBaseAudio.map((file, index) => { const isSelected = nodeConfig.file_url === file.file_url; return (<li key={file.file_id} onClick={() => handleSelectKBAudio(file)} title={isSelected ? "Audio is already selected" : "Click to select this audio file"} className={`${isSelected ? 'selected' : ''}`}><span className="kb-file-counter">{index + 1}.</span><div className="kb-file-details"><p><strong>File Name:</strong> <span>{file.file_name || 'Untitled File'}</span></p></div></li>); }) : <p className="kb-empty">No compatible audio files in knowledge base.</p>}</ul>)}</div></div></GenericTitledPanel>); };
  const renderAIAgentPanel = () => {
    const toggleAgentSection = (section) => setExpandedAgentSections(prev => ({ ...prev, [section]: !prev[section] })); const handleAgentConfigChange = (path, value) => {
      const newConfig = JSON.parse(JSON.stringify(nodeConfig));
      let current = newConfig; for (let i = 0; i < path.length - 1; i++) { current[path[i]] = current[path[i]] || {}; current = current[path[i]]; } current[path[path.length - 1]] = value;
      setNodeConfig(newConfig); const dataToUpdate = { config: newConfig }; if (path.length === 1 && path[0] === 'agent_name') dataToUpdate.title = value || 'AI Agent'; onNodeDataChange(node.id, dataToUpdate);
    }; const handleDropOnTextarea = (event, path) => { event.preventDefault(); const droppedData = event.dataTransfer.getData('application/json-path'); if (droppedData) { const textarea = event.target; const start = textarea.selectionStart; const end = textarea.selectionEnd; const currentValue = textarea.value; const newValue = `${currentValue.substring(0, start)}${droppedData}${currentValue.substring(end)}`; handleAgentConfigChange(path, newValue); setTimeout(() => { textarea.selectionStart = textarea.selectionEnd = start + droppedData.length; textarea.focus(); }, 0); } };
    // const handleMemoryTypeChange = (value) => {
    //     const newConfig = JSON.parse(JSON.stringify(nodeConfig));
    //     newConfig.llm_params = newConfig.llm_params || {};
    //     newConfig.llm_params.memory_type = value;
    //     newConfig.llm_params.params = {}; 

    //     switch (value) {
    //         case 'working':
    //             newConfig.llm_params.memory_category = 'simple';
    //             break;
    //         case 'episodic_memory':
    //             newConfig.llm_params.memory_category = 'mysql';
    //             break;
    //         case 'semantiq':
    //             newConfig.llm_params.memory_category = 'milvus';
    //             // Set the COMPLETE default object for Milvus
    //             newConfig.llm_params.params = {
    //                 uri: "http://43.204.160.77:19530",
    //                 collection_name: "document_store",
    //                 mode: "query"
    //             };
    //             break;
    //         default:
    //             newConfig.llm_params.memory_category = 'simple';
    //     }
    //     setNodeConfig(newConfig);
    //     onNodeDataChange(node.id, { config: newConfig });
    // };
    const handleMemoryTypeChange = (value) => {
      const newConfig = JSON.parse(JSON.stringify(nodeConfig));
      newConfig.llm_params = newConfig.llm_params || {};
      newConfig.llm_params.memory_type = value;

      // Set default category and params based on the new memory type
      switch (value) {
        case 'working':
          newConfig.llm_params.memory_category = 'simple';
          newConfig.llm_params.params = {};
          break;
        case 'episodic_memory':
          newConfig.llm_params.memory_category = 'mysql';
          newConfig.llm_params.params = {};
          break;
        case 'semantiq':
          newConfig.llm_params.memory_category = 'milvus';
          // This is the key part: set the COMPLETE default object for Milvus
          newConfig.llm_params.params = {
            uri: "http://43.204.160.77:19530",
            collection_name: "document_store",
            mode: "query"
          };
          break;
        default:
          newConfig.llm_params.memory_category = 'simple';
          newConfig.llm_params.params = {};
      }
      setNodeConfig(newConfig);
      onNodeDataChange(node.id, { config: newConfig });
    };

    const handleMemoryCategoryChange = (value) => {
      handleAgentConfigChange(['llm_params', 'memory_category'], value);
      // Set default params based on the newly selected category
      if (value === 'milvus') {
        // Set the COMPLETE default object for Milvus
        handleAgentConfigChange(['llm_params', 'params'], {
          uri: "http://43.204.160.77:19530",
          collection_name: "document_store",
          mode: "query"
        })
      } else {
        // Clear params for other categories
        handleAgentConfigChange(['llm_params', 'params'], {});
      }
    };

    const renderMemoryParams = () => {
      const llmParams = nodeConfig.llm_params || {};
      const params = llmParams.params || {};
      const category = llmParams.memory_category;

      const renderInput = (key, type = 'text', placeholder = '', value = '') => (
        <div className="form-group" key={key}>
          <label>{key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</label>
          <input
            type={type}
            placeholder={placeholder}
            value={params[key] === undefined ? value : params[key]}
            onChange={(e) => handleAgentConfigChange(['llm_params', 'params', key], type === 'number' ? parseInt(e.target.value, 10) : e.target.value)}
          />
        </div>
      );

      const renderPassword = (key) => (
        <div className="form-group" key={key}>
          <label>{key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</label>
          <input
            type='password'
            value={params[key] || ''}
            onChange={(e) => handleAgentConfigChange(['llm_params', 'params', key], e.target.value)}
            autoComplete="new-password"
          />
        </div>
      );

      const renderSelect = (key, options, defaultValue = '') => (
        <div className="form-group" key={key}>
          <label>{key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</label>
          <select
            value={params[key] === undefined ? defaultValue : params[key]}
            onChange={(e) => handleAgentConfigChange(['llm_params', 'params', key], e.target.value)}
          >
            {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
          </select>
        </div>
      );

      switch (category) {
        case 'redis':
          return <> {renderInput('host', 'text', 'localhost')} {renderInput('port', 'number', '', 6379)} {renderInput('db', 'number', '', 0)} </>;

        case 'mysql':
          return <> {renderInput('host', 'text', 'localhost')} {renderInput('port', 'number', '', 3306)} {renderInput('user')} {renderPassword('password')} {renderInput('database')} </>;
        case 'pgsql':
          return <> {renderInput('host', 'text', 'localhost')} {renderInput('port', 'number', '', 5432)} {renderInput('user')} {renderPassword('password')} {renderInput('database')} </>;
        case 'supabase':
          return <> {renderInput('url')} {renderPassword('anon_key')} </>;

        case 'milvus':
          return <>
            {renderInput('uri', 'text', 'http://43.204.160.77:19530')}
            {renderInput('collection_name')}
            {renderSelect('mode', ['store', 'query'], 'query')}
          </>;
        case 'qdrant':
          return <> {renderInput('url')} {renderPassword('api_key')} </>;
        case 'pinecone':
          return <> {renderPassword('api_key')} {renderInput('environment')} </>;
        case 'weaviate':
          return <> {renderInput('url')} {renderPassword('api_key')} </>;

        default:
          return <p className="kb-empty" style={{ marginTop: '10px' }}>No configuration required for this category.</p>;
      }
    };

    const llmProviders = ['groq', 'openai', 'byteplus'];

    return (
      <GenericTitledPanel node={node}>
        <div className="form-container">
          <div className="form-group"><label>Agent Name</label><input type="text" value={nodeConfig.agent_name || ''} onChange={(e) => handleAgentConfigChange(['agent_name'], e.target.value)} /></div><div className="form-group"><label>Description</label><textarea rows="2" value={nodeConfig.description || ''} onChange={(e) => handleAgentConfigChange(['description'], e.target.value)} /></div><hr className="agent-hr" /><div className="form-group"><label>Source Type</label><select value={nodeConfig.source_type || 'manual'} onChange={e => handleAgentConfigChange(['source_type'], e.target.value)}>
            <option value="manual">Manual</option>
            <option value="connected_chat">Connected Chat</option>
            {/* <option value="from_input">From Previous Node</option> */}
            </select></div>
          {nodeConfig.source_type === 'manual' && (
            <div className="form-group">
              <label>Prompt Message</label>
              <textarea rows="6" value={nodeConfig.prompt_message || ''} onChange={(e) => handleAgentConfigChange(['prompt_message'], e.target.value)} placeholder="Enter the full prompt for the agent... You can drag & drop values from 'Node Output'." onDrop={(e) => handleDropOnTextarea(e, ['prompt_message'])} onDragOver={(e) => e.preventDefault()} />
              <button className="save-button test-operation-button" style={{ width: '100%', marginTop: '10px' }} onClick={handleAgentManualTestSend} disabled={isTesting}>
                {isTesting ? <FiLoader className="spinner" /> : <FiCpu />}
                {isTesting ? 'Testing...' : 'Test Manual Prompt'}
              </button>
              <div className="agent-test-chat-wrapper" style={{ marginTop: '15px' }}>
                <div className="chat-history" ref={chatContainerRef}>
                  {agentChatHistory.map((msg, index) => (
                    <div key={index} className={`chat-message ${msg.role} ${msg.isError ? 'error' : ''}`}>
                      <pre>{msg.content}</pre>
                    </div>
                  ))}
                  {isTesting && (
                    <div className="chat-message bot loading">
                      <span></span><span></span><span></span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}





          {nodeConfig.source_type === 'connected_chat' && (
            <div className="agent-test-chat-wrapper" style={{ marginTop: '15px' }}>
              <p className="form-group-description">Test the agent by sending messages as if you were in a chat conversation.</p>
              <div className="chat-history" ref={chatContainerRef}>
                {agentChatHistory.map((msg, index) => (
                  <div key={index} className={`chat-message ${msg.role} ${msg.isError ? 'error' : ''}`}>
                    <pre>{msg.content}</pre>
                  </div>
                ))}
                {isTesting && (
                  <div className="chat-message bot loading">
                    <span></span><span></span><span></span>
                  </div>
                )}
              </div>
              <form className="chat-input-form" onSubmit={handleAgentChatTestSend}>
                <input
                  type="text"
                  placeholder="Type a test message to the agent..."
                  value={agentTestInputValue}
                  onChange={(e) => setAgentTestInputValue(e.target.value)}
                  disabled={isTesting}
                  onDrop={handleDropOnAgentChatInput}
                  onDragOver={handleDragOverDefault}
                />
                <button type="submit" disabled={isTesting || !agentTestInputValue.trim()}>
                  <FiSend />
                </button>
              </form>
            </div>
          )}











          {nodeConfig.source_type === 'from_input' && (<> <div className="form-group"><label>Prompt Message</label><textarea rows="6" value={nodeConfig.prompt_message || ''} onChange={(e) => handleAgentConfigChange(['prompt_message'], e.target.value)} placeholder="Enter a prompt template..." /></div> <div className="form-group">
            <label>Input from Previous Node (Test Data)</label>
            <textarea rows="4" value={nodeConfig.input_data || ''} onChange={(e) => handleAgentConfigChange(['input_data'], e.target.value)} placeholder="Paste sample data that would come from a previous node to test this agent..." /></div> </>)}
          <AgentSubNodePanel title="LLM Configuration" icon={<FiCpu size={16} />} isExpanded={expandedAgentSections.llm} onToggle={() => toggleAgentSection('llm')}><div className="form-group"><label>LLM Provider</label><select value={nodeConfig.llm_params?.llm_provider || ''} onChange={e => handleAgentConfigChange(['llm_params', 'llm_provider'], e.target.value)}>{llmProviders.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}</select></div><div className="form-group"><label>Model</label><input type="text" value={nodeConfig.llm_params?.model || ''} onChange={(e) => handleAgentConfigChange(['llm_params', 'model'], e.target.value)} /></div><div className="form-group"><label>API Key</label><input type="password" value={nodeConfig.llm_params?.api_key || ''} onChange={(e) => handleAgentConfigChange(['llm_params', 'api_key'], e.target.value)} /></div>
            <div className="form-group"><label>Max Tokens</label><input type="number" value={nodeConfig.llm_params?.max_tokens || ''} onChange={(e) => handleAgentConfigChange(['llm_params', 'max_tokens'], e.target.value === '' ? null : parseInt(e.target.value, 10))} /></div>
            <div className="form-group"><label>Temperature</label><input type="number" step="0.1" min="0" max="1" value={nodeConfig.llm_params?.temperature || ''} onChange={(e) => handleAgentConfigChange(['llm_params', 'temperature'], e.target.value === '' ? null : parseFloat(e.target.value))} /></div>
          </AgentSubNodePanel>
          <AgentSubNodePanel title="Memory" icon={<FiArchive size={16} />} isExpanded={expandedAgentSections.memory} onToggle={() => toggleAgentSection('memory')}>
            <div className="form-group"><label>Memory Type</label>
              <select value={nodeConfig.llm_params?.memory_type || ''} onChange={e => handleMemoryTypeChange(e.target.value)}>
                <option value="working">Working Memory</option>
                <option value="episodic_memory">Episodic Memory</option>
                <option value="semantiq">Semantic Memory</option>
              </select>
            </div>
            {nodeConfig.llm_params?.memory_type === 'working_memory' && (
              <div className="form-group"><label>Memory Category</label>
                <select value={nodeConfig.llm_params.memory_category || ''} onChange={e => handleMemoryCategoryChange(e.target.value)}>
                  <option value="simple">Simple</option>
                  <option value="redis">Redis</option>
                </select>
              </div>
            )}
            {nodeConfig.llm_params?.memory_type === 'episodic_memory' && (
              <div className="form-group"><label>Memory Category</label>
                <select value={nodeConfig.llm_params.memory_category || ''} onChange={e => handleMemoryCategoryChange(e.target.value)}>
                  <option value="mysql">MySQL</option>
                  <option value="pgsql">PostgreSQL</option>
                  <option value="supabase">Supabase</option>
                </select>
              </div>
            )}
            {nodeConfig.llm_params?.memory_type === 'semantiq' && (
              <div className="form-group"><label>Memory Category</label>
                <select value={nodeConfig.llm_params.memory_category || ''} onChange={e => handleMemoryCategoryChange(e.target.value)}>
                  <option value="milvus">Milvus</option>
                  <option value="qdrant">Qdrant</option>
                  <option value="pinecone">Pinecone</option>
                  <option value="weaviate">Weaviate</option>
                </select>
              </div>
            )}
            {renderMemoryParams()}
          </AgentSubNodePanel>
        </div>
      </GenericTitledPanel>
    );
  };



  const handleSendTestEmail = async (emailData) => { setIsSendingEmail(true); try { const payload = { integration_id: emailData.integration_id, to: emailData.to, cc: emailData.cc, bcc: emailData.bcc, subject: emailData.subject, body: emailData.body, variables: {} }; await apiService.executeOutlookOperation('send_with_attachments', payload); alert("Test email sent successfully!"); setIsComposerOpen(false); } catch (error) { console.error("Failed to send test email:", error); if (error.message?.includes("InvalidAuthenticationToken") || error.message?.includes("token is expired")) { alert("Failed to send email: Your account token has expired. Please try connecting a new account or re-authenticating."); } else { alert(`Failed to send email: ${error.message}`); } } finally { setIsSendingEmail(false); } };
  const renderOutlookNodeContent = () => { const handleConnectNewAccount = () => { const authUrl = apiService.getOutlookAuthorizeUrl(); const popup = window.open(authUrl, 'OutlookAuth', 'width=500,height=600'); const interval = setInterval(() => { if (popup.closed) { clearInterval(interval); setRefreshTrigger(c => c + 1); } }, 500); }; const renderOperationFields = () => { const operation = nodeConfig.operation; switch (operation) { case 'send_with_attachments': return (<> <div className="form-group"><label>To (JSON Array)</label><textarea name="to" rows="3" placeholder='["recipient1@example.com"]' value={jsonInputValues.to ?? JSON.stringify(nodeConfig.to || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> <div className="form-group"><label>CC (JSON Array)</label><textarea name="cc" rows="2" placeholder='["cc@example.com"]' value={jsonInputValues.cc ?? JSON.stringify(nodeConfig.cc || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> <div className="form-group"><label>BCC (JSON Array)</label><textarea name="bcc" rows="2" placeholder='["bcc@example.com"]' value={jsonInputValues.bcc ?? JSON.stringify(nodeConfig.bcc || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> <div className="form-group"><label>Subject</label><input type="text" name="subject" value={nodeConfig.subject || ''} onChange={handleConfigChange} placeholder="Monthly Report" /></div> <div className="form-group"><label>Body (HTML)</label><textarea name="body" rows="5" value={nodeConfig.body || ''} onChange={handleConfigChange} placeholder="<p>Hi {name}, see attached.</p>"></textarea></div> <div className="form-group"><label>Variables (JSON Object)</label><textarea name="variables" rows="4" placeholder='{ "name": "John" }' value={jsonInputValues.variables ?? JSON.stringify(nodeConfig.variables || {}, null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> <div className="form-group"><label>Attachments (JSON)</label><textarea name="attachments" rows="4" placeholder='(Optional) [{ "filename": "doc.pdf", "content_base64": "..." }]' value={jsonInputValues.attachments ?? JSON.stringify(nodeConfig.attachments || null, null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> </>); case 'fetch_emails': return (<> <div className="form-group"><label>Folder</label><input type="text" name="folder" value={nodeConfig.folder || 'inbox'} onChange={handleConfigChange} placeholder="inbox" /></div> <div className="form-group"><label>Limit</label><input type="number" name="limit" value={nodeConfig.limit ?? 10} onChange={handleConfigChange} /></div> <div className="form-group"><label>Skip</label><input type="number" name="skip" value={nodeConfig.skip ?? 0} onChange={handleConfigChange} /></div> <div className="form-group"><label>Filters (JSON Object)</label><textarea name="filters" rows="5" placeholder={'{\n  "unread": true,\n  "from": "sender@example.com"\n}'} value={jsonInputValues.filters ?? JSON.stringify(nodeConfig.filters || {}, null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> </>); case 'get_email_body': return (<> <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id from a fetched email" /></div> <div className="form-group"><label>Include Attachments List?</label><select name="include_attachments" value={nodeConfig.include_attachments ?? true} onChange={handleConfigChange}><option value={true}>Yes</option><option value={false}>No</option></select></div> </>); case 'list_attachments': return (<div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id from a fetched email" /></div>); case 'download_attachment': return (<> <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id" /></div> <div className="form-group"><label>Attachment ID</label><input type="text" name="attachment_id" value={nodeConfig.attachment_id || ''} onChange={handleConfigChange} placeholder="Enter attachment_id" /></div> </>); case 'mark_as_read': return (<> <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id" /></div> <div className="form-group"><label>Mark as Read?</label><select name="is_read" value={nodeConfig.is_read ?? true} onChange={handleConfigChange}><option value={true}>Yes</option><option value={false}>No</option></select></div> </>); case 'flag_email': return (<> <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id" /></div> <div className="form-group"><label>Flag Status</label><select name="flag_status" value={nodeConfig.flag_status || 'flagged'} onChange={handleConfigChange}><option value="flagged">Flagged</option><option value="notFlagged">Not Flagged</option></select></div> </>); case 'delete_email': return (<> <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id" /></div> <div className="form-group"><label>Delete Permanently?</label><select name="permanent" value={nodeConfig.permanent ?? false} onChange={handleConfigChange}><option value={false}>No (Move to Trash)</option><option value={true}>Yes</option></select></div> </>); case 'move_email': const folders = ['inbox', 'drafts', 'sentitems', 'deleteditems', 'archive', 'junkemail']; return (<> <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id" /></div> <div className="form-group"><label>Destination Folder</label><select name="destination_folder" value={nodeConfig.destination_folder || 'archive'} onChange={handleConfigChange}>{folders.map(f => <option key={f} value={f}>{f}</option>)}</select></div> </>); case 'mark_multiple_as_read': return (<> <div className="form-group"><label>Message IDs (JSON Array)</label><textarea name="message_ids" rows="4" placeholder='["id1", "id2"]' value={jsonInputValues.message_ids ?? JSON.stringify(nodeConfig.message_ids || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> <div className="form-group"><label>Mark as Read?</label><select name="is_read" value={nodeConfig.is_read ?? true} onChange={handleConfigChange}><option value={true}>Yes</option><option value={false}>No</option></select></div> </>); case 'flag_multiple_emails': return (<> <div className="form-group"><label>Message IDs (JSON Array)</label><textarea name="message_ids" rows="4" placeholder='["id1", "id2"]' value={jsonInputValues.message_ids ?? JSON.stringify(nodeConfig.message_ids || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> <div className="form-group"><label>Flag Status</label><select name="flag_status" value={nodeConfig.flag_status || 'flagged'} onChange={handleConfigChange}><option value="flagged">Flagged</option><option value="notFlagged">Not Flagged</option></select></div> </>); case 'delete_multiple_emails': return (<> <div className="form-group"><label>Message IDs (JSON Array)</label><textarea name="message_ids" rows="4" placeholder='["id1", "id2"]' value={jsonInputValues.message_ids ?? JSON.stringify(nodeConfig.message_ids || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> <div className="form-group"><label>Delete Permanently?</label><select name="permanent" value={nodeConfig.permanent ?? false} onChange={handleConfigChange}><option value={false}>No (Move to Trash)</option><option value={true}>Yes</option></select></div> </>); default: return null; } }; const operations = [{ label: "Single Item Actions", options: [{ value: 'send_with_attachments', label: 'Send Email' }, { value: 'fetch_emails', label: 'Fetch Emails' }, { value: 'get_email_body', label: 'Get Email Body' }, { value: 'list_attachments', label: 'List Attachments' }, { value: 'download_attachment', label: 'Download Attachment' }, { value: 'mark_as_read', label: 'Mark as Read/Unread' }, { value: 'flag_email', label: 'Flag/Unflag Email' }, { value: 'delete_email', label: 'Delete Email' }, { value: 'move_email', label: 'Move Email' },] }, { label: "Bulk Actions", options: [{ value: 'mark_multiple_as_read', label: 'Bulk Mark as Read' }, { value: 'flag_multiple_emails', label: 'Bulk Flag Emails' }, { value: 'delete_multiple_emails', label: 'Bulk Delete Emails' },] }]; return (<GenericTitledPanel node={node}><div className="form-container"><div className="login-section"><div className="section-header-wrapper"><h4>Account Connection</h4><button onClick={() => setRefreshTrigger(c => c + 1)} className="refresh-button" title="Refresh account connection"><FiRefreshCw size={14} /></button></div><div className="form-group">{isLoadingAccounts ? (<div className="kb-loading"><FiLoader className="spinner" /> Loading Account...</div>) : connectedOutlookAccounts.length > 0 ? (<div className="account-display-wrapper"><div className="account-display-box">{connectedOutlookAccounts[0].username}</div><button onClick={handleDeleteAccount} className="disconnect-button" title="Disconnect this account"><FiTrash2 size={18} /></button></div>) : (<><div className="no-account-placeholder">No Outlook account connected.</div><button className="login-button outlook" onClick={handleConnectNewAccount} style={{ width: '100%', marginTop: '16px' }}><FaMicrosoft /> Connect New Outlook Account</button></>)}</div></div><hr className="agent-hr" /><div className="operation-header"><h4><FiSettings /> Operation</h4></div><div className="form-group"><select name="operation" className="operation-select" value={nodeConfig.operation || ''} onChange={handleConfigChange}><option value="">-- Select an Operation --</option>{operations.map(group => (<optgroup key={group.label} label={group.label}>{group.options.map(op => (<option key={op.value} value={op.value}>{op.label}</option>))}</optgroup>))}</select></div>{nodeConfig.operation ? (<div className="parameters-section"><hr className="agent-hr" /><h4>Parameters for '{operations.flatMap(g => g.options).find(op => op.value === nodeConfig.operation)?.label}'</h4>{renderOperationFields()}<button className="save-button test-operation-button" style={{ width: '100%', marginTop: '20px' }} onClick={handleTestOutlookOperation} disabled={isTesting || !nodeConfig.integration_id}>{isTesting ? <FiLoader className="spinner" /> : <FiCpu />}{isTesting ? 'Testing...' : `Test '${operations.flatMap(g => g.options).find(op => op.value === nodeConfig.operation)?.label}'`}</button></div>) : (<div className="parameter-placeholder"><FiSettings size={24} /><span>Select an operation above to configure its parameters.</span></div>)}</div></GenericTitledPanel>); };






  const renderJupyterExecutorNodeContent = () => {
    // We only need the handler for selecting from the Knowledge Base now.
    const handleSelectKBNotebook = (file) => {
      const syntheticEvent = { target: { name: 'notebook_url', value: file.file_url } };
      handleConfigChange(syntheticEvent);
    };

    return (
      <GenericTitledPanel node={node}>
        <div className="form-container">
          <div className="form-group">
            <label>Notebook URL</label>
            <input
              type="text"
              name="notebook_url"
              placeholder="Paste URL, select below, or drop an output key here"
              value={nodeConfig.notebook_url || ''}
              onChange={handleConfigChange}
              onDrop={(e) => handleDropOnInput(e, 'notebook_url')}
              onDragOver={(e) => e.preventDefault()}
            />
          </div>
          <div className="form-group">
            <label>Kernel Name</label>
            <input type="text" name="kernel_name" placeholder="e.g., python3" value={nodeConfig.kernel_name || ''} onChange={handleConfigChange} />
          </div>
          <div className="form-group">
            <label>Timeout (seconds)</label>
            <input type="number" name="timeout" placeholder="e.g., 600" value={nodeConfig.timeout ?? ''} onChange={handleConfigChange} />
          </div>
          <div className="form-group">
            <label>Jupyter Token</label>
            <input type="password" name="jupyter_token" placeholder="Enter Jupyter auth token" value={nodeConfig.jupyter_token || ''} onChange={handleConfigChange} autoComplete="new-password" />
          </div>

          <div className="or-separator"><span>OR</span></div>

          <div className="knowledge-base-section">
            <h4>Select from Knowledge Base</h4>
            {isLoadingKBNotebooks ? (
              <div className="kb-loading"><FiLoader className="spinner" /> Loading notebooks...</div>
            ) : (
              <ul className="kb-file-list">
                {knowledgeBaseNotebooks.length > 0 ? knowledgeBaseNotebooks.map((file, index) => {
                  const isSelected = nodeConfig.notebook_url === file.file_url;
                  return (
                    <li key={file.file_id} onClick={() => handleSelectKBNotebook(file)} title={isSelected ? "Notebook is already selected" : "Click to select this notebook"} className={`${isSelected ? 'selected' : ''}`}>
                      <span className="kb-file-counter">{index + 1}.</span>
                      <div className="kb-file-details">
                        <p><strong>File Name:</strong> <span>{file.file_name || 'Untitled'}</span></p>
                        <p><strong>Uploaded:</strong> <span>{new Date(file.upload_datetime).toLocaleString()}</span></p>
                      </div>
                    </li>
                  );
                }) : <p className="kb-empty">No .ipynb files found in knowledge base.</p>}
              </ul>
            )}
          </div>
        </div>
      </GenericTitledPanel>
    );
  };


  const renderReportNodeContent = () => {
    // 1. Add the handler for allowing drops
    const handleDragOver = (e) => {
        e.preventDefault();
    };

    // 2. Add the handler for processing the dropped data
    const handleDropOnContent = (event) => {
        event.preventDefault();
        let droppedData = '';

        // Check for all possible data types, just like in the Switch Node
        droppedData = event.dataTransfer.getData('application/json-path');
        if (!droppedData) {
            const kbFileData = event.dataTransfer.getData('application/json');
            if (kbFileData) {
                try {
                    const fileObject = JSON.parse(kbFileData);
                    if (fileObject && fileObject.file_url) {
                        droppedData = fileObject.file_url;
                    }
                } catch (e) { /* Fallback */ }
            }
        }
        if (!droppedData) {
            droppedData = event.dataTransfer.getData('text/plain');
        }

        if (droppedData) {
            // This logic inserts the dropped text at the cursor position
            const textarea = event.target;
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const currentValue = nodeConfig.content || '';
            const newValue = currentValue.substring(0, start) + droppedData + currentValue.substring(end);

            // Create a synthetic event to update the config
            const syntheticEvent = { target: { name: 'content', value: newValue } };
            handleConfigChange(syntheticEvent);

            // Set cursor position after the inserted text for better UX
            setTimeout(() => {
                textarea.selectionStart = textarea.selectionEnd = start + droppedData.length;
                textarea.focus();
            }, 0);
        }
    };

    return (
      <GenericTitledPanel node={node}>
        <div className="form-container">
          <div className="form-group">
            <label>Title</label>
            <input
              type="text"
              name="title"
              value={nodeConfig.title || ''}
              onChange={handleConfigChange}
              placeholder="e.g., Analysis Report"
            />
          </div>
          <div className="form-group">
            <label>File Name (without extension)</label>
            <input
              type="text"
              name="file_name"
              value={nodeConfig.file_name || ''}
              onChange={handleConfigChange}
              placeholder="e.g., my_report"
            />
          </div>
          <div className="form-group">
            <label>Output Format</label>
            <select
              name="output_format"
              value={nodeConfig.output_format || 'pdf'}
              onChange={handleConfigChange}
            >
              <option value="pdf">PDF</option>
              <option value="docx">DOCX</option>
            </select>
          </div>
          <div className="form-group">
            <label>Content</label>
            <textarea
              name="content"
              rows="8"
              value={nodeConfig.content || ''}
              onChange={handleConfigChange}
              placeholder="Enter the main content of the document. You can drag and drop output from previous nodes here."
              // --- 3. Attach the new handlers to the textarea ---
              onDragOver={handleDragOver}
              onDrop={handleDropOnContent}
            />
          </div>
          {/* <div className="form-group">
            <label>Metadata (JSON)</label>
            <textarea
              name="metadata"
              rows="5"
              value={jsonInputValues.metadata ?? JSON.stringify(nodeConfig.metadata || {}, null, 2)}
              onChange={handleJsonTextChange}
              onBlur={handleJsonTextBlur}
            />
          </div> */}
        </div>
      </GenericTitledPanel>
    );
  };
  // --- NEW FUNCTION END ---


  const renderUniversalMcpAdapterNodeContent = () => {
    // Inside renderUniversalMcpAdapterNodeContent in RightPanel.js

    const handleMcpNameChange = (e) => {
      const newMcpName = e.target.value;

      // Find the selected client from the state to get its ID
      const selectedClient = mcpClients.find(client => client.mcp_name === newMcpName);
      const newMcpId = selectedClient ?
        selectedClient.mcp_id : ''; // Get the ID

      const newConfig = {
        ...nodeConfig,
        mcp_name: newMcpName,
        mcp_id: newMcpId, // <-- ADD THIS LINE to store the MCP ID
        tool_name: [],   // Reset selected tools
        // parameters: {}    // Reset parameters
      };

      // Cleanup old singular key if it exists
      delete newConfig.tool_name;

      setNodeConfig(newConfig);
      onNodeDataChange(node.id, { config: newConfig });
    };

    // This function handles checking and unchecking the boxes
    const handleMcpToolToggle = (toggledTool) => {
      const currentTools = nodeConfig.tool_name || [];
      const newTools = currentTools.includes(toggledTool)
        ? currentTools.filter(tool => tool !== toggledTool) // If exists, remove it
        : [...currentTools, toggledTool];                 // If not, add it

      const newConfig = {
        ...nodeConfig,
        tool_name: newTools,
      };
      setNodeConfig(newConfig);
      onNodeDataChange(node.id, { config: newConfig });
    };

    const selectedClient = mcpClients.find(client => client.mcp_name === nodeConfig.mcp_name);
    const availableTools = selectedClient ? Object.keys(selectedClient.mcp_settings_json.capabilities.all_tools) : [];

    return (
      <GenericTitledPanel node={node}>
        <div className="form-container">
          <div className="form-group">
            <label>MCP Client</label>
            <select name="mcp_name" value={nodeConfig.mcp_name || ''} onChange={handleMcpNameChange} disabled={isLoadingMcpClients}>
              <option value="">{isLoadingMcpClients ? 'Loading...' : '-- Select a Client --'}</option>
              {mcpClients.map(client => (
                <option key={client.mcp_id} value={client.mcp_name}>{client.mcp_name}</option>
              ))}
            </select>
          </div>

          {nodeConfig.mcp_name && (
            <div className="form-group">
              <label>Available Tools</label>
              <div className="checkbox-list-container">
                {availableTools.length > 0 ? (
                  availableTools.map(toolName => (
                    <label key={toolName} className="checkbox-list-item">
                      <input
                        type="checkbox"
                        checked={(nodeConfig.tool_name || []).includes(toolName)}
                        onChange={() => handleMcpToolToggle(toolName)}
                      />
                      <span>{toolName}</span>
                    </label>
                  ))
                ) : (
                  <p className="kb-empty">No tools available for this client.</p>
                )}
              </div>
            </div>
          )}

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              rows="3"
              value={nodeConfig.description || ''}
              onChange={handleConfigChange}
            />
          </div>

          <div className="form-group">
            <label>Parameters (JSON)</label>
            <textarea
              name="parameters"
              rows="6"
              placeholder="Parameters will apply to all selected tools"
              value={JSON.stringify(nodeConfig.parameters || {}, null, 2)}
              onChange={handleJsonChange}
            />
          </div>
        </div>
      </GenericTitledPanel>
    );
  };



  const renderIfElseNodeContent = () => {
    const conditions = nodeConfig.conditions || [];

    const handleConditionChange = (index, field, value) => {
      const newConditions = [...conditions];
      const newCondition = { ...newConditions[index], [field]: value };

      // When operator changes, check if the new one requires a value.
      // If not, clear the existing value to prevent confusion.
      if (field === 'operator') {
        const operatorDetails = operatorGroups
          .flatMap(g => g.options)
          .find(opt => opt.value === value);
        if (operatorDetails && !operatorDetails.requires_value) {
          newCondition.value = ''; // Reset value
        }
      }
      newConditions[index] = newCondition;
      const newConfig = { ...nodeConfig, conditions: newConditions };
      setNodeConfig(newConfig);
      onNodeDataChange(node.id, { config: newConfig });
    };

    const addCondition = () => {
      const defaultOperator = operatorGroups[0]?.options[0]?.value || 'equals';
      const newConditions = [...conditions, { input: '', operator: defaultOperator, value: '' }];
      const newConfig = { ...nodeConfig, conditions: newConditions };
      setNodeConfig(newConfig);
      onNodeDataChange(node.id, { config: newConfig });
    };

    const removeCondition = (index) => {
      const newConditions = conditions.filter((_, i) => i !== index);
      const newConfig = { ...nodeConfig, conditions: newConditions };
      setNodeConfig(newConfig);
      onNodeDataChange(node.id, { config: newConfig });
    };

    // Custom drop handler for per-condition input fields
    const handleDropOnConditionInput = (event, index) => {
      event.preventDefault();
      const droppedData = event.dataTransfer.getData('application/json-path');
      if (droppedData) {
        const input = event.target;
        const start = input.selectionStart;
        const end = input.selectionEnd;
        const currentValue = input.value || '';
        const newValue = `${currentValue.substring(0, start)}${droppedData}${currentValue.substring(end)}`;

        handleConditionChange(index, 'input', newValue);

        setTimeout(() => {
          input.selectionStart = input.selectionEnd = start + droppedData.length;
          input.focus();
        }, 0);
      }
    };

    return (
      <GenericTitledPanel node={node}>
        <div className="form-container">
          <label className="conditions-label">Conditions</label>

          {conditions.map((cond, index) => {
            const currentOperatorDetails = operatorGroups
              .flatMap(g => g.options)
              .find(opt => opt.value === cond.operator);
            const showValueInput = currentOperatorDetails?.requires_value !== false;

            return (
              <div key={index} className="condition-row-if-else">
                <div className="condition-input-group">
                  <label>Input Data</label>
                  <input
                    type="text"
                    value={cond.input || '50'}
                    placeholder="{{previous_node.output}}"
                    onChange={(e) => handleConditionChange(index, 'input', e.target.value)}
                    onDrop={(e) => handleDropOnConditionInput(e, index)}
                    onDragOver={(e) => e.preventDefault()}
                  />
                </div>
                <div className="condition-operator-group">
                  <label>Operator</label>
                  <OperatorSelector
                    operatorGroups={operatorGroups}
                    selectedOperator={cond.operator}
                    onSelect={(newOperator) => handleConditionChange(index, 'operator', newOperator)}
                  />
                </div>
                {showValueInput && (
                  <div className="condition-value-group">
                    <label>Value</label>
                    <input
                      type="text"
                      value={cond.value || ''}
                      placeholder="Value to check"
                      onChange={(e) => handleConditionChange(index, 'value', e.target.value)}
                    />
                  </div>
                )}
                <button className="remove-time-btn condition-delete-btn" onClick={() => removeCondition(index)} title="Remove condition">
                  <FiTrash2 />
                </button>
              </div>
            );
          })}

          <button className="add-time-btn" onClick={addCondition} style={{ width: '100%', marginTop: '10px' }}>
            <FiPlus /> Add Condition
          </button>

          <hr className="agent-hr" />

          {conditions.length > 1 && (
            <div className="form-group">
              <label>Combinator (how to join conditions)</label>
              <select name="combinator" value={nodeConfig.combinator || 'AND'} onChange={handleConfigChange}>
                <option value="AND">AND (All conditions must be true)</option>
                <option value="OR">OR (Any condition can be true)</option>
              </select>
            </div>
          )}
        </div>
      </GenericTitledPanel>
    );
  };


  const renderNodeContent = () => {
    if (LLM_NODE_TYPES.includes(node.type)) { return (<GenericLlmPanel node={node} nodeConfig={nodeConfig} handleConfigChange={handleConfigChange} testChatProps={{ onTestSend: handleTestSend, isTesting, testInputValue, setTestInputValue, chatHistory, chatContainerRef }} />); }
    if (NON_CONFIGURABLE_VALIDATOR_NODES.includes(node.type)) { return (<GenericTitledPanel node={node}><div className="no-config-message"><p>This node's logic is pre-configured on the server and requires no user input.</p></div></GenericTitledPanel>); }


    const genericConfigNodes = [...EMBEDDING_NODE_TYPES, ...VECTOR_DB_NODE_TYPES, ...AI_SERVICE_NODES, ...LOGIC_NODES, 'filterNode', 'delayNode', ...DATABASE_NODE_TYPES, 'promptValidatorNode', ...ALL_GUARDRAIL_NODES, 'chunkingNode', 'FinancialReportNode', ...INTEGRATION_NODES.filter(n => n !== 'outlookNode' && n !== 'gmailNode'), 'apiCallToolNode', 'wikipediaScraperToolNode', 'ocrToolNode', 'mcpToolNode'];
    if (genericConfigNodes.includes(node.type)) { return (<GenericTitledPanel node={node}><GenericConfigPanel nodeConfig={nodeConfig} handleConfigChange={handleConfigChange} handleJsonChange={handleJsonChange} nodeType={node.type} milvusCollections={milvusCollections} isLoadingCollections={isLoadingCollections} guardrails={guardrails} isLoadingGuardrails={isLoadingGuardrails} /></GenericTitledPanel>); }

    switch (node.type) {
      case 'textNode': return renderTextNodeContent();
      case 'inputNode': return (<InputNodePanel node={node} testChatProps={{ onTestSend: handleChatNodeTestSend, isTesting, testInputValue, setTestInputValue, chatHistory, chatContainerRef }} />);
      case 'webhookTriggerNode': return renderWebhookTriggerNodeContent();
      case 'scheduleTriggerNode': return renderScheduleTriggerNodeContent();
      case 'fileIONode': return renderFileExtractPanel();
      case 'upload_node': return renderMultiFileUploadPanel();

      case 'ReportNode': return renderReportNodeContent();

      case 'switchNode':
        return (
            <GenericTitledPanel node={node}>
                <SwitchNodePanel node={node} onNodeDataChange={onNodeDataChange} />
            </GenericTitledPanel>
        );
      case 'IfNode': return renderIfElseNodeContent();

      // --- NEW, CONSOLIDATED LOGIC FOR VISUAL NODES ---
      case 'ocrNode':
        return (
          <GenericTitledPanel node={node}>
            <div className="form-container">
              <div className="form-group"><label>API Key</label><input type="password" name="api_key" value={nodeConfig.api_key || ''} onChange={handleConfigChange} autoComplete="new-password" /></div>
              <div className="form-group"><label>Model</label><input type="text" name="model" value={nodeConfig.model || ''} onChange={handleConfigChange} /></div>
              {renderImageUploadPanel({
                acceptedFileTypes: ['image/png', 'image/jpeg', 'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
                fileUrlKey: 'image_input' // OCR node uses 'image_input'
              })}
            </div>
          </GenericTitledPanel>
        );

      case 'vlmNode':
        return (
          <GenericTitledPanel node={node}>
            <div className="form-container">
              <div className="form-group"><label>API Key</label><input type="password" name="api_key" value={nodeConfig.api_key || ''} onChange={handleConfigChange} autoComplete="new-password" /></div>
              <div className="form-group"><label>API Endpoint</label><input type="text" name="api_endpoint" placeholder="https://..." value={nodeConfig.api_endpoint || ''} onChange={handleConfigChange} /></div>
              <div className="form-group"><label>Model</label><input type="text" name="model" value={nodeConfig.model || ''} onChange={handleConfigChange} /></div>
              <div className="form-group"><label>Prompt</label><textarea name="prompt" rows="3" value={nodeConfig.prompt || ''} onChange={handleConfigChange}></textarea></div>
              {renderImageUploadPanel({
                acceptedFileTypes: ['image/png', 'image/jpeg', 'application/pdf'],
                fileUrlKey: 'file_url' // VLM node uses 'file_url'
              })}
            </div>
          </GenericTitledPanel>
        );
        
      case 'itiNode':
        return (
          <GenericTitledPanel node={node}>
            <div className="form-container">
              <div className="form-group"><label>API Key</label><input type="password" name="api_key" value={nodeConfig.api_key || ''} onChange={handleConfigChange} autoComplete="new-password" /></div>
              <div className="form-group"><label>API Endpoint</label><input type="text" name="api_endpoint" placeholder="https://..." value={nodeConfig.api_endpoint || ''} onChange={handleConfigChange} /></div>
              <div className="form-group"><label>Model</label><input type="text" name="model" value={nodeConfig.model || ''} onChange={handleConfigChange} /></div>
              <div className="form-group"><label>Prompt</label><textarea name="prompt" rows="3" placeholder="Describe the changes to make..." value={nodeConfig.prompt || ''} onChange={handleConfigChange}></textarea></div>
              {renderImageUploadPanel({
                acceptedFileTypes: [
                  'image/png', 
                  'image/jpeg', 
                  'image/jpg', 
                  'image/webp', 
                  'image/gif', 
                  'application/pdf' 
                ],
                fileUrlKey: 'file_url'
              })}
            </div>
          </GenericTitledPanel>
        );

      case 'speechToTextNode': return renderSpeechToTextNodeContent();
      case 'apiNode': return (<GenericTitledPanel node={node}>{renderApiNodeContent({ nodeConfig, handleConfigChange, handleJsonChange })}</GenericTitledPanel>);
      case 'outputNode': return renderOutputNodeContent();
      case 'aiAgentNode': return renderAIAgentPanel();
      case 'aiAgentToolNode': return renderAIAgentToolPanel();
      case 'outlookNode': return renderOutlookNodeContent();
      case 'gmailNode': return ( 
        <GenericTitledPanel node={node}>
          <GmailNodePanel 
            node={node}
            onNodeDataChange={onNodeDataChange}
            onSetNodeOutput={onSetNodeOutput}
          />
        </GenericTitledPanel>
      );
      case 'outlookToolNode': return renderOutlookNodeContent();
      case 'jupyterExecutorNode': return renderJupyterExecutorNodeContent();
      case 'universalMcpAdapterNode': return renderUniversalMcpAdapterNodeContent();
      default: return (<GenericTitledPanel node={node}><p>Node type "{node.type}" has no configurable properties.</p></GenericTitledPanel>);
    }
  };


  return (
    <aside className="right-panel">
      <div className="panel-header"><h2>Node Properties</h2><button onClick={onClose} className="close-button"><FiX size={20} /></button></div>
      {renderNodeContent()}
      <OutlookComposerModal isOpen={isComposerOpen} onClose={() => setIsComposerOpen(false)} onSend={handleSendTestEmail} isSending={isSendingEmail} integrationId={nodeConfig.integration_id} />
    </aside>
  );
};

export default RightPanel;
