

// src/components/RightPanel.js

import React, { useState, useEffect, useRef } from 'react';
import { FiX, FiSend, FiUpload, FiFileText, FiLoader, FiCpu, FiDatabase, FiArchive, FiPlusCircle, FiTrash2, FiLink, FiCheckCircle, FiSettings, FiRefreshCw } from 'react-icons/fi';
import { FaChevronDown, FaChevronRight, FaMicrosoft } from 'react-icons/fa';
import * as apiService from './services/apiService';
import './RightPanel.css';

// --- Outlook Composer Modal (No Changes) ---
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


// --- Constants (No Changes) ---
const LLM_NODE_TYPES = ['openAiGptNode', 'bytePlusNode', 'groqNode', 'anthropicNode', 'geminiNode'];
const EMBEDDING_NODE_TYPES = ['openAiEmbeddingNode', 'bytePlusEmbeddingNode','embeddingNode'];
const VECTOR_DB_NODE_TYPES = ['milvusNode', 'qdrantNode', 'pineconeNode', 'weaviateNode'];
const AI_SERVICE_NODES = ['textToSpeechNode', 'speechToTextNode'];
const NON_CONFIGURABLE_VALIDATOR_NODES = ['toxicityValidatorNode', 'policyEnforcementNode'];
const TRIGGER_NODES = ['webhookTriggerNode', 'scheduleTriggerNode'];
const LOGIC_NODES = ['ifElseNode', 'switchNode', 'matchNode'];
const DATABASE_NODE_TYPES = ['MySQLNode', 'pgSqlNode', 'mongoDbNode', 'supabaseNode'];
const ALL_GUARDRAIL_NODES = ['promptGuardrailNode', 'generationGuardrailNode', 'inputGuardrailNode', 'retrievalGuardrailNode'];
const INTEGRATION_NODES = ['outlookNode'];
const CONFIGURABLE_NODE_TYPES = [
    ...LLM_NODE_TYPES, ...EMBEDDING_NODE_TYPES, ...VECTOR_DB_NODE_TYPES,
    ...AI_SERVICE_NODES, ...NON_CONFIGURABLE_VALIDATOR_NODES, ...TRIGGER_NODES,
    ...LOGIC_NODES, 'apiNode', 'fileIONode', 'fileUploadNode', 'filterNode', 'delayNode',
    ...DATABASE_NODE_TYPES, 'promptValidatorNode', ...ALL_GUARDRAIL_NODES,
    'chunkingNode', 'FinancialReportNode', ...INTEGRATION_NODES, 'aiAgentNode',
    'jupyterExecutorNode', 'universalMcpAdapterNode', 'toolNode', 'apiCallToolNode',
    'wikipediaScraperToolNode', 'ocrToolNode', 'mcpToolNode', 'outlookToolNode'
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

// --- Helper Components ---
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
  const handleCollectionModeChange = (newMode) => { setCollectionNameMode(newMode); if (newMode === 'existing') { handleConfigChange({ target: { name: 'collection_name', value: '' }}); } };

  const renderFormField = (key, value) => {
    if (nodeType === 'outlookNode' && key === 'integration_id') return null;
    const guardrailInternalFields = ['mode', 'subtype', 'guardrail_name']; if (nodeType.includes('GuardrailNode') && guardrailInternalFields.includes(key)) return null;
    const keyString = key.replace(/_/g, ' '); const isSensitiveField = key.toLowerCase().includes('api_key') || key.toLowerCase().includes('apikey') || key.toLowerCase().includes('password') || key.toLowerCase().includes('anon_key');

    if (VECTOR_DB_NODE_TYPES.includes(nodeType) && key === 'collection_name') { return ( <div className="form-group" key={key}><label htmlFor={key}>{keyString}</label><div className="radio-group-rightpanel"><label><input type="radio" name="collectionMode" value="existing" checked={collectionNameMode === 'existing'} onChange={() => handleCollectionModeChange('existing')} />Existing</label><label><input type="radio" name="collectionMode" value="new" checked={collectionNameMode === 'new'} onChange={() => handleCollectionModeChange('new')} />New</label></div>{collectionNameMode === 'existing' ? ( <select id={key} name={key} value={value} onChange={handleConfigChange} disabled={isLoadingCollections || (!nodeConfig.uri && nodeType === 'milvusNode') || milvusCollections.length === 0}><option value="">{isLoadingCollections ? 'Loading...' : !nodeConfig.uri && nodeType === 'milvusNode' ? 'Enter URI to load' : 'Select a collection'}</option>{milvusCollections.map((collection) => (<option key={collection} value={collection}>{collection}</option>))}</select>) : ( <input type="text" id={key} name={key} value={value || ''} onChange={handleConfigChange} placeholder="Enter new collection name" />)}</div> ); }
    if (isSensitiveField) { return ( <div className="form-group" key={key}><label htmlFor={key}>{keyString}</label><input type="password" id={key} name={key} value={value || ''} onChange={handleConfigChange} placeholder="Enter your sensitive key" autoComplete="new-password" /></div> ); }
    if (nodeType.includes('GuardrailNode') && key === 'guardrail_id') { return ( <div className="form-group" key={key}><a href="/aistudio/guardrail" target="_blank" rel="noopener noreferrer" className="action-button">Create / View Guardrail</a><div className="label-with-action"><label htmlFor={key}>Guardrail Name</label></div><select id={key} name={key} value={value} onChange={handleConfigChange} disabled={isLoadingGuardrails}><option value="">{isLoadingGuardrails ? 'Loading guardrails...' : 'Select a guardrail'}</option>{guardrails.map((g) => (<option key={g.guardrail_id} value={g.guardrail_id}>{g.guardrail_name}</option>))}</select></div> ); }
    const isModeField = (key === 'mode' && VECTOR_DB_NODE_TYPES.includes(nodeType)) || (key === 'operation' && DATABASE_NODE_TYPES.includes(nodeType)); if (isModeField) { const options = NODE_MODE_OPTIONS[nodeType] || []; return ( <div className="form-group" key={key}><label htmlFor={key}>{keyString}</label><select id={key} name={key} value={value} onChange={handleConfigChange}>{options.map((option) => (<option key={option} value={option}>{option}</option>))}</select></div> ); }
    if (typeof value === 'object' && value !== null) { return ( <div className="form-group" key={key}><label htmlFor={key}>{keyString}</label><textarea id={key} name={key} rows="4" value={JSON.stringify(value, null, 2)} onChange={handleJsonChange}></textarea></div> ); }
    const inputType = typeof value === 'number' ? 'number' : 'text'; return ( <div className="form-group" key={key}><label htmlFor={key}>{keyString}</label><input type={inputType} id={key} name={key} value={value || ''} onChange={handleConfigChange} /></div> );
  };

  if (VECTOR_DB_NODE_TYPES.includes(nodeType)) { const currentMode = nodeConfig.mode || (NODE_MODE_OPTIONS[nodeType] && NODE_MODE_OPTIONS[nodeType][0]); const modeParams = VECTOR_DB_MODE_PARAMS[nodeType]?.[currentMode] || []; return ( <div className="form-container">{renderFormField('mode', currentMode)}{modeParams.map(paramKey => renderFormField(paramKey, nodeConfig[paramKey]))}</div> ); }
  if (DATABASE_NODE_TYPES.includes(nodeType)) { const currentOperation = nodeConfig.operation || (NODE_MODE_OPTIONS[nodeType] && NODE_MODE_OPTIONS[nodeType][0]); const operationParams = DATABASE_MODE_PARAMS[nodeType]?.[currentOperation] || []; return ( <div className="form-container">{renderFormField('operation', currentOperation)}{operationParams.map(paramKey => renderFormField(paramKey, nodeConfig[paramKey]))}</div> ); }
  return ( <div className="form-container">{Object.entries(nodeConfig).map(([key, value]) => renderFormField(key, value))}</div> );
};
const GenericLlmPanel = ({ node, nodeConfig, handleConfigChange, testChatProps }) => { const [activeTab, setActiveTab] = useState('Config'); return ( <> <div className="node-info-card-static">{node.data.icon}<span>{node.data.title}</span></div><div className="panel-tabs-right"><button className={activeTab === 'Config' ? 'active' : ''} onClick={() => setActiveTab('Config')}>Config</button><button className={activeTab === 'Test' ? 'active' : ''} onClick={() => setActiveTab('Test')}>Test</button></div><div className="panel-content">{activeTab === 'Config' && (<GenericConfigPanel nodeConfig={nodeConfig} handleConfigChange={handleConfigChange} nodeType={node.type}/>)}{activeTab === 'Test' && <TestChatPanel {...testChatProps} />}</div> </>); };
const GenericTitledPanel = ({ node, children }) => (<> <div className="node-info-card-static">{node.data.icon}<span>{node.data.title}</span></div><div className="panel-content">{children}</div></>);
const renderApiNodeContent = ({ nodeConfig, handleConfigChange, handleJsonChange }) => ( <div className="form-container"><div className="form-group"><label>URL</label><input type="text" name="url" value={nodeConfig.url || ''} onChange={handleConfigChange}/></div><div className="form-group"><label>Method</label><select name="method" value={nodeConfig.method || 'GET'} onChange={handleConfigChange}><option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option></select></div><div className="form-group"><label>Headers (JSON)</label><textarea name="headers" rows="4" value={JSON.stringify(nodeConfig.headers || {}, null, 2)} onChange={handleJsonChange}></textarea></div><div className="form-group"><label>Params (JSON)</label><textarea name="params" rows="4" value={JSON.stringify(nodeConfig.params || {}, null, 2)} onChange={handleJsonChange}></textarea></div><div className="form-group"><label>Payload (JSON)</label><textarea name="payload" rows="4" value={JSON.stringify(nodeConfig.payload || {}, null, 2)} onChange={handleJsonChange}></textarea></div></div>);
const AgentSubNodePanel = ({ title, icon, children, isExpanded, onToggle }) => ( <div className="agent-sub-panel"><div className="agent-sub-panel-header" onClick={onToggle}><div className="agent-sub-panel-title">{icon}<span>{title}</span></div>{isExpanded ? <FaChevronDown /> : <FaChevronRight />}</div>{isExpanded && <div className="agent-sub-panel-content">{children}</div>}</div> );

const InputNodePanel = ({ node, testChatProps }) => ( <> <div className="node-info-card-static">{node.data.icon}<span>{node.data.title}</span></div><div className="panel-content"><TestChatPanel {...testChatProps} /></div></> );


const RightPanel = ({ node, onClose, onNodeDataChange, onShowOutput, canShowOutput, onSetNodeOutput }) => {
  const [isEditingText, setIsEditingText] = useState(false);
  const [textContent, setTextContent] = useState('');
  const [nodeConfig, setNodeConfig] = useState({});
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

      if (node.type === 'outlookNode') {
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
            const response = await apiService.getFilesMetadata();
            setKnowledgeBaseFiles(response.data || []);
          } catch (error) {
            console.error("Failed to fetch knowledge base files:", error);
          } finally {
            setIsLoadingKB(false);
          }
        };
        fetchFiles();
      }
      if (['ocrNode', 'vlmNode', 'itiNode'].includes(node.type)) { const fetchImages = async () => { setIsLoadingKBImages(true); try { const response = await apiService.getFilesMetadata(['.png', '.jpg', '.jpeg']); setKnowledgeBaseImages(response.data || []); } catch (error) { console.error("Failed to fetch knowledge base images:", error); setKnowledgeBaseImages([]); } finally { setIsLoadingKBImages(false); } }; fetchImages(); }
      if (node.type === 'speechToTextNode') { const fetchAudio = async () => { setIsLoadingKBAudio(true); try { const response = await apiService.getFilesMetadata(['.mp3', '.wav', '.ogg', '.m4a']); setKnowledgeBaseAudio(response.data || []); } catch (error) { console.error("Failed to fetch knowledge base audio files:", error); setKnowledgeBaseAudio([]); } finally { setIsLoadingKBAudio(false); } }; fetchAudio(); }
      if (node.type === 'jupyterExecutorNode') { const fetchNotebooks = async () => { setIsLoadingKBNotebooks(true); try { const response = await apiService.getFilesMetadata(['.ipynb']); setKnowledgeBaseNotebooks(response.data || []); } catch (error) { console.error("Failed to fetch knowledge base notebooks:", error); setKnowledgeBaseNotebooks([]); } finally { setIsLoadingKBNotebooks(false); } }; fetchNotebooks(); }
      if (ALL_GUARDRAIL_NODES.includes(node.type)) { const fetchGuardrails = async () => { setIsLoadingGuardrails(true); try { const response = await apiService.getGuardrails(); setGuardrails(response.data?.filter(g => g.guardrail_name?.trim()) || []); } catch (error) { console.error("Failed to fetch guardrails:", error); } finally { setIsLoadingGuardrails(false); } }; fetchGuardrails(); }
    }
  }, [node, refreshTrigger]);

  useEffect(() => {
    if (node?.type === 'milvusNode' && nodeConfig.uri) {
      const fetchCollections = async () => { setIsLoadingCollections(true); setMilvusCollections([]); try { const response = await apiService.getDbMetadata('milvus', { uri: nodeConfig.uri }); if (response.status === 'success' && Array.isArray(response.data)) { setMilvusCollections(response.data); } else { console.error("API did not return a successful list of collections:", response.message); } } catch (error) { console.error("Failed to fetch Milvus collections:", error); } finally { setIsLoadingCollections(false); } };
      const timerId = setTimeout(fetchCollections, 500);
      return () => clearTimeout(timerId);
    } else if (node?.type === 'milvusNode') { setMilvusCollections([]); }
  }, [node?.type, nodeConfig.uri]);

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
  const handleChatNodeTestSend = async (e) => { e.preventDefault(); if (!testInputValue.trim() || isTesting) return; const userMessage = testInputValue; onNodeDataChange(node.id, { text: userMessage }); setChatHistory(prev => [...prev, { role: 'user', content: userMessage }]); setTestInputValue(''); setIsTesting(true); try { const chatPayload = { chatInput: userMessage }; if (chatSessionId) chatPayload.sessionId = chatSessionId; const response = await apiService.testChatTrigger(chatPayload); onSetNodeOutput({ node_id: node.id, node_type: node.data.title || 'Chat Node', node_status: response.status || 'success', node_output: response }); if (response?.status === 'success' && response.data) { if (response.data.sessionId) setChatSessionId(response.data.sessionId); } else { setChatHistory(prev => [...prev, { role: 'bot', content: "Received an unexpected response. See 'Node Output' for details.", isError: true }]); } } catch (error) { onSetNodeOutput({ node_id: node.id, node_type: node.data.title || 'Chat Node', node_status: 'error', node_output: { error: error.message || 'An unknown error occurred.' } }); setChatHistory(prev => [...prev, { role: 'bot', content: `Error: ${error.message || 'An unknown error occurred.'}`, isError: true }]); } finally { setIsTesting(false); } };
  const handleAgentChatTestSend = async (e) => {
    e.preventDefault();
    if (!agentTestInputValue.trim() || isTesting) return;

    const userMessage = agentTestInputValue;
    setAgentChatHistory(prev => [...prev, { role: 'user', content: userMessage }]);
    setAgentTestInputValue('');
    setIsTesting(true);

    try {
        const currentSessionId = agentChatSessionId || `session_${Date.now()}`;
        const llmParamsFromConfig = nodeConfig.llm_params || {};

        // Construct the llm_params object exactly as the API expects
        const finalLlmParams = {
            source_type: "connected_chat",
            llm_provider: llmParamsFromConfig.llm_provider,
            model_name: llmParamsFromConfig.model_name,
            api_key: llmParamsFromConfig.api_key || "",
            session_id: currentSessionId,
            memory_type: llmParamsFromConfig.memory_type,
            memory_category: llmParamsFromConfig.memory_category,
            max_tokens: Number(llmParamsFromConfig.max_tokens) || 100,
            temperature: Number(llmParamsFromConfig.temperature) || 0.7,
        };

        const payload = {
            chatInput: userMessage,
            sessionId: currentSessionId,
            llm_params: finalLlmParams
        };
        
        const response = await apiService.testChatTrigger(payload);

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
        onSetNodeOutput({ node_id: node.id, node_type: node.data.title, node_status: 'success', node_output: response });
    } catch (error) {
        const errorMessage = error.message || 'An unknown error occurred.';
        setAgentChatHistory(prev => [...prev, { role: 'bot', content: `Error: ${errorMessage}`, isError: true }]);
        onSetNodeOutput({ node_id: node.id, node_type: node.data.title, node_status: 'error', node_output: { error: errorMessage } });
    } finally {
        setIsTesting(false);
    }
  };




  const handleDeleteAccount = async () => { const integrationId = connectedOutlookAccounts[0]?.integration_id; if (!integrationId) { alert("Error: Could not find an account to disconnect."); return; } const accountName = connectedOutlookAccounts[0]?.username || `Account (${integrationId.substring(0, 8)}...)`; if (window.confirm(`Are you sure you want to disconnect the account: ${accountName}? This cannot be undone.`)) { try { await apiService.deleteOutlookAccount(integrationId); alert("Account disconnected successfully."); const response = await apiService.listOutlookAccounts(); setConnectedOutlookAccounts(response.accounts || []); handleConfigChange({ target: { name: 'integration_id', value: '' } }); } catch (error) { console.error("Failed to disconnect account:", error); alert(`Failed to disconnect account: ${error.message}`); } } };
  const handleJsonTextChange = (e) => { const { name, value } = e.target; setJsonInputValues(prev => ({ ...prev, [name]: value })); };
  const handleJsonTextBlur = (e) => { const { name, value } = e.target; try { const parsed = JSON.parse(value); const newConfig = { ...nodeConfig, [name]: parsed }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); } catch (err) { console.error("Invalid JSON format for field:", name); alert(`Invalid JSON format in the '${name.replace(/_/g, ' ')}' field. Please correct it.`); } };
  const handleTestOutlookOperation = async () => { if (!nodeConfig.integration_id || !nodeConfig.operation) { alert("Please select an account and an operation first."); return; } setIsTesting(true); try { const payload = { ...nodeConfig }; const operation = payload.operation; delete payload.operation; const response = await apiService.executeOutlookOperation(operation, payload); onSetNodeOutput({ node_id: node.id, node_type: node.data.title || 'Outlook Node', node_status: 'success', node_output: response }); alert(`Successfully tested the '${operation}' operation! Check the "Node Output" tab for the result.`); } catch (error) { onSetNodeOutput({ node_id: node.id, node_type: node.data.title || 'Outlook Node', node_status: 'error', node_output: { error: error.message || 'An unknown error occurred.' } }); alert(`Error testing operation: ${error.message}`); } finally { setIsTesting(false); } };

  
    const renderOutputNodeContent = () => ( <GenericTitledPanel node={node}><div className="form-container"><p style={{ marginBottom: '20px', lineHeight: '1.5', textAlign: 'center', color: '#666' }}><br />Click the button below to view the full output from the last execution.</p><button className="save-button" onClick={onShowOutput} disabled={!canShowOutput} title={canShowOutput ? "View the output of the last run" : "Run the workflow to generate an output."} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><FiFileText /> View Output</button></div></GenericTitledPanel>);
  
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
            const response = await apiService.uploadUrl(urlInputValue);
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

    const handleUploadStagedFiles = async () => {
        if (stagedFiles.length === 0) return;
        setIsUploading(true);
        try {
            const response = await apiService.uploadMultipleFiles(stagedFiles);
            
            // Set the full API response to be displayed in the "Node Output" panel
            onSetNodeOutput({
                node_id: node.id,
                node_type: node.type,
                node_status: response.success ? 'success' : 'error',
                node_output: response, // Pass the entire response object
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
                const kbResponse = await apiService.getFilesMetadata();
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
            const response = await apiService.uploadUrl(urlInputValue);
            
            // Set the full API response to be displayed in the "Node Output" panel
            onSetNodeOutput({
                node_id: node.id,
                node_type: node.type,
                node_status: response.status,
                node_output: response, // Pass the entire response object
            });

            if (response && response.status === 'success' && response.message && response.message.public_url) {
                const newUrl = response.message.public_url;
                const currentPaths = nodeConfig.file_paths || [];
                const newConfig = { ...nodeConfig, file_paths: [...currentPaths, newUrl] };
                setNodeConfig(newConfig);
                onNodeDataChange(node.id, { config: newConfig });
                setUrlInputValue(''); // Clear input on success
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
              <button className="upload-button upload-confirm-btn" style={{width: '100%', marginTop: '10px'}} onClick={handleUploadStagedFiles} disabled={isUploading}>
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




















  const renderTextNodeContent = () => ( <GenericTitledPanel node={node}><div className="form-group-right-panel"><label htmlFor="text-content">Content</label>{isEditingText ? (<><textarea id="text-content" rows="10" value={textContent} onChange={(e) => setTextContent(e.target.value)} placeholder="Enter text..."></textarea><button className="save-button" onClick={handleSaveText}>Save</button></>) : (<><div className="text-display-box"><pre>{node.data.text || 'No text set.'}</pre></div><button className="edit-button" onClick={() => setIsEditingText(true)}>Edit</button></>)}</div></GenericTitledPanel>);
  const renderWebhookTriggerNodeContent = () => { const handleLocalConfigChange = (e) => { const { name, value } = e.target; const newConfig = { ...nodeConfig, [name]: value }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); }; return ( <GenericTitledPanel node={node}><div className="form-container"><div className="form-group"><label>Method</label><select name="method" value={nodeConfig.method || 'POST'} onChange={handleLocalConfigChange}><option value="GET">GET</option><option value="POST">POST</option></select></div><div className="form-group"><label>Content Type</label><select name="content_type" value={nodeConfig.content_type || 'application/json'} onChange={handleLocalConfigChange}><option value="application/json">application/json</option><option value="text/plain">text/plain</option></select></div><div className="form-group"><label>Endpoint URL</label><input type="text" name="endpoint_url" value={nodeConfig.endpoint_url || ''} onChange={handleLocalConfigChange} placeholder="e.g., /my-webhook-endpoint" /></div></div></GenericTitledPanel> ); };
  const renderScheduleTriggerNodeContent = () => { const handleLocalConfigChange = (e) => { const { name, value, type } = e.target; const newConfig = { ...nodeConfig, [name]: type === 'number' ? parseInt(value, 10) || 0 : value }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); }; const handleTimeChange = (index, field, value) => { const currentTimes = Array.isArray(nodeConfig.trigger_times) ? nodeConfig.trigger_times : []; const newTimes = [...currentTimes]; let numValue = parseInt(value, 10); if (isNaN(numValue)) numValue = 0; if (field === 'hour') numValue = Math.max(0, Math.min(23, numValue)); else numValue = Math.max(0, Math.min(59, numValue)); newTimes[index] = { ...newTimes[index], [field]: numValue }; const newConfig = { ...nodeConfig, trigger_times: newTimes }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); }; const addTime = () => { const currentTimes = Array.isArray(nodeConfig.trigger_times) ? nodeConfig.trigger_times : []; const newTimes = [...currentTimes, { hour: 0, minute: 0, second: 0 }]; const newConfig = { ...nodeConfig, trigger_times: newTimes }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); }; const removeTime = (index) => { const currentTimes = Array.isArray(nodeConfig.trigger_times) ? nodeConfig.trigger_times : []; const newTimes = currentTimes.filter((_, i) => i !== index); const newConfig = { ...nodeConfig, trigger_times: newTimes }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); }; return ( <GenericTitledPanel node={node}><div className="form-container"><div className="form-group"><label>Schedule Type</label><select name="schedule_type" value={nodeConfig.schedule_type || 'daily'} onChange={handleLocalConfigChange}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div><div className="form-group"><label>Timezone</label><select name="timezone" value={nodeConfig.timezone || 'Asia/Kolkata'} onChange={handleLocalConfigChange}>{TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}</select></div><div className="form-group"><label>Max Runs</label><input type="number" name="max_runs" min="0" value={nodeConfig.max_runs ?? 1} onChange={handleLocalConfigChange} /></div><div className="form-group"><label>Trigger Times (HH:MM:SS)</label>{(nodeConfig.trigger_times || []).map((time, index) => ( <div key={index} className="multi-input-row"><input type="number" value={time.hour ?? 0} onChange={(e) => handleTimeChange(index, 'hour', e.target.value)} placeholder="HH" min="0" max="23" /><span>:</span><input type="number" value={time.minute ?? 0} onChange={(e) => handleTimeChange(index, 'minute', e.target.value)} placeholder="MM" min="0" max="59" /><span>:</span><input type="number" value={time.second ?? 0} onChange={(e) => handleTimeChange(index, 'second', e.target.value)} placeholder="SS" min="0" max="59" /><button className="remove-time-btn" onClick={() => removeTime(index)} title="Remove time"><FiX /></button></div> ))}<button className="add-time-btn" onClick={addTime}>+ Add Time</button></div></div></GenericTitledPanel> ); };
  const renderOcrNodeContent = () => { const handleFileSelectForOcr = (event) => { const file = event.target.files[0]; if (file?.type.startsWith('image/')) { setStagedFiles([file]); } else if (file) { alert("Please select a valid image file (e.g., PNG, JPG, JPEG)."); } if (event.target) event.target.value = null; }; const handleUploadForOcr = async () => { if (stagedFiles.length === 0) return; setIsUploading(true); try { const result = await apiService.uploadFile(stagedFiles[0]); if (result.status === 'success' && result.message.public_url) { const newImageUrl = result.message.public_url; const newConfig = { ...nodeConfig, image_input: newImageUrl }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); } else { throw new Error(result.message || 'File upload failed to return a URL.'); } } catch (error) { console.error('OCR file upload failed:', error); alert(`Upload failed: ${error.message}`); } finally { setIsUploading(false); setStagedFiles([]); } }; const handleDragOver = (event) => { event.preventDefault(); if (!isUploading) setIsDragOver(true); }; const handleDragLeave = (event) => { event.preventDefault(); setIsDragOver(false); }; const handleDrop = (event) => { event.preventDefault(); setIsDragOver(false); if (isUploading) return; const file = Array.from(event.dataTransfer.files)[0]; if (file?.type.startsWith('image/')) { setStagedFiles([file]); } else if (file) { alert("Please drop a valid image file."); } }; return ( <GenericTitledPanel node={node}><div className="form-container"><div className="form-group"><label>API Key</label><input type="password" name="api_key" value={nodeConfig.api_key || ''} onChange={handleConfigChange} autoComplete="new-password" /></div><div className="form-group"><label>Model</label><input type="text" name="model" value={nodeConfig.model || ''} onChange={handleConfigChange} /></div><div className="or-separator"><span>SOURCE IMAGE</span></div><div className="form-group"><label>Image URL</label><input type="text" name="image_input" placeholder="Paste URL or drop node output here" value={nodeConfig.image_input || ''} onChange={handleConfigChange} onDrop={(e) => handleDropOnInput(e, 'image_input')} onDragOver={(e) => e.preventDefault()} /></div><div className="or-separator"><span>OR</span></div><div className={`form-group upload-area ${isDragOver ? 'drag-over' : ''}`} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}><input type="file" ref={fileInputRef} onChange={handleFileSelectForOcr} style={{ display: 'none' }} accept="image/*" /><p>Upload Image File</p><div className="upload-buttons-container"><button className="upload-button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>Choose Image</button></div></div>{stagedFiles.length > 0 && ( <div className="staged-files-section"><h4>Staged for Upload</h4><div className="staged-files-list"><div className="file-chip staged"><span>{stagedFiles[0].name}</span><button onClick={() => setStagedFiles([])} title="Cancel upload"><FiX /></button></div></div><button className="upload-button upload-confirm-btn" style={{width: '100%', marginTop: '10px'}} onClick={handleUploadForOcr} disabled={isUploading}>{isUploading ? <><FiLoader className="spinner" /> Uploading...</> : <><FiUpload /> Upload & Use Image</>}</button></div> )}</div></GenericTitledPanel> ); };
  const renderVlmNodeContent = () => { const handleFileSelectForVlm = (event) => { const file = event.target.files[0]; if (file?.type.startsWith('image/')) { setStagedFiles([file]); } else if (file) { alert("Please select a valid image file (e.g., PNG, JPG, JPEG)."); } if (event.target) event.target.value = null; }; const handleUploadForVlm = async () => { if (stagedFiles.length === 0) return; setIsUploading(true); try { const result = await apiService.uploadFile(stagedFiles[0]); if (result.status === 'success' && result.message.public_url) { const newImageUrl = result.message.public_url; const newConfig = { ...nodeConfig, file_url: newImageUrl }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); } else { throw new Error(result.message || 'File upload failed to return a URL.'); } } catch (error) { console.error('VLM file upload failed:', error); alert(`Upload failed: ${error.message}`); } finally { setIsUploading(false); setStagedFiles([]); } }; const handleDragOver = (event) => { event.preventDefault(); if (!isUploading) setIsDragOver(true); }; const handleDragLeave = (event) => { event.preventDefault(); setIsDragOver(false); }; const handleDrop = (event) => { event.preventDefault(); setIsDragOver(false); if (isUploading) return; const file = Array.from(event.dataTransfer.files)[0]; if (file?.type.startsWith('image/')) { setStagedFiles([file]); } else if (file) { alert("Please drop a valid image file."); } }; return ( <GenericTitledPanel node={node}><div className="form-container"><div className="form-group"><label>API Key</label><input type="password" name="api_key" value={nodeConfig.api_key || ''} onChange={handleConfigChange} autoComplete="new-password" /></div><div className="form-group"><label>API Endpoint</label><input type="text" name="api_endpoint" placeholder="https://..." value={nodeConfig.api_endpoint || ''} onChange={handleConfigChange} /></div><div className="form-group"><label>Model</label><input type="text" name="model" value={nodeConfig.model || ''} onChange={handleConfigChange} /></div><div className="form-group"><label>Prompt</label><textarea name="prompt" rows="3" value={nodeConfig.prompt || ''} onChange={handleConfigChange}></textarea></div><div className="or-separator"><span>SOURCE IMAGE</span></div><div className="form-group"><label>Image URL</label><input type="text" name="file_url" placeholder="Paste URL or drop node output here" value={nodeConfig.file_url || ''} onChange={handleConfigChange} onDrop={(e) => handleDropOnInput(e, 'file_url')} onDragOver={(e) => e.preventDefault()} /></div><div className="or-separator"><span>OR</span></div><div className={`form-group upload-area ${isDragOver ? 'drag-over' : ''}`} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}><input type="file" ref={fileInputRef} onChange={handleFileSelectForVlm} style={{ display: 'none' }} accept="image/*" /><p>Upload Image File</p><div className="upload-buttons-container"><button className="upload-button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>Choose Image</button></div></div>{stagedFiles.length > 0 && ( <div className="staged-files-section"><h4>Staged for Upload</h4><div className="staged-files-list"><div className="file-chip staged"><span>{stagedFiles[0].name}</span><button onClick={() => setStagedFiles([])} title="Cancel upload"><FiX /></button></div></div><button className="upload-button upload-confirm-btn" style={{width: '100%', marginTop: '10px'}} onClick={handleUploadForVlm} disabled={isUploading}>{isUploading ? <><FiLoader className="spinner" /> Uploading...</> : <><FiUpload /> Upload & Use Image</>}</button></div> )}</div></GenericTitledPanel> ); };
  const renderItiNodeContent = () => { const handleFileSelectForIti = (event) => { const file = event.target.files[0]; if (file?.type.startsWith('image/')) { setStagedFiles([file]); } else if (file) { alert("Please select a valid image file (e.g., PNG, JPG, JPEG)."); } if (event.target) event.target.value = null; }; const handleUploadForIti = async () => { if (stagedFiles.length === 0) return; setIsUploading(true); try { const result = await apiService.uploadFile(stagedFiles[0]); if (result.status === 'success' && result.message.public_url) { const newImageUrl = result.message.public_url; const newConfig = { ...nodeConfig, file_url: newImageUrl }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); } else { throw new Error(result.message || 'File upload failed to return a URL.'); } } catch (error) { console.error('ITI file upload failed:', error); alert(`Upload failed: ${error.message}`); } finally { setIsUploading(false); setStagedFiles([]); } }; const handleDragOver = (event) => { event.preventDefault(); if (!isUploading) setIsDragOver(true); }; const handleDragLeave = (event) => { event.preventDefault(); setIsDragOver(false); }; const handleDrop = (event) => { event.preventDefault(); setIsDragOver(false); if (isUploading) return; const file = Array.from(event.dataTransfer.files)[0]; if (file?.type.startsWith('image/')) { setStagedFiles([file]); } else if (file) { alert("Please drop a valid image file."); } }; return ( <GenericTitledPanel node={node}><div className="form-container"><div className="form-group"><label>API Key</label><input type="password" name="api_key" value={nodeConfig.api_key || ''} onChange={handleConfigChange} autoComplete="new-password" /></div><div className="form-group"><label>API Endpoint</label><input type="text" name="api_endpoint" placeholder="https://..." value={nodeConfig.api_endpoint || ''} onChange={handleConfigChange} /></div><div className="form-group"><label>Model</label><input type="text" name="model" value={nodeConfig.model || ''} onChange={handleConfigChange} /></div><div className="form-group"><label>Prompt</label><textarea name="prompt" rows="3" placeholder="Describe the changes to make..." value={nodeConfig.prompt || ''} onChange={handleConfigChange}></textarea></div><div className="or-separator"><span>SOURCE IMAGE</span></div><div className="form-group"><label>Source Image URL</label><input type="text" name="file_url" placeholder="Paste URL or drop node output here" value={nodeConfig.file_url || ''} onChange={handleConfigChange} onDrop={(e) => handleDropOnInput(e, 'file_url')} onDragOver={(e) => e.preventDefault()} /></div><div className="or-separator"><span>OR</span></div><div className={`form-group upload-area ${isDragOver ? 'drag-over' : ''}`} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}><input type="file" ref={fileInputRef} onChange={handleFileSelectForIti} style={{ display: 'none' }} accept="image/*" /><p>Upload Image File</p><div className="upload-buttons-container"><button className="upload-button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>Choose Image</button></div></div>{stagedFiles.length > 0 && ( <div className="staged-files-section"><h4>Staged for Upload</h4><div className="staged-files-list"><div className="file-chip staged"><span>{stagedFiles[0].name}</span><button onClick={() => setStagedFiles([])} title="Cancel upload"><FiX /></button></div></div><button className="upload-button upload-confirm-btn" style={{width: '100%', marginTop: '10px'}} onClick={handleUploadForIti} disabled={isUploading}>{isUploading ? <><FiLoader className="spinner" /> Uploading...</> : <><FiUpload /> Upload & Use Image</>}</button></div> )}</div></GenericTitledPanel> ); };
  const renderSpeechToTextNodeContent = () => { const handleFileSelectForStt = (event) => { const file = event.target.files[0]; if (file?.type.startsWith('audio/')) setStagedFiles([file]); else if (file) alert("Please select a valid audio file (e.g., MP3, WAV, OGG)."); if (event.target) event.target.value = null; }; const handleUploadForStt = async () => { if (stagedFiles.length === 0) return; setIsUploading(true); try { const result = await apiService.uploadFile(stagedFiles[0]); if (result.status === 'success' && result.message.public_url) { const newAudioUrl = result.message.public_url; const newConfig = { ...nodeConfig, file_url: newAudioUrl }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); const response = await apiService.getFilesMetadata(['.mp3', '.wav', '.ogg', '.m4a']); if (response.data) setKnowledgeBaseAudio(response.data); } else { throw new Error(result.message || 'File upload failed to return a URL.'); } } catch (error) { console.error('STT file upload failed:', error); alert(`Upload failed: ${error.message}`); } finally { setIsUploading(false); setStagedFiles([]); } }; const handleSelectKBAudio = (file) => { const syntheticEvent = { target: { name: 'file_url', value: file.file_url } }; handleConfigChange(syntheticEvent); }; const handleDragOver = (event) => { event.preventDefault(); if (!isUploading) setIsDragOver(true); }; const handleDragLeave = (event) => { event.preventDefault(); setIsDragOver(false); }; const handleDrop = (event) => { event.preventDefault(); setIsDragOver(false); if (isUploading) return; const file = Array.from(event.dataTransfer.files)[0]; if (file?.type.startsWith('audio/')) setStagedFiles([file]); else if (file) alert("Please drop a valid audio file (e.g., MP3, WAV, OGG)."); }; return ( <GenericTitledPanel node={node}><div className="form-container"><div className="form-group"><label>API Key</label><input type="password" name="api_key" value={nodeConfig.api_key || ''} onChange={handleConfigChange} autoComplete="new-password" /></div><div className="form-group"><label>Model</label><input type="text" name="model" value={nodeConfig.model || ''} onChange={handleConfigChange} /></div><div className="or-separator"><span>SOURCE AUDIO</span></div><div className="form-group"><label>Audio URL</label><input type="text" name="file_url" placeholder="Paste source audio URL here" value={nodeConfig.file_url || ''} onChange={handleConfigChange} /></div><div className="or-separator"><span>OR</span></div><div className={`form-group upload-area ${isDragOver ? 'drag-over' : ''}`} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}><input type="file" ref={fileInputRef} onChange={handleFileSelectForStt} style={{ display: 'none' }} accept="audio/*" /><p>Upload Audio File</p><div className="upload-buttons-container"><button className="upload-button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>Choose Audio</button></div></div>{stagedFiles.length > 0 && ( <div className="staged-files-section"><h4>Staged for Upload</h4><div className="staged-files-list"><div className="file-chip staged"><span>{stagedFiles[0].name}</span><button onClick={() => setStagedFiles([])} title="Cancel upload"><FiX /></button></div></div><button className="upload-button upload-confirm-btn" style={{width: '100%', marginTop: '10px'}} onClick={handleUploadForStt} disabled={isUploading}>{isUploading ? <><FiLoader className="spinner" /> Uploading...</> : <><FiUpload /> Upload & Use Audio</>}</button></div> )}<div className="or-separator"><span>OR</span></div><div className="knowledge-base-section"><h4>Select from Knowledge Base</h4>{isLoadingKBAudio ? <div className="kb-loading"><FiLoader className="spinner" /> Loading audio files...</div> : ( <ul className="kb-file-list">{knowledgeBaseAudio.length > 0 ? knowledgeBaseAudio.map((file, index) => { const isSelected = nodeConfig.file_url === file.file_url; return ( <li key={file.file_id} onClick={() => handleSelectKBAudio(file)} title={isSelected ? "Audio is already selected" : "Click to select this audio file"} className={`${isSelected ? 'selected' : ''}`}><span className="kb-file-counter">{index + 1}.</span><div className="kb-file-details"><p><strong>File Name:</strong> <span>{file.file_name || 'Untitled File'}</span></p></div></li> ); }) : <p className="kb-empty">No compatible audio files in knowledge base.</p>}</ul> )}</div></div></GenericTitledPanel> ); };
  const renderAIAgentPanel = () => { const toggleAgentSection = (section) => setExpandedAgentSections(prev => ({ ...prev, [section]: !prev[section] })); const handleAgentConfigChange = (path, value) => 
    { const newConfig = JSON.parse(JSON.stringify(nodeConfig)); 
      let current = newConfig; for (let i = 0; i < path.length - 1; i++) { current[path[i]] = current[path[i]] || {}; current = current[path[i]]; } current[path[path.length - 1]] = value; 
      setNodeConfig(newConfig); const dataToUpdate = { config: newConfig }; if (path.length === 1 && path[0] === 'agent_name') dataToUpdate.title = value || 'AI Agent'; onNodeDataChange(node.id, dataToUpdate); }; const handleDropOnTextarea = (event, path) => { event.preventDefault(); const droppedData = event.dataTransfer.getData('application/json-path'); if (droppedData) { const textarea = event.target; const start = textarea.selectionStart; const end = textarea.selectionEnd; const currentValue = textarea.value; const newValue = `${currentValue.substring(0, start)}${droppedData}${currentValue.substring(end)}`; handleAgentConfigChange(path, newValue); setTimeout(() => { textarea.selectionStart = textarea.selectionEnd = start + droppedData.length; textarea.focus(); }, 0); } }; 
    // --- MODIFICATION START ---

    const handleMemoryTypeChange = (value) => {
        const newConfig = JSON.parse(JSON.stringify(nodeConfig));
        newConfig.llm_params = newConfig.llm_params || {};
        newConfig.llm_params.memory_type = value;
        newConfig.llm_params.params = {}; 

        switch (value) {
            case 'working':
                newConfig.llm_params.memory_category = 'simple';
                break;
            case 'episodic_memory':
                newConfig.llm_params.memory_category = 'mysql';
                break;
            case 'semantiq': // Changed from 'semantic_memory'
                newConfig.llm_params.memory_category = 'milvus';
                break;
            default:
                newConfig.llm_params.memory_category = 'simple';
        }
        setNodeConfig(newConfig);
        onNodeDataChange(node.id, { config: newConfig });
    };

    const handleMemoryCategoryChange = (value) => {
        handleAgentConfigChange(['llm_params', 'memory_category'], value);
        handleAgentConfigChange(['llm_params', 'params'], {}); 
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
                return <p className="kb-empty" style={{marginTop: '10px'}}>No configuration required for this category.</p>;
        }
    };

    const llmProviders = ['groq', 'openai', 'byteplus']; return ( <GenericTitledPanel node={node}>
      <div className="form-container"><div className="form-group">
        <label>Agent Name</label><input type="text" value={nodeConfig.agent_name || ''} onChange={(e) => handleAgentConfigChange(['agent_name'], e.target.value)}/></div>
        <div className="form-group"><label>Description</label><textarea rows="2" value={nodeConfig.description || ''} onChange={(e) => handleAgentConfigChange(['description'], e.target.value)}/></div>
        <hr className="agent-hr"/><div className="form-group"><label>Source Type</label><select value={nodeConfig.source_type || 'manual'} onChange={e => handleAgentConfigChange(['source_type'], e.target.value)}>
          <option value="manual">Manual</option>
          <option value="connected_chat">Connected Chat</option>
          {/* <option value="from_input">From Previous Node</option> */}
          </select></div>{nodeConfig.source_type === 'manual' && ( <div className="form-group"><label>Prompt Message</label><textarea rows="6" value={nodeConfig.prompt_message || ''} onChange={(e) => handleAgentConfigChange(['prompt_message'], e.target.value)} placeholder="Enter the full prompt for the agent... You can drag & drop values from 'Node Output'." onDrop={(e) => handleDropOnTextarea(e, ['prompt_message'])} onDragOver={(e) => e.preventDefault()} /></div> )}
      {nodeConfig.source_type === 'connected_chat' && ( 
        <>
          <div className="form-group">
            <label>Test Chat</label>
            <div className="agent-test-chat-wrapper">
              <TestChatPanel 
                onTestSend={handleAgentChatTestSend}
                isTesting={isTesting}
                testInputValue={agentTestInputValue}
                setTestInputValue={setAgentTestInputValue}
                chatHistory={agentChatHistory}
                chatContainerRef={chatContainerRef}
                onDrop={handleDropOnAgentChatInput}
                onDragOver={handleDragOverDefault}
              />
            </div>
          </div>
        </> 
      )}
      {nodeConfig.source_type === 'from_input' && ( <> <div className="form-group">
        {/* <label>Prompt Message</label> */}
        <textarea rows="6" value={nodeConfig.prompt_message || ''} onChange={(e) => handleAgentConfigChange(['prompt_message'], e.target.value)} placeholder="Enter a prompt template..."/></div> <div className="form-group"><label>Input from Previous Node (Test Data)</label><textarea rows="4" value={nodeConfig.input_data || ''} onChange={(e) => handleAgentConfigChange(['input_data'], e.target.value)} placeholder="Paste sample data that would come from a previous node to test this agent..."/></div> </> )}
      
      <AgentSubNodePanel title="LLM Configuration" icon={<FiCpu size={16}/>} isExpanded={expandedAgentSections.llm} onToggle={() => toggleAgentSection('llm')}><div className="form-group"><label>LLM Provider</label><select value={nodeConfig.llm_params?.llm_provider || ''} onChange={e => handleAgentConfigChange(['llm_params', 'llm_provider'], e.target.value)}>{llmProviders.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}</select></div><div className="form-group"><label>Model</label><input type="text" value={nodeConfig.llm_params?.model || ''} onChange={(e) => handleAgentConfigChange(['llm_params', 'model'], e.target.value)}/></div><div className="form-group"><label>API Key</label><input type="password" value={nodeConfig.llm_params?.api_key || ''} onChange={(e) => handleAgentConfigChange(['llm_params', 'api_key'], e.target.value)}/></div>
      <div className="form-group"><label>Max Tokens</label><input type="number" value={nodeConfig.llm_params?.max_tokens || ''} onChange={(e) => handleAgentConfigChange(['llm_params', 'max_tokens'], e.target.value === '' ? null : parseInt(e.target.value, 10))}/></div>
      <div className="form-group"><label>Temperature</label><input type="number" step="0.1" min="0" max="1" value={nodeConfig.llm_params?.temperature || ''} onChange={(e) => handleAgentConfigChange(['llm_params', 'temperature'], e.target.value === '' ? null : parseFloat(e.target.value))}/></div>
      </AgentSubNodePanel><AgentSubNodePanel title="Memory" icon={<FiArchive size={16}/>} isExpanded={expandedAgentSections.memory} onToggle={() => toggleAgentSection('memory')}>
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
        
      </GenericTitledPanel> ); 
    };
    // --- MODIFICATION END ---
  const handleSendTestEmail = async (emailData) => { setIsSendingEmail(true); try { const payload = { integration_id: emailData.integration_id, to: emailData.to, cc: emailData.cc, bcc: emailData.bcc, subject: emailData.subject, body: emailData.body, variables: {} }; await apiService.executeOutlookOperation('send_with_attachments', payload); alert("Test email sent successfully!"); setIsComposerOpen(false); } catch (error) { console.error("Failed to send test email:", error); if (error.message?.includes("InvalidAuthenticationToken") || error.message?.includes("token is expired")) { alert("Failed to send email: Your account token has expired. Please try connecting a new account or re-authenticating."); } else { alert(`Failed to send email: ${error.message}`); } } finally { setIsSendingEmail(false); } };
  const renderOutlookNodeContent = () => { const handleConnectNewAccount = () => { const authUrl = apiService.getOutlookAuthorizeUrl(); const popup = window.open(authUrl, 'OutlookAuth', 'width=500,height=600'); const interval = setInterval(() => { if (popup.closed) { clearInterval(interval); setRefreshTrigger(c => c + 1); } }, 500); }; const renderOperationFields = () => { const operation = nodeConfig.operation; switch (operation) { case 'send_with_attachments': return ( <> <div className="form-group"><label>To (JSON Array)</label><textarea name="to" rows="3" placeholder='["recipient1@example.com"]' value={jsonInputValues.to ?? JSON.stringify(nodeConfig.to || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> <div className="form-group"><label>CC (JSON Array)</label><textarea name="cc" rows="2" placeholder='["cc@example.com"]' value={jsonInputValues.cc ?? JSON.stringify(nodeConfig.cc || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> <div className="form-group"><label>BCC (JSON Array)</label><textarea name="bcc" rows="2" placeholder='["bcc@example.com"]' value={jsonInputValues.bcc ?? JSON.stringify(nodeConfig.bcc || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> <div className="form-group"><label>Subject</label><input type="text" name="subject" value={nodeConfig.subject || ''} onChange={handleConfigChange} placeholder="Monthly Report"/></div> <div className="form-group"><label>Body (HTML)</label><textarea name="body" rows="5" value={nodeConfig.body || ''} onChange={handleConfigChange} placeholder="<p>Hi {name}, see attached.</p>"></textarea></div> <div className="form-group"><label>Variables (JSON Object)</label><textarea name="variables" rows="4" placeholder='{ "name": "John" }' value={jsonInputValues.variables ?? JSON.stringify(nodeConfig.variables || {}, null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> <div className="form-group"><label>Attachments (JSON)</label><textarea name="attachments" rows="4" placeholder='(Optional) [{ "filename": "doc.pdf", "content_base64": "..." }]' value={jsonInputValues.attachments ?? JSON.stringify(nodeConfig.attachments || null, null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> </> ); case 'fetch_emails': return ( <> <div className="form-group"><label>Folder</label><input type="text" name="folder" value={nodeConfig.folder || 'inbox'} onChange={handleConfigChange} placeholder="inbox"/></div> <div className="form-group"><label>Limit</label><input type="number" name="limit" value={nodeConfig.limit ?? 10} onChange={handleConfigChange}/></div> <div className="form-group"><label>Skip</label><input type="number" name="skip" value={nodeConfig.skip ?? 0} onChange={handleConfigChange}/></div> <div className="form-group"><label>Filters (JSON Object)</label><textarea name="filters" rows="5" placeholder={'{\n  "unread": true,\n  "from": "sender@example.com"\n}'} value={jsonInputValues.filters ?? JSON.stringify(nodeConfig.filters || {}, null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> </> ); case 'get_email_body': return ( <> <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id from a fetched email"/></div> <div className="form-group"><label>Include Attachments List?</label><select name="include_attachments" value={nodeConfig.include_attachments ?? true} onChange={handleConfigChange}><option value={true}>Yes</option><option value={false}>No</option></select></div> </> ); case 'list_attachments': return ( <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id from a fetched email"/></div> ); case 'download_attachment': return ( <> <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id"/></div> <div className="form-group"><label>Attachment ID</label><input type="text" name="attachment_id" value={nodeConfig.attachment_id || ''} onChange={handleConfigChange} placeholder="Enter attachment_id"/></div> </> ); case 'mark_as_read': return ( <> <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id"/></div> <div className="form-group"><label>Mark as Read?</label><select name="is_read" value={nodeConfig.is_read ?? true} onChange={handleConfigChange}><option value={true}>Yes</option><option value={false}>No</option></select></div> </> ); case 'flag_email': return ( <> <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id"/></div> <div className="form-group"><label>Flag Status</label><select name="flag_status" value={nodeConfig.flag_status || 'flagged'} onChange={handleConfigChange}><option value="flagged">Flagged</option><option value="notFlagged">Not Flagged</option></select></div> </> ); case 'delete_email': return ( <> <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id"/></div> <div className="form-group"><label>Delete Permanently?</label><select name="permanent" value={nodeConfig.permanent ?? false} onChange={handleConfigChange}><option value={false}>No (Move to Trash)</option><option value={true}>Yes</option></select></div> </> ); case 'move_email': const folders = ['inbox', 'drafts', 'sentitems', 'deleteditems', 'archive', 'junkemail']; return ( <> <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id"/></div> <div className="form-group"><label>Destination Folder</label><select name="destination_folder" value={nodeConfig.destination_folder || 'archive'} onChange={handleConfigChange}>{folders.map(f => <option key={f} value={f}>{f}</option>)}</select></div> </> ); case 'mark_multiple_as_read': return ( <> <div className="form-group"><label>Message IDs (JSON Array)</label><textarea name="message_ids" rows="4" placeholder='["id1", "id2"]' value={jsonInputValues.message_ids ?? JSON.stringify(nodeConfig.message_ids || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> <div className="form-group"><label>Mark as Read?</label><select name="is_read" value={nodeConfig.is_read ?? true} onChange={handleConfigChange}><option value={true}>Yes</option><option value={false}>No</option></select></div> </> ); case 'flag_multiple_emails': return ( <> <div className="form-group"><label>Message IDs (JSON Array)</label><textarea name="message_ids" rows="4" placeholder='["id1", "id2"]' value={jsonInputValues.message_ids ?? JSON.stringify(nodeConfig.message_ids || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> <div className="form-group"><label>Flag Status</label><select name="flag_status" value={nodeConfig.flag_status || 'flagged'} onChange={handleConfigChange}><option value="flagged">Flagged</option><option value="notFlagged">Not Flagged</option></select></div> </> ); case 'delete_multiple_emails': return ( <> <div className="form-group"><label>Message IDs (JSON Array)</label><textarea name="message_ids" rows="4" placeholder='["id1", "id2"]' value={jsonInputValues.message_ids ?? JSON.stringify(nodeConfig.message_ids || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div> <div className="form-group"><label>Delete Permanently?</label><select name="permanent" value={nodeConfig.permanent ?? false} onChange={handleConfigChange}><option value={false}>No (Move to Trash)</option><option value={true}>Yes</option></select></div> </> ); default: return null; } }; const operations = [ { label: "Single Item Actions", options: [ { value: 'send_with_attachments', label: 'Send Email' }, { value: 'fetch_emails', label: 'Fetch Emails' }, { value: 'get_email_body', label: 'Get Email Body' }, { value: 'list_attachments', label: 'List Attachments' }, { value: 'download_attachment', label: 'Download Attachment' }, { value: 'mark_as_read', label: 'Mark as Read/Unread' }, { value: 'flag_email', label: 'Flag/Unflag Email' }, { value: 'delete_email', label: 'Delete Email' }, { value: 'move_email', label: 'Move Email' }, ] }, { label: "Bulk Actions", options: [ { value: 'mark_multiple_as_read', label: 'Bulk Mark as Read' }, { value: 'flag_multiple_emails', label: 'Bulk Flag Emails' }, { value: 'delete_multiple_emails', label: 'Bulk Delete Emails' }, ] } ]; return ( <GenericTitledPanel node={node}><div className="form-container"><div className="login-section"><div className="section-header-wrapper"><h4>Account Connection</h4><button onClick={() => setRefreshTrigger(c => c + 1)} className="refresh-button" title="Refresh account connection"><FiRefreshCw size={14} /></button></div><div className="form-group">{isLoadingAccounts ? (<div className="kb-loading"><FiLoader className="spinner" /> Loading Account...</div>) : connectedOutlookAccounts.length > 0 ? ( <div className="account-display-wrapper"><div className="account-display-box">{connectedOutlookAccounts[0].username}</div><button onClick={handleDeleteAccount} className="disconnect-button" title="Disconnect this account"><FiTrash2 size={18} /></button></div> ) : ( <><div className="no-account-placeholder">No Outlook account connected.</div><button className="login-button outlook" onClick={handleConnectNewAccount} style={{width: '100%', marginTop: '16px'}}><FaMicrosoft /> Connect New Outlook Account</button></> )}</div></div><hr className="agent-hr" /><div className="operation-header"><h4><FiSettings /> Operation</h4></div><div className="form-group"><select name="operation" className="operation-select" value={nodeConfig.operation || ''} onChange={handleConfigChange}><option value="">-- Select an Operation --</option>{operations.map(group => ( <optgroup key={group.label} label={group.label}>{group.options.map(op => ( <option key={op.value} value={op.value}>{op.label}</option> ))}</optgroup> ))}</select></div>{nodeConfig.operation ? ( <div className="parameters-section"><hr className="agent-hr" /><h4>Parameters for '{operations.flatMap(g => g.options).find(op => op.value === nodeConfig.operation)?.label}'</h4>{renderOperationFields()}<button className="save-button test-operation-button" style={{width: '100%', marginTop: '20px'}} onClick={handleTestOutlookOperation} disabled={isTesting || !nodeConfig.integration_id}>{isTesting ? <FiLoader className="spinner" /> : <FiCpu />}{isTesting ? 'Testing...' : `Test '${operations.flatMap(g => g.options).find(op => op.value === nodeConfig.operation)?.label}'`}</button></div> ) : ( <div className="parameter-placeholder"><FiSettings size={24} /><span>Select an operation above to configure its parameters.</span></div> )}</div></GenericTitledPanel> ); };
  const renderJupyterExecutorNodeContent = () => { const handleFileSelectForJupyter = (event) => { const file = event.target.files[0]; if (file?.name.endsWith('.ipynb')) setStagedFiles([file]); else if (file) alert("Please select a valid Jupyter Notebook file (.ipynb)."); if (event.target) event.target.value = null; }; const handleUploadForJupyter = async () => { if (stagedFiles.length === 0) return; setIsUploading(true); try { const result = await apiService.uploadFile(stagedFiles[0]); if (result.status === 'success' && result.message.public_url) { const newNotebookUrl = result.message.public_url; const newConfig = { ...nodeConfig, notebook_url: newNotebookUrl }; setNodeConfig(newConfig); onNodeDataChange(node.id, { config: newConfig }); const response = await apiService.getFilesMetadata(['.ipynb']); if (response.data) setKnowledgeBaseNotebooks(response.data); } else { throw new Error(result.message || 'File upload failed to return a URL.'); } } catch (error) { console.error('Jupyter notebook upload failed:', error); alert(`Upload failed: ${error.message}`); } finally { setIsUploading(false); setStagedFiles([]); } }; const handleSelectKBNotebook = (file) => { const syntheticEvent = { target: { name: 'notebook_url', value: file.file_url } }; handleConfigChange(syntheticEvent); }; const handleDragOver = (event) => { event.preventDefault(); if (!isUploading) setIsDragOver(true); }; const handleDragLeave = (event) => { event.preventDefault(); setIsDragOver(false); }; const handleDrop = (event) => { event.preventDefault(); setIsDragOver(false); if (isUploading) return; const file = Array.from(event.dataTransfer.files)[0]; if (file?.name.endsWith('.ipynb')) setStagedFiles([file]); else if (file) alert("Please drop a valid Jupyter Notebook file (.ipynb)."); }; return ( <GenericTitledPanel node={node}><div className="form-container"><div className="form-group"><label>Notebook URL</label><input type="text" name="notebook_url" placeholder="Paste .ipynb URL or select from below" value={nodeConfig.notebook_url || ''} onChange={handleConfigChange} /></div><div className={`form-group upload-area ${isDragOver ? 'drag-over' : ''}`} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}><input type="file" ref={fileInputRef} onChange={handleFileSelectForJupyter} style={{ display: 'none' }} accept=".ipynb" /><p>Drag & Drop .ipynb File</p><div className="upload-buttons-container"><button className="upload-button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>Choose Notebook</button></div></div>{stagedFiles.length > 0 && ( <div className="staged-files-section"><h4>Staged for Upload</h4><div className="staged-files-list"><div className="file-chip staged"><span>{stagedFiles[0].name}</span><button onClick={() => setStagedFiles([])} title="Cancel upload"><FiX /></button></div></div><button className="upload-button upload-confirm-btn" style={{width: '100%', marginTop: '10px'}} onClick={handleUploadForJupyter} disabled={isUploading}>{isUploading ? <><FiLoader className="spinner" /> Uploading...</> : <><FiUpload /> Upload & Use Notebook</>}</button></div> )}<div className="or-separator"><span>OR SELECT FROM KNOWLEDGE BASE</span></div><div className="knowledge-base-section"><h4>Available Notebooks (.ipynb)</h4>{isLoadingKBNotebooks ? <div className="kb-loading"><FiLoader className="spinner" /> Loading notebooks...</div> : ( <ul className="kb-file-list">{knowledgeBaseNotebooks.length > 0 ? knowledgeBaseNotebooks.map((file, index) => { const isSelected = nodeConfig.notebook_url === file.file_url; return ( <li key={file.file_id} onClick={() => handleSelectKBNotebook(file)} title={isSelected ? "Notebook is already selected" : "Click to select this notebook"} className={`${isSelected ? 'selected' : ''}`}><span className="kb-file-counter">{index + 1}.</span><div className="kb-file-details"><p><strong>File Name:</strong> <span>{file.file_name || 'Untitled'}</span></p><p><strong>Uploaded:</strong> <span>{new Date(file.upload_datetime).toLocaleString()}</span></p></div></li> ); }) : <p className="kb-empty">No .ipynb files found in knowledge base.</p>}</ul> )}</div></div></GenericTitledPanel> ); };

  const renderNodeContent = () => {
    if (LLM_NODE_TYPES.includes(node.type)) { return (<GenericLlmPanel node={node} nodeConfig={nodeConfig} handleConfigChange={handleConfigChange} testChatProps={{ onTestSend: handleTestSend, isTesting, testInputValue, setTestInputValue, chatHistory, chatContainerRef }}/>); }
    if (NON_CONFIGURABLE_VALIDATOR_NODES.includes(node.type)) { return (<GenericTitledPanel node={node}><div className="no-config-message"><p>This node's logic is pre-configured on the server and requires no user input.</p></div></GenericTitledPanel>); }
    const genericConfigNodes = [ ...EMBEDDING_NODE_TYPES, ...VECTOR_DB_NODE_TYPES, ...AI_SERVICE_NODES, ...LOGIC_NODES, 'filterNode', 'delayNode', ...DATABASE_NODE_TYPES, 'promptValidatorNode', ...ALL_GUARDRAIL_NODES, 'chunkingNode', 'FinancialReportNode', ...INTEGRATION_NODES.filter(n => n !== 'outlookNode'), 'universalMcpAdapterNode', 'apiCallToolNode', 'wikipediaScraperToolNode', 'ocrToolNode', 'mcpToolNode', 'outlookToolNode' ];
    if (genericConfigNodes.includes(node.type)) { return (<GenericTitledPanel node={node}><GenericConfigPanel nodeConfig={nodeConfig} handleConfigChange={handleConfigChange} handleJsonChange={handleJsonChange} nodeType={node.type} milvusCollections={milvusCollections} isLoadingCollections={isLoadingCollections} guardrails={guardrails} isLoadingGuardrails={isLoadingGuardrails} /></GenericTitledPanel>); }
    
    switch (node.type) {
      case 'textNode': return renderTextNodeContent();
      case 'inputNode': return ( <InputNodePanel node={node} testChatProps={{ onTestSend: handleChatNodeTestSend, isTesting, testInputValue, setTestInputValue, chatHistory, chatContainerRef }} /> );
      case 'webhookTriggerNode': return renderWebhookTriggerNodeContent();
      case 'scheduleTriggerNode': return renderScheduleTriggerNodeContent();
      case 'fileIONode': return renderFileExtractPanel();
      case 'upload_node': return renderMultiFileUploadPanel();
      case 'ocrNode': return renderOcrNodeContent();
      case 'vlmNode': return renderVlmNodeContent();
      case 'itiNode': return renderItiNodeContent();
      case 'speechToTextNode': return renderSpeechToTextNodeContent();
      case 'apiNode': return (<GenericTitledPanel node={node}>{renderApiNodeContent({ nodeConfig, handleConfigChange, handleJsonChange })}</GenericTitledPanel>);
      case 'outputNode': return renderOutputNodeContent();
      case 'aiAgentNode': return renderAIAgentPanel();
      case 'outlookNode': return renderOutlookNodeContent();
      case 'jupyterExecutorNode': return renderJupyterExecutorNodeContent();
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



