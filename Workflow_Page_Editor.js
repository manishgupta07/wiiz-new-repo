// // src/pages/Workflow_Page_Editor.js

// import React, { useState, useCallback, useRef, useMemo, useEffect } from 'react';
// import { useNavigate, useParams, useLocation } from 'react-router-dom';
// import 'reactflow/dist/style.css';
// import './Workflow_Page_Editor.css';
// import './CustomNode.css';
// import ReactFlow, { ReactFlowProvider, addEdge, applyNodeChanges, applyEdgeChanges, useReactFlow, Controls, Background, useOnViewportChange, getRectOfNodes } from 'reactflow';
// import { FaUndo, FaRedo, FaSearchMinus, FaSearchPlus, FaExpandArrowsAlt, FaPlay, FiPlus, FaStop, FaRegSave, FaFileExport, FaFolderOpen, FaFile, FaArrowLeft, FaEye, FaTrash, FaSearch, FaBug, FaStepForward, FaCalendarAlt } from 'react-icons/fa';
// import { FiCheckCircle, FiX, FiLoader } from 'react-icons/fi';

// import LeftPanel from './LeftPanel';
// import RightPanel from './RightPanel';
// import Console from './Console';
// import WorkflowNameEditor from './WorkflowNameEditor';
// import CustomNode from './CustomNode';
// import ProgressBar from './ProgressBar';
// import { nodeCategories, iconMap } from './nodeData';
// import { useLogger } from './hooks/useLogger';
// import CustomEdge from './CustomEdge';
// import * as apiService from './services/apiService';
// import SaveConfirmationModal from './SaveConfirmationModal';
// import ManageScheduledWorkflows from './ManageScheduledWorkflows';
// import { useAuth } from '../context/AuthContext';
// import IfElseNode from './IfElseNode';
// import SwitchNode from './SwitchNode';


// // Helper for ifElseNode logic
// const evaluateCondition = (inputValue, operator, conditionValue) => {
//   // Coerce types for numerical comparisons
//   const numInput = parseFloat(inputValue);
//   const numValue = parseFloat(conditionValue);

//   switch (operator) {
//     // String
//     case "equals": return String(inputValue) === String(conditionValue);
//     case "not_equals": return String(inputValue) !== String(conditionValue);
//     case "contains": return String(inputValue).includes(String(conditionValue));
//     case "not_contains": return !String(inputValue).includes(String(conditionValue));
//     case "starts_with": return String(inputValue).startsWith(String(conditionValue));
//     case "ends_with": return String(inputValue).endsWith(String(conditionValue));
//     case "is_empty": return inputValue === null || inputValue === undefined || String(inputValue).trim() === '';
//     case "is_not_empty": return inputValue !== null && inputValue !== undefined && String(inputValue).trim() !== '';
//     // Number
//     case "greater_than": return !isNaN(numInput) && !isNaN(numValue) && numInput > numValue;
//     case "less_than": return !isNaN(numInput) && !isNaN(numValue) && numInput < numValue;
//     case "greater_than_or_equal": return !isNaN(numInput) && !isNaN(numValue) && numInput >= numValue;
//     case "less_than_or_equal": return !isNaN(numInput) && !isNaN(numValue) && numInput <= numValue;
//     // Boolean
//     case "is_true": return inputValue === true || inputValue === 'true';
//     case "is_false": return inputValue === false || inputValue === 'false';
//     // Array (simple string split for mock)
//     case "in_list": return String(conditionValue).split(',').map(s => s.trim()).includes(String(inputValue));
//     case "not_in_list": return !String(conditionValue).split(',').map(s => s.trim()).includes(String(inputValue));
//     default: return false;
//   }
// };

// // A component to display a success notification toast.
// const SuccessToast = ({ isOpen, onClose, title, message, workflowId, onShowOutput, duration = 6000 }) => {
//   useEffect(() => {
//     if (isOpen) {
//       const timer = setTimeout(() => { onClose(); }, duration);
//       return () => clearTimeout(timer);
//     }
//   }, [isOpen, duration, onClose]);

//   if (!isOpen) return null;

//   return (
//     <div className="toast-container">
//       <div className="toast-icon"><FiCheckCircle size={24} /></div>
//       <div className="toast-content">
//         <p className="toast-title">{title}</p>
//         <p className="toast-message">{message}</p>
//         {workflowId && (<p className="toast-workflow-id">Workflow ID: <span>{workflowId}</span></p>)}
//         {onShowOutput && (
//           <button className="toast-action-button" onClick={onShowOutput}>
//             <FaEye /> Show Output
//           </button>
//         )}
//       </div>
//       <button className="toast-close-button" onClick={onClose}><FiX size={20} /></button>
//     </div>
//   );
// };

// // A custom hook to manage state with undo and redo functionality.
// const useUndoRedo = (initialState) => {
//   const [state, setState] = useState({ past: [], present: initialState, future: [] });
//   const canUndo = state.past.length > 0;
//   const canRedo = state.future.length > 0;

//   const undo = useCallback(() => {
//     setState((currentState) => {
//       const { past, present, future } = currentState;
//       if (past.length === 0) return currentState;
//       const previous = past[past.length - 1];
//       const newPast = past.slice(0, past.length - 1);
//       return { past: newPast, present: previous, future: [present, ...future] };
//     });
//   }, []);

//   const redo = useCallback(() => {
//     setState((currentState) => {
//       const { past, present, future } = currentState;
//       if (future.length === 0) return currentState;
//       const next = future[0];
//       const newFuture = future.slice(1);
//       return { past: [...past, present], present: next, future: newFuture };
//     });
//   }, []);

//   const set = useCallback((newState, overwrite = false) => {
//     setState((currentState) => {
//       const { past, present } = currentState;
//       const newPresent = typeof newState === 'function' ? newState(present) : newState;
//       if (newPresent === present) return currentState;
//       if (overwrite) return { ...currentState, present: newPresent };
//       return { past: [...past, present], present: newPresent, future: [] };
//     });
//   }, []);

//   const reset = useCallback((newInitialState) => {
//     setState({ past: [], present: newInitialState, future: [] });
//   }, []);

//   return [state.present, set, undo, redo, canUndo, canRedo, reset];
// };


// // The enhanced workflow modal component
// const Manage_Workflows = ({
//   isOpen,
//   onClose,
//   workflows,
//   templates,
//   onLoad,
//   onExecute,
//   onDelete,
//   currentPage,
//   totalPages,
//   onPageChange,
//   isLoading,
//   error,
//   searchTerm,
//   onSearchChange,
//   sortOrder,
//   onSortChange
// }) => {
//   const [activeTab, setActiveTab] = useState('user');

//   const filteredAndSortedItems = useMemo(() => {
//     const sourceList = activeTab === 'user' ? workflows : templates;
//     if (!sourceList) return [];

//     const filtered = sourceList.filter(wf =>
//       wf.workflow_name.toLowerCase().includes(searchTerm.toLowerCase())
//     );

//     return filtered.sort((a, b) => {
//       switch (sortOrder) {
//         case 'name_asc':
//           return a.workflow_name.localeCompare(b.workflow_name);
//         case 'name_desc':
//           return b.workflow_name.localeCompare(a.workflow_name);
//         case 'date_asc':
//           return new Date(a.update_datetime) - new Date(b.update_datetime);
//         case 'date_desc':
//         default:
//           return new Date(b.update_datetime) - new Date(a.update_datetime);
//       }
//     });
//   }, [workflows, templates, activeTab, searchTerm, sortOrder]);

//   if (!isOpen) return null;

//   const renderList = (items) => {
//     if (items.length > 0) {
//       return (
//         <ul className="workflow-list">
//           {items.map((wf) => (
//             <li key={wf.workflow_id} className="workflow-item">
//               <div className="workflow-info">
//                 <span className="workflow-name" title={wf.workflow_name}>{wf.workflow_name}</span>
//                 <span className="workflow-date">Last updated: {new Date(wf.update_datetime).toLocaleString()}</span>
//               </div>
//               <div className="workflow-actions">
//                 <button onClick={() => onLoad(wf.workflow_id)} className="action-btn load-btn" title="Load">
//                   <FaFolderOpen />
//                 </button>
//                 {activeTab === 'user' && (
//                   <button onClick={() => onDelete(wf.workflow_id, wf.workflow_name)} className="action-btn delete-btn" title="Delete">
//                     <FaTrash />
//                   </button>
//                 )}
//               </div>
//             </li>
//           ))}
//         </ul>
//       );
//     }
//     return (
//       <p className="no-workflows-message">
//         {searchTerm ? 'No items match your search.' : `No saved ${activeTab === 'user' ? 'workflows' : 'templates'} found.`}
//       </p>
//     );
//   };

//   return (
//     <div className="modal-overlay" onClick={onClose}>
//       <div className="modal-content" onClick={(e) => e.stopPropagation()}>
//         <div className="modal-header">
//           <h2>Manage Workflows</h2>
//           <button onClick={onClose} className="modal-close-btn"><FiX size={24} /></button>
//         </div>

//         <div className="modal-tabs">
//           <button
//             className={`tab-btn ${activeTab === 'user' ? 'active' : ''}`}
//             onClick={() => setActiveTab('user')}
//           >
//             My Workflows
//           </button>
//           <button
//             className={`tab-btn ${activeTab === 'template' ? 'active' : ''}`}
//             onClick={() => setActiveTab('template')}
//           >
//             Templates
//           </button>
//         </div>

//         <div className="modal-controls">
//           <div className="search-bar">
//             <FaSearch className="search-icon" />
//             <input
//               type="text"
//               placeholder="Search..."
//               value={searchTerm}
//               onChange={onSearchChange}
//             />
//           </div>
//           <select value={sortOrder} onChange={onSortChange} className="sort-dropdown">
//             <option value="date_desc">Sort by: Newest First</option>
//             <option value="date_asc">Sort by: Oldest First</option>
//             <option value="name_asc">Sort by: Name (A-Z)</option>
//             <option value="name_desc">Sort by: Name (Z-A)</option>
//           </select>
//         </div>
//         <div className="modal-body">
//           {isLoading && activeTab === 'user' ? (
//             <div className="loading-state">
//               <FiLoader className="spinner" size={32} />
//               <p>Loading Workflows...</p>
//             </div>
//           ) : error && activeTab === 'user' ? (
//             <div className="error-state">{error}</div>
//           ) : (
//             renderList(filteredAndSortedItems)
//           )}
//         </div>
//         {activeTab === 'user' && !isLoading && !error && totalPages > 1 && (
//           <div className="modal-footer">
//             <div className="pagination-controls">
//               <button
//                 onClick={() => onPageChange(currentPage - 1)}
//                 disabled={currentPage <= 1}
//                 className="pagination-button"
//               >
//                 &laquo; Previous
//               </button>
//               <span className="pagination-info">
//                 Page {currentPage} of {totalPages}
//               </span>
//               <button
//                 onClick={() => onPageChange(currentPage + 1)}
//                 disabled={currentPage >= totalPages}
//                 className="pagination-button"
//               >
//                 Next &raquo;
//               </button>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// const NewWorkflowModal = ({
//   isOpen,
//   onClose,
//   templates,
//   history,
//   onStartBlank,
//   onLoadWorkflow,
// }) => {
//   if (!isOpen) return null;

//   return (
//     <div className="new-workflow-modal-overlay" onClick={onClose}>
//       <div className="new-workflow-modal-content" onClick={(e) => e.stopPropagation()}>
//         <div className="new-workflow-modal-header">
//           <h1>Create or open a workflow</h1>
//           <button onClick={onClose} className="modal-close-btn"><FiX size={28} /></button>
//         </div>
//         <div className="new-workflow-modal-body">
//           <div className="workflow-section">
//             <h2>Start fresh</h2>
//             <div className="workflow-box-container single">
//               <div className="workflow-box blank" onClick={onStartBlank}>
//                 <FaFile size={40} />
//                 <h3>New Workflow</h3>
//                 <p>Begin with an empty canvas</p>
//               </div>
//             </div>
//           </div>

//           {templates && templates.length > 0 && (
//             <div className="workflow-section">
//               <h2>Start from a template</h2>
//               <div className="workflow-box-container">
//                 {templates.map(template => (
//                   <div key={template.workflow_id} className="workflow-box" onClick={() => onLoadWorkflow(template.workflow_id)}>
//                     <FaFileExport size={32} />
//                     <h3>{template.workflow_name}</h3>
//                     <p>Last updated: {new Date(template.update_datetime).toLocaleDateString()}</p>
//                   </div>
//                 ))}
//               </div>
//             </div>
//           )}

//           {history && history.length > 0 && (
//             <div className="workflow-section">
//               <h2>Open a recent workflow</h2>
//               <div className="workflow-box-container">
//                 {history.slice(0, 10).map(wf => ( // Show up to 10 recent items
//                   <div key={wf.workflow_id} className="workflow-box" onClick={() => onLoadWorkflow(wf.workflow_id)}>
//                     <FaFolderOpen size={32} />
//                     <h3>{wf.workflow_name}</h3>
//                     <p>Last updated: {new Date(wf.update_datetime).toLocaleDateString()}</p>
//                   </div>
//                 ))}
//               </div>
//             </div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// };


// const ValidationWarningModal = ({ isOpen, onClose }) => {
//   if (!isOpen) return null;

//   return (
//     <div className="modal-overlay">
//       <div className="modal-content-workflow-popup" style={{ maxWidth: '480px' }}>
//         <div className="modal-header">
//           <h2>Incomplete Workflow</h2>
//           <button onClick={onClose} className="modal-close-btn"><FiX /></button>
//         </div>
//         <div className="modal-body">
//           <p style={{ margin: '0 0 24px 0', color: '#6d6d6dff', lineHeight: '1.6' }}>
//             Your workflow cannot be saved or run because one or more nodes are not connected to the main flow.
//             <br /><br />
//             Please connect all nodes to form a single, complete workflow before proceeding.
//           </p>
//           <div className="save-modal-actions">
//             <button className="modal-action-btn" onClick={onClose}>Okay, I'll fix it</button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// // This local execution logic is still used by Debug Mode and the "Test Run" button in the Right Panel.
// const realOpenApiCall = async (prompt, config) => {
//   if (!config.apiKey) {
//     throw new Error('OpenAI API key is missing.');
//   }
//   const response = await fetch('https://api.openai.com/v1/chat/completions', {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
//     body: JSON.stringify({
//       model: config.model || 'gpt-3.5-turbo',
//       messages: [
//         { role: 'system', content: config.systemPrompt || 'You are a helpful assistant.' },
//         { role: 'user', content: prompt }
//       ],
//       temperature: parseFloat(config.temperature) || 0.7,
//       max_tokens: parseInt(config.maxTokens) || 150,
//     }),
//   });
//   if (!response.ok) {
//     const errorData = await response.json();
//     throw new Error(`API Error (${response.status}): ${errorData.error.message}`);
//   }
//   const data = await response.json();
//   return data.choices[0].message.content;
// };



// // A helper function for condition evaluation (can be placed above nodeExecutionLogic)
// const evaluateSwitchCondition = (val1, operator, val2, type) => {
//     let v1 = val1;
//     let v2 = val2;

//     if (type === 'number') {
//         v1 = parseFloat(v1);
//         v2 = parseFloat(v2);
//     } else if (type === 'integer') {
//         v1 = parseInt(v1, 10);
//         v2 = parseInt(v2, 10);
//     } else if (type === 'boolean') {
//         v1 = String(v1).toLowerCase() === 'true';
//         v2 = String(v2).toLowerCase() === 'true';
//     }

//     switch (operator) {
//         case "equals": return v1 === v2;
//         case "not_equals": return v1 !== v2;
//         case "contains": return String(v1).includes(String(v2));
//         case "not_contains": return !String(v1).includes(String(v2));
//         case "starts_with": return String(v1).startsWith(String(v2));
//         case "ends_with": return String(v1).endsWith(String(v2));
//         case "is_empty": return v1 === null || v1 === undefined || String(v1).trim() === '';
//         case "is_not_empty": return !(v1 === null || v1 === undefined || String(v1).trim() === '');
//         case "greater_than": return typeof v1 === 'number' && typeof v2 === 'number' && v1 > v2;
//         case "less_than": return typeof v1 === 'number' && typeof v2 === 'number' && v1 < v2;
//         case "greater_than_or_equal": return typeof v1 === 'number' && typeof v2 === 'number' && v1 >= v2;
//         case "less_than_or_equal": return typeof v1 === 'number' && typeof v2 === 'number' && v1 <= v2;
//         // Simplified regex and list for local testing
//         case "regex_match": return new RegExp(v2).test(v1);
//         case "in_list": return String(v2).split(',').map(s => s.trim()).includes(String(v1));
//         case "not_in_list": return !String(v2).split(',').map(s => s.trim()).includes(String(v1));
//         default: return false;
//     }
// };


// const nodeExecutionLogic = {
//   textNode: async (node, inputPayload, addLog) => node.data.text,
//   inputNode: async (node, inputPayload, addLog) => node.data.text,
//   outputNode: async (node, inputPayload, addLog) => {
//     addLog('Workflow finished. Final output is available.');
//     return inputPayload;
//   },
//   openAiGptNode: async (node, inputPayload, addLog) => {
//     if (!inputPayload) {
//       throw new Error('OpenAI node requires an input prompt.');
//     }
//     return await realOpenApiCall(inputPayload, node.data.config || {});
//   },
//   fileIONode: async (node, inputPayload, addLog) => {
//     const filePaths = node.data.config?.file_paths;
//     if (!filePaths || filePaths.length === 0) {
//       throw new Error('File Reader node is not configured. Please add files.');
//     }
//     addLog(`File Reader node providing ${filePaths.length} URL(s).`);
//     return filePaths;
//   },
//   fileUploadNode: async (node, inputPayload, addLog) => {
//     const filePaths = node.data.config?.file_paths;
//     if (!filePaths || filePaths.length === 0) {
//       throw new Error('File Upload node is not configured. Please upload files.');
//     }
//     addLog(`File Upload node providing ${filePaths.length} URL(s).`);
//     return filePaths;
//   },
//   bytePlusNode: async (node, input, addLog) => {
//     if (!input) throw new Error('BytePlus node requires input.');
//     return `Mock response from Skylark for: ${input.substring(0, 30)}...`;
//   },
//   apiNode: async (node, input, addLog) => {
//     addLog(`Calling API: ${node.data.config.method} ${node.data.config.url}`);
//     return { data: { id: 1, title: 'Mock API Response', body: 'This is a test body.' }, status: 200 };
//   },
//   toxicityValidatorNode: async (node, input, addLog) => {
//     addLog('Validating text for toxicity...');
//     return input; // Pass-through node
//   },
//   milvusNode: async (node, input, addLog) => {
//     addLog(`Storing content in Milvus collection: ${node.data.config.collection_name}`);
//     return 'Successfully stored in Milvus.';
//   },

//   ifElseNode: async (node, inputPayload, addLog) => {
//     const config = node.data.config || {};
//     const conditions = config.conditions || [];
//     const combinator = config.combinator || 'AND';
//     let overallResult = combinator === 'AND'; // Start with true for AND, false for OR

//     if (conditions.length === 0) {
//       addLog('If/Else node has no conditions, defaulting to false.', 'warning');
//       overallResult = false;
//     } else {
//       for (const condition of conditions) {
//         // For this mock, we assume the direct inputPayload is the value to test.
//         // A real implementation would resolve `condition.input` as a JSONPath against the payload.
//         const dataToTest = (condition.input && typeof inputPayload === 'object' && inputPayload !== null && inputPayload[condition.input])
//           ? inputPayload[condition.input]
//           : inputPayload;

//         const conditionResult = evaluateCondition(dataToTest, condition.operator, condition.value);

//         if (combinator === 'AND') {
//           if (!conditionResult) {
//             overallResult = false;
//             break; // No need to check further for AND
//           }
//         } else { // OR logic
//           if (conditionResult) {
//             overallResult = true;
//             break; // No need to check further for OR
//           }
//         }
//       }
//     }

//     const branchTaken = overallResult ? 'true' : 'false';
//     addLog(`If/Else condition resulted in: ${branchTaken}.`);

//     // Return a structured output that the execution loop can use
//     return {
//       output: inputPayload, // Pass the original payload through
//       branch_taken: branchTaken,
//       condition_result: overallResult,
//     };
//   },
//   switchNode: async (node, inputPayload, addLog) => {
//     const config = node.data.config || {};
//     const cases = config.cases || [];

//     for (let i = 0; i < cases.length; i++) {
//         const currentCase = cases[i];
//         // For local testing, we assume value1 is the direct inputPayload.
//         // A real implementation would resolve template strings like {{...}}
//         const value1 = inputPayload; 
        
//         const result = evaluateSwitchCondition(value1, currentCase.operator, currentCase.value2, currentCase.type);
        
//         if (result) {
//             const branch = `case_${i}`;
//             addLog(`Switch condition met for Case ${i + 1}. Taking branch: ${branch}`);
//             return {
//                 output: inputPayload, // Pass the original payload through
//                 branch_taken: branch,
//             };
//         }
//     }

//     addLog(`No switch conditions met. Taking default branch.`);
//     return {
//         output: inputPayload,
//         branch_taken: 'default',
//     };
//   },
//   matchNode: async (node, input, addLog) => {
//     addLog('Matching input against functions...');
//     return 'Classified as "Compliance Document".';
//   },
//   policyEnforcementNode: async (node, input, addLog) => {
//     addLog('Enforcing policies...');
//     return input; // Pass-through
//   },
//   filterNode: async (node, input, addLog) => {
//     addLog('Filtering content...');
//     return 'Filtered content without sensitive numbers.';
//   },
//   webhookTriggerNode: async (node, input, addLog) => {
//     addLog(`Webhook triggered via ${node.data.config.method} to ${node.data.config.endpoint_url}`);
//     return { "status": "webhook triggered successfully", "data": "mock webhook payload" };
//   },
//   scheduleTriggerNode: async (node, input, addLog) => {
//     addLog(`Schedule triggered with type: ${node.data.config.schedule_type} in timezone ${node.data.config.timezone}`);
//     return { "status": "schedule triggered successfully", "data": "mock schedule payload" };
//   },
//   promptValidatorNode: async (node, input, addLog) => {
//     addLog('Validating prompt...');
//     return node.data.config.user_prompt;
//   },
//   delayNode: async (node, input, addLog) => {
//     const delay = parseInt(node.data.config.delay_seconds, 10) * 1000;
//     addLog(`Delaying for ${node.data.config.delay_seconds} seconds...`);
//     await new Promise(res => setTimeout(res, delay));
//     return input;
//   },
//   qdrantNode: async (node, input, addLog) => {
//     addLog(`Querying Qdrant collection: ${node.data.config.collection_name}`);
//     return 'Mock data from Qdrant.';
//   },
//   itiNode: async (node, input, addLog) => {
//     addLog('Generating new image based on prompt and source image...');
//     return 'Mock ITI result: New image generated and available at a new URL.';
//   },
//   vlmNode: async (node, input, addLog) => {
//     addLog('Performing VLM analysis on image...');
//     return 'Mock VLM analysis result: The image contains a bus with number 1234.';
//   },
//   ocrNode: async (node, input, addLog) => {
//     addLog('Performing OCR on image...');
//     return 'This is the extracted text from the mock image.';
//   },
//   textToSpeechNode: async (node, input, addLog) => {
//     addLog('Converting text to speech...');
//     return 'Audio generated for the provided text.';
//   },
//   speechToTextNode: async (node, input, addLog) => {
//     addLog(`Transcribing audio from URL: ${node.data.config.file_url}`);
//     return 'This is the mock transcribed text from the audio file.';
//   },
//   pineconeNode: async (node, input, addLog) => {
//     addLog(`Processing Pinecone ${node.data.config.mode} operation on index: ${node.data.config.index_name}`);
//     return `Mock Pinecone ${node.data.config.mode} response`;
//   },
//   weaviateNode: async (node, input, addLog) => {
//     addLog(`Processing Weaviate ${node.data.config.mode} operation on index: ${node.data.config.index_name}`);
//     return `Mock Weaviate ${node.data.config.mode} response`;
//   },
//   openAiEmbeddingNode: async (node, input, addLog) => {
//     addLog(`Generating embedding with OpenAI model: ${node.data.config.model}`);
//     return `Mock embedding vector for: ${node.data.config.input_text.substring(0, 30)}...`;
//   },
//   bytePlusEmbeddingNode: async (node, input, addLog) => {
//     addLog(`Generating embedding with BytePlus model: ${node.data.config.model}`);
//     return `Mock embedding vector for: ${node.data.config.input_text.substring(0, 30)}...`;
//   },
//   embeddingNode: async (node, input, addLog) => {
//     addLog(`Generating embedding with Sentence Transformer model: ${node.data.config.model_name}`);
//     return `Mock embedding vector for input text...`;
//   },
//   MySQLNode: async (node, input, addLog) => {
//     addLog(`Executing MySQL ${node.data.config.operation} on database: ${node.data.config.database}`);
//     return `Mock MySQL ${node.data.config.operation} response`;
//   },
//   pgSqlNode: async (node, input, addLog) => {
//     addLog(`Executing PostgreSQL ${node.data.config.operation} on database: ${node.data.config.database}`);
//     return `Mock PostgreSQL ${node.data.config.operation} response`;
//   },
//   mongoDbNode: async (node, input, addLog) => {
//     addLog(`Executing MongoDB ${node.data.config.operation} on collection: ${node.data.config.collection}`);
//     return `Mock MongoDB ${node.data.config.operation} response`;
//   },
//   promptGuardrailNode: async (node, input, addLog) => {
//     addLog(`Applying Prompt Guardrail (mode: ${node.data.config.mode})`);
//     return input;
//   },
//   generationGuardrailNode: async (node, input, addLog) => {
//     addLog(`Applying Generation Guardrail (mode: ${node.data.config.mode})`);
//     return input;
//   },
//   inputGuardrailNode: async (node, input, addLog) => {
//     const guardrailName = node.data.config.guardrail_name || 'Unnamed Guardrail';
//     addLog(`Applying Input Guardrail: "${guardrailName}" (ID: ${node.data.config.guardrail_id})`);
//     return input;
//   },
//   retrievalGuardrailNode: async (node, input, addLog) => {
//     addLog(`Applying Retrieval Guardrail (mode: ${node.data.config.mode})`);
//     return input;
//   },
//   chunkingNode: async (node, input, addLog) => {
//     addLog(`Chunking text with chunk size: ${node.data.config.chunk_size}`);
//     return `Text chunked into pieces of ${node.data.config.chunk_size}.`;
//   },
//   FinancialReportNode: async (node, input, addLog) => {
//     addLog(`Generating financial report titled: "${node.data.config.title}"`);
//     return `Report generated for: ${node.data.config.title}`;
//   },
//   supabaseNode: async (node, input, addLog) => {
//     addLog(`Executing Supabase ${node.data.config.operation} on table: ${node.data.config.table_name}`);
//     return `Mock Supabase ${node.data.config.operation} response`;
//   },
//   aiAgentNode: async (node, input, addLog) => {
//     const config = node.data.config;
//     addLog(`Executing AI Agent: "${config.agent_name}"`);
//     addLog(`- LLM: ${config.llm_provider} (${config.model})`);
//     addLog(`- Memory: ${config.memory.memory_type} (${config.memory.memory_category})`);
//     addLog(`- Tools: ${(config.tools || []).length} configured`);
//     return `Mock response from agent "${config.agent_name}" for input: ${input}`;
//   },
//   outlookNode: async (node, input, addLog) => {
//     const config = node.data.config;
//     addLog(`Sending email from "${config.email}" to "${config.to.join(', ')}" with subject "${config.subject}"`);
//     return 'Mock response: Email sent successfully via Outlook.';
//   },
//   jupyterExecutorNode: async (node, input, addLog) => {
//     addLog(`Executing Jupyter Notebook from URL: ${node.data.config.file_url}`);
//     return `Mock response: Notebook executed, results available.`;
//   },
//   universalMcpAdapterNode: async (node, input, addLog) => {
//     const config = node.data.config;
//     addLog(`Executing MCP Adapter: "${config.mcp_name}" with tool: "${config.tool_name}"`);
//     return `Mock response from MCP tool "${config.tool_name}" for input: ${JSON.stringify(config.tool_input)}`;
//   },
//   default: async (node, inputPayload, addLog) => inputPayload,
// };

// const allNodeTypes = {};
// nodeCategories.forEach((category) => {
//   category.items.forEach((item) => {
//     allNodeTypes[item.id] = CustomNode;
//   });
// });

// allNodeTypes['IfNode'] = IfElseNode;


// let idCounter = 1;
// const getNewNodeId = () => `dndnode_${idCounter++}`;

// const IconButton = ({ children, tooltip, onClick, disabled = false }) => (
//   <div className="tooltip-container">
//     <button className="icon-button" onClick={onClick} disabled={disabled}>
//       {children}
//     </button>
//     <span className="tooltip-text">{tooltip}</span>
//   </div>
// );

// // The TopToolbar component
// const TopToolbar = ({
//   onRun,
//   onSave,
//   onLoad,
//   onNew,
//   onExport,
//   isRunning,
//   progress,
//   onStop,
//   onUndo,
//   onRedo,
//   canUndo,
//   canRedo,
//   workflowName,
//   onRename,
//   onShowOutput,
//   canShowOutput,
//   onExecute,
//   workflowId,
//   isDebugMode,
//   onStartDebug,
//   onStopDebug,
//   onNextStep,
//   canStartDebug,
//   nodeCount,
//   isScheduleWorkflow,
//   onManageSchedules,
// }) => {
//   const { zoomIn, zoomOut, fitView, setViewport } = useReactFlow();
//   const navigate = useNavigate();
//   const [zoomLevel, setZoomLevel] = useState(1);
//   useOnViewportChange({
//     onChange: (viewport) => setZoomLevel(viewport.zoom)
//   });

//   const handleFitView = () => {
//     if (nodeCount > 0) {
//       fitView({ minZoom: 0.5, maxZoom: 1, duration: 400 });
//     } else {
//       setViewport({ x: 200, y: 50, zoom: 1 }, { duration: 400 });
//     }
//   };

//   const runButtonText = isScheduleWorkflow ? "Schedule" : "Run";
//   const runButtonTooltip = isScheduleWorkflow
//     ? `Save and schedule "${workflowName}" to run automatically.`
//     : "Save and run the current workflow";

//   return (
//     <header className="top-toolbar">
//       <IconButton tooltip="Back to Home" onClick={() => navigate('/aistudio')}>
//         <FaArrowLeft size={18} />
//       </IconButton>

//       <div className="separator" />
//       <WorkflowNameEditor workflowName={workflowName} onRename={onRename} />
//       <div className="separator" />
//       <div className="icon-group">
//         <IconButton tooltip="Undo" onClick={onUndo} disabled={!canUndo}><FaUndo size={18} /></IconButton>
//         <IconButton tooltip="Redo" onClick={onRedo} disabled={!canRedo}><FaRedo size={18} /></IconButton>
//       </div>
//       <div className="separator" />
//       <div className="icon-group">
//         <IconButton tooltip="Zoom Out" onClick={() => zoomOut()}><FaSearchMinus size={18} /></IconButton>
//         <span className="zoom-level">{`${Math.round(zoomLevel * 100)}%`}</span>
//         <IconButton tooltip="Zoom In" onClick={() => zoomIn()}><FaSearchPlus size={18} /></IconButton>
//         <IconButton tooltip="Fit to Screen" onClick={handleFitView}><FaExpandArrowsAlt size={18} /></IconButton>
//       </div>
//       <div className="toolbar-right">
//         <div className="icon-group">
//           <button className="text-button" onClick={onShowOutput} disabled={!canShowOutput} title={!canShowOutput ? "Run a workflow first to see output" : "Show output of the last run"}>
//             <FaEye /> Output
//           </button>
//           <button className="text-button" onClick={onNew}><FaFile /> New</button>
//           <button className="text-button" onClick={onSave}><FaRegSave /> Save</button>
//           <button className="text-button" onClick={onLoad}><FaFolderOpen /> Load</button>
//           <button className="text-button" onClick={onManageSchedules}><FaCalendarAlt /> Schedules</button>
//           <button className="text-button" onClick={onExport}><FaFileExport /> Export</button>
//         </div>
//         {isRunning && (
//           <div className="progress-container">
//             <ProgressBar progress={progress} />
//             <span className="progress-text">{Math.round(progress)}%</span>
//           </div>
//         )}

//         {isDebugMode ? (
//           <>
//             <button className="text-button next-step-button" onClick={onNextStep}>
//               <FaStepForward /> Next Step
//             </button>
//             <button className="stop-button debug" onClick={onStopDebug}>
//               <FaStop /> Stop Debug
//             </button>
//           </>
//         ) : (
//           <>
//             <button
//               className="text-button debug-button"
//               onClick={onStartDebug}
//               disabled={isRunning || !canStartDebug}
//               title={!canStartDebug ? "Workflow is empty, cannot start debug." : "Start step-by-step debugging"}
//             >
//               <FaBug /> Debug
//             </button>
//             {isRunning ? (
//               <button className="stop-button" onClick={onStop}><FaStop /> Stop</button>
//             ) : workflowId ? (


//               <button className="run-button" onClick={onExecute} disabled={isScheduleWorkflow} title={isScheduleWorkflow ? "Scheduled workflows cannot be executed on demand." : `Execute the saved version of "${workflowName}"`}>
//                 <FaPlay /> Execute
//               </button>
//             ) : (
//               <button className="run-button" onClick={onRun} title={runButtonTooltip}>
//                 <FaPlay /> {runButtonText}
//               </button>


//             )}
//           </>
//         )}
//       </div>
//     </header>
//   );
// };

// const WorkflowEditor = () => {
//   const [flowState, setFlowState, undo, redo, canUndo, canRedo, resetFlowState] = useUndoRedo({ nodes: [], edges: [] });
//   const { nodes, edges } = flowState;
//   const [reactFlowInstance, setReactFlowInstance] = useState(null);
//   const [selectedNode, setSelectedNode] = useState(null);
//   const { logs, addLog } = useLogger();
//   const { user } = useAuth();
//   const [clipboard, setClipboard] = useState(null);
//   const [isRunning, setIsRunning] = useState(false);
//   const [progress, setProgress] = useState(0);
//   const isExecutionStopped = useRef(false);
//   const [currentWorkflowId, setCurrentWorkflowId] = useState(null);
//   const [currentWorkflowName, setCurrentWorkflowName] = useState('AI Workflow Studio');
//   const [isModalOpen, setIsModalOpen] = useState(false);
//   const [isNewWorkflowModalOpen, setIsNewWorkflowModalOpen] = useState(false);
//   const [isSchedulesModalOpen, setIsSchedulesModalOpen] = useState(false);
//   const [savedWorkflows, setSavedWorkflows] = useState([]);
//   const [templateWorkflows, setTemplateWorkflows] = useState([]);
//   const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
//   const [toastInfo, setToastInfo] = useState({ isOpen: false, title: '', message: '', workflowId: null });
//   const [lastExecutionInfo, setLastExecutionInfo] = useState({ workflowId: null, executionId: null });
//   const [isValidationWarningOpen, setIsValidationWarningOpen] = useState(false);

//   const edgeTypes = useMemo(() => ({ default: CustomEdge }), []);

//   const [currentPage, setCurrentPage] = useState(1);
//   const [totalPages, setTotalPages] = useState(1);
//   const [isLoadingWorkflows, setIsLoadingWorkflows] = useState(false);
//   const [workflowError, setWorkflowError] = useState(null);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [sortOrder, setSortOrder] = useState('date_desc');

//   const [isDebugMode, setIsDebugMode] = useState(false);
//   // const [debugState, setDebugState] = useState({
//   //   debugQueue: [],
//   //   payloads: {},
//   //   visited: new Set(),
//   // });

//   const [debugState, setDebugState] = useState({
//     debugQueue: [],
//     payloads: {},
//     visited: new Set(),
//   });

//   const [lastNodeOutput, setLastNodeOutput] = useState(null);
//   const [nodeTestOutputs, setNodeTestOutputs] = useState({});

//   const nodeTestOutputsRef = useRef({});

//   useEffect(() => {
//     nodeTestOutputsRef.current = nodeTestOutputs;
//   }, [nodeTestOutputs]);

//   const startNode = useMemo(() => nodes.find(n => !edges.some(e => e.target === n.id)), [nodes, edges]);
//   const isScheduleWorkflow = useMemo(() => startNode && startNode.type === 'scheduleTriggerNode', [startNode]);

//   // --- CORRECTED CODE BLOCK ---
//   /**
//    * A centralized utility to convert frontend node IDs to the PascalCase format
//    * expected by the backend API. This ensures symmetrical conversion for saving and loading.
//    */
//   const toPascalCase = (str) => {
//     if (!str) return '';
//     if (str === 'scheduleTriggerNode') return 'ScheduleNode';
//     if (str.includes('GuardrailNode')) return 'GuardrailNode';
//     if (str === 'chunkingNode') return 'ChunkingNode';
//     if (str === 'aiAgentNode') return 'AgentNode';
//     if (str === 'upload_node') return 'UploadNode';
//     if (str === 'ocrNode') return 'OCRNode';
//     if (str === 'vlmNode') return 'VLMNode';
//     if (str === 'itiNode') return 'ITINode';
//     if (str === 'universalMcpAdapterNode') return 'UniversalMCPAdapterNode';
//     return str.charAt(0).toUpperCase() + str.slice(1);
//   };

//   const nodeInfoMap = useMemo(() => {
//     const map = new Map();
//     nodeCategories.forEach(category => {
//       category.items.forEach(item => {
//         // Now this works perfectly because the function is defined above
//         const apiType = toPascalCase(item.id);
//         map.set(apiType, { ...item, category: category.category });
//       });
//     });
//     return map;
//   }, []);

//   const nodesRef = useRef(nodes);
//   useEffect(() => {
//     nodesRef.current = nodes;
//   }, [nodes]);

//   /**
//    * Creates a map from internal React Flow node IDs (e.g., 'dndnode_3')
//    * to user-friendly semantic IDs (e.g., 'file_upload_node').
//    * This logic is extracted from `generateApiJson` to ensure consistency.
//    */
//   const getSemanticIdMap = useCallback(() => {
//     const idMap = new Map();
//     const semanticIds = new Set();
//     const nodesInGraph = nodesRef.current; // Use the ref for the most current node list

//     const generateIdWithCollisionCheck = (baseId, existingIds) => {
//       let finalId = baseId;
//       let counter = 2;
//       while (existingIds.has(finalId)) {
//         finalId = `${baseId}_${counter}`;
//         counter++;
//       }
//       return finalId;
//     };

//     const guardrailFrontendTypes = ['promptGuardrailNode', 'generationGuardrailNode', 'inputGuardrailNode', 'retrievalGuardrailNode'];
//     const allToolNodeTypes = ['apiCallToolNode', 'wikipediaScraperToolNode', 'ocrToolNode', 'mcpToolNode', 'outlookToolNode'];

//     nodesInGraph.forEach(node => {
//       if (allToolNodeTypes.includes(node.type)) {
//         return; // Skip tool nodes as they don't produce direct draggable output
//       }

//       let baseId;
//       const isGuardrail = guardrailFrontendTypes.includes(node.type);

//       if (node.type === 'inputNode') {
//         baseId = 'input_node';
//       } else if (isGuardrail) {
//         baseId = "guardrail";
//       } else if (node.type === 'chunkingNode') {
//         baseId = "chunking";
//       } else if (node.type === 'fileIONode') {
//         baseId = "file_reader";
//       } else if (node.type === 'jupyterExecutorNode') {
//         baseId = "nb";
//       } else if (node.type === 'upload_node') {
//         baseId = 'upload_node';
//       } else if (node.type === 'aiAgentNode') {
//         baseId = "agent";
//       } else {
//         baseId = node.type.replace(/([A-Z])/g, "_$1").toLowerCase().replace(/_node$/, '');
//       }

//       const finalId = generateIdWithCollisionCheck(baseId, semanticIds);
//       semanticIds.add(finalId);
//       idMap.set(node.id, finalId);
//     });

//     return idMap;
//   }, [nodesRef]); // Dependency ensures it can be recalculated if needed

//   /**
//    * Intercepts the raw node output, processes it to use a semantic ID,
//    * simplifies the data structure, and then updates the state.
//    */
//   const handleSetNodeOutput = useCallback((output) => {
//     if (!output || !output.node_id) {
//       setLastNodeOutput(null);
//       return;
//     }

//     const semanticIdMap = getSemanticIdMap();
//     const semanticId = semanticIdMap.get(output.node_id) || output.node_id;

//     let processedOutputData = output.node_output;

//     if (processedOutputData && typeof processedOutputData === 'object' && processedOutputData.hasOwnProperty('data')) {
//       processedOutputData = processedOutputData.data;
//     }

//     if (semanticId.startsWith('upload_node') && processedOutputData && processedOutputData.files && processedOutputData.files.length > 0) {
//       const firstSuccess = processedOutputData.files.find(f => f.db_saved && f.file_url);


//       if (firstSuccess) {
//         processedOutputData = {
//           url: firstSuccess.file_url,
//           content_id: firstSuccess.content_id,
//           file_name: firstSuccess.file_name,
//         };
//       } else {
//         processedOutputData = { error: "No files were uploaded successfully." };
//       }
//     }

//     const newOutput = {
//       ...output,
//       node_id: semanticId, // Use the new semantic ID
//       node_output: processedOutputData, // Use the simplified data
//     };

//     setLastNodeOutput(newOutput);
//   }, [getSemanticIdMap]);

//   const nodesWithDebugState = useMemo(() => {
//     return nodes.map(node => {
//         const newNode = {
//             ...node,
//             data: {
//                 ...node.data,
//                 isDebugMode: isDebugMode,
//             }
//         };


//         if (node.type === 'switchNode') {
//             newNode.caseCount = node.data.config?.cases?.length || 0;
//         }

//         return newNode;
//     });
//   }, [nodes, isDebugMode]);

//   const { workflowId: workflowIdFromUrl } = useParams();
//   const loadedWorkflowIdRef = useRef(null);

//   const onDeleteEdge = useCallback((edgeIdToDelete) => {
//     const edgeToRemove = edges.find(e => e.id === edgeIdToDelete);
//     if (edgeToRemove) {
//       const sourceNode = nodes.find(n => n.id === edgeToRemove.source);
//       const targetNode = nodes.find(n => n.id === edgeToRemove.target);
//       if (sourceNode && targetNode) addLog(`Removed connection: ${sourceNode.data.title} → ${targetNode.data.title}`);
//     }
//     setFlowState(state => ({
//       ...state,
//       edges: state.edges.filter((edge) => edge.id !== edgeIdToDelete)
//     }));
//   }, [edges, nodes, setFlowState, addLog]);

//   const deleteNode = useCallback((nodeIdToDelete) => {
//     const nodeToRemove = nodes.find((n) => n.id === nodeIdToDelete);
//     if (nodeToRemove) addLog(`Removed ${nodeToRemove.data.title} node`);
//     setFlowState(state => ({
//       ...state,
//       nodes: state.nodes.filter((node) => node.id !== nodeIdToDelete),
//       edges: state.edges.filter((edge) => edge.source !== nodeIdToDelete && edge.target !== nodeIdToDelete),
//     }));
//   }, [nodes, setFlowState, addLog]);

//   // This is the function that resolves references like {{node_id.key}}

//   const resolveParameterReferences = (params, outputs) => {
//     const resolvedParams = JSON.parse(JSON.stringify(params));

//     const getNestedValue = (obj, path) => {
//       // CRITICAL FIX: If the path is empty, it means we want the entire object.
//       if (!path) return obj;
//       if (!obj) return undefined;
//       return path.split('.').reduce((acc, part) => acc && acc[part], obj);
//     };

//     const traverseAndResolve = (currentObject) => {
//       for (const key in currentObject) {
//         if (!currentObject.hasOwnProperty(key)) continue;

//         const value = currentObject[key];

//         if (typeof value === 'string') {
//           const references = value.match(/{{(.*?)}}/g);
//           if (!references) continue;

//           if (references.length === 1 && references[0] === value) {
//             const path = value.substring(2, value.length - 2).trim();
//             const [nodeSemanticId, ...keyParts] = path.split('.');
//             const keyPath = keyParts.join('.');
//             const outputData = outputs[nodeSemanticId];

//             if (outputData !== undefined) {
//               currentObject[key] = getNestedValue(outputData, keyPath);
//             }
//           } else {
//             let finalString = value;
//             references.forEach(ref => {
//               const path = ref.substring(2, ref.length - 2).trim();
//               const [nodeSemanticId, ...keyParts] = path.split('.');
//               const keyPath = keyParts.join('.');
//               const outputData = outputs[nodeSemanticId];

//               if (outputData !== undefined) {
//                 const actualValue = getNestedValue(outputData, keyPath);
//                 if (actualValue !== undefined && actualValue !== null) {
//                   // If the actual value is an object, stringify it for injection
//                   const replacement = typeof actualValue === 'object' ? JSON.stringify(actualValue) : String(actualValue);
//                   finalString = finalString.replace(ref, replacement);
//                 }
//               }
//             });
//             currentObject[key] = finalString;
//           }
//         } else if (typeof value === 'object' && value !== null) {
//           traverseAndResolve(value);
//         }
//       }
//     };

//     traverseAndResolve(resolvedParams);
//     return resolvedParams;
//   };

//   // const handleRunSingleNode = useCallback(async (nodeId) => {
//   //     addLog(`API test run started for node: ${nodeId}`, 'info');
//   //     setLastNodeOutput(null);
//   //     const node = nodesRef.current.find(n => n.id === nodeId);
//   //     if (!node) { addLog(`Error: Could not find node with ID ${nodeId} to run.`, 'error'); return; }
//   //     setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'running' } } : n) }), true);
//   //     try {
//   //         const nodeTypePascal = toPascalCase(node.type);
//   //         const semanticNodeId = node.type.replace(/([A-Z])/g, '_$1').toLowerCase().replace(/^_/, '');
//   //         const nodeParameters = { ...(node.data.config || {}) };
//   //         if (node.type === 'textNode' && node.data.text) { nodeParameters.text = node.data.text; }
//   //         if (node.type === 'bytePlusNode') { delete nodeParameters.prompt; }
//   //         if (node.type === 'openAiGptNode' && nodeParameters.prompt) { nodeParameters.prompt = { final_prompt: nodeParameters.prompt };}
//   //         if (!user || !user.org_id) {
//   //           throw new Error("Cannot execute node: Organization ID is missing.");
//   //         }
//   //         const response = await apiService.executeNode(user.org_id, semanticNodeId, nodeTypePascal, nodeParameters);
//   //         addLog(`Node ${node.data.title} executed successfully. See result in 'Node Output' tab.`, 'success');

//   //         handleSetNodeOutput({
//   //           node_id: nodeId,
//   //           node_type: toPascalCase(node.type),
//   //           node_status: 'success',
//   //           node_output: response,
//   //         });

//   //         setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'success' } } : n) }), true);
//   //     } catch (error) {
//   //         const errorMessage = error.message || 'An unknown error occurred.';
//   //         addLog(`API Error for ${node.data.title}: ${errorMessage}`, 'error');

//   //         handleSetNodeOutput({ 
//   //           node_id: nodeId, 
//   //           node_type: toPascalCase(node.type), 
//   //           node_status: 'error', 
//   //           node_output: errorMessage 
//   //         });

//   //         setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'error' } } : n) }), true);
//   //     } finally {
//   //         setTimeout(() => {
//   //             setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: null } } : n) }), true);
//   //         }, 5000);
//   //     }
//   // }, [addLog, setFlowState, handleSetNodeOutput, toPascalCase]);
//   let actualValues = {}


//   //   const handleRunSingleNode = useCallback(async (nodeId) => {
//   //     addLog(`API test run started for node: ${nodeId}`, 'info');
//   //     setLastNodeOutput(null); // Clear previous output
//   //     const node = nodesRef.current.find(n => n.id === nodeId);

//   //     if (!node) {
//   //       addLog(`Error: Could not find node with ID ${nodeId} to run.`, 'error');
//   //       return;
//   //     }
//   //     // Set node status to 'running' on the canvas
//   //     setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'running' } } : n) }), true);

//   //     try {
//   //       if (!user || !user.org_id) {
//   //         throw new Error("Cannot execute node: Organization ID is missing.");
//   //       }

//   //       // Prepare data for the API call
//   //       const nodeTypePascal = toPascalCase(node.type);


//   //       const semanticIdMap = getSemanticIdMap();
//   //       const semanticNodeId = node.type.replace(/([A-Z])/g, '_$1').toLowerCase().replace(/^_/, '');

//   //       console.log(nodeTypePascal, semanticNodeId);
//   //       let nodeParameters = { ...(node.data.config || {}) };
//   //       // Special handling for nodes with a 'text' property not in 'config'
//   //       if ((node.type === 'textNode' || node.type === 'inputNode') && node.data.text) {
//   //         nodeParameters.text = node.data.text;
//   //       }

//   //       const resolvedParameters = resolveParameterReferences(nodeParameters, nodeTestOutputs);
//   //       addLog(`Executing with resolved parameters...`, 'info');

//   //       // Special handling for file nodes
//   //       if(nodeTypePascal === 'UploadNode' && resolvedParameters.file_paths) {
//   //         resolvedParameters.file_url = resolvedParameters.file_paths[0];
//   //         delete resolvedParameters.file_paths;
//   //       }
//   //       if(nodeTypePascal === "FileIONode" && resolvedParameters.file_paths) {
//   //         resolvedParameters.file_path = resolvedParameters.file_paths[0];
//   //         delete resolvedParameters.file_paths;
//   //       }




//   //       // console.log('Executing node with parameters:', nodeParameters)
//   //       // Call the new API service function

//   //       const response = await apiService.executeNode(user.org_id, semanticNodeId, nodeTypePascal, resolvedParameters);

//   //       if (response && response.status === 'success' && response.data) {
//   //         const { node_status, node_output } = response.data;
//   //         addLog(`Node ${node.data.title} executed with status: ${node_status}.`, 'success');

//   //         // If successful, store its output for future reference
//   //         if (node_status === 'success') {
//   //             setNodeTestOutputs(prevOutputs => ({
//   //                 ...prevOutputs,
//   //                 [semanticNodeId]: node_output
//   //             }));
//   //         }

//   //         // Update the "Node Output" panel with the structured response from the API
//   //         handleSetNodeOutput({
//   //           node_id: nodeId, // Pass the internal React Flow ID for mapping
//   //           node_type: nodeTypePascal,
//   //           node_status: node_status,  // Use status from API response
//   //           node_output: node_output, // Use output from API response
//   //         });

//   //         // Update the node's visual status on the canvas
//   //         setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: node_status } } : n) }), true);
//   //       } else {
//   //         // Handle cases where the API call succeeds but the workflow logic fails
//   //         throw new Error(response.message || `API returned status '${response.status}'`);
//   //       }
//   //     } catch (error) {
//   //       const errorMessage = error.message || 'An unknown error occurred during node execution.';
//   //       addLog(`API Error for ${node.data.title}: ${errorMessage}`, 'error');

//   //       // Show the error in the Node Output panel
//   //       handleSetNodeOutput({ 
//   //         node_id: nodeId, 
//   //         node_type: toPascalCase(node.type), 
//   //         node_status: 'error', 
//   //         node_output: { error: errorMessage } // Wrap error in object for consistent display
//   //       });

//   //       // Update the node's visual status on the canvas to 'error'
//   //       setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'error' } } : n) }), true);
//   //     } finally {
//   //       // After 5 seconds, clear the status indicator on the node
//   //       setTimeout(() => {
//   //         setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: null } } : n) }), true);
//   //       }, 5000);
//   //     }
//   //  }, [addLog, setFlowState, handleSetNodeOutput, toPascalCase, user, getSemanticIdMap, nodeTestOutputs, setNodeTestOutputs]);

//   const handleRunSingleNode = useCallback(async (nodeId) => {
//     addLog(`API test run started for node: ${nodeId}`, 'info');
//     setLastNodeOutput(null);
//     const node = nodesRef.current.find(n => n.id === nodeId);
//     if (!node) {
//       addLog(`Error: Could not find node with ID ${nodeId} to run.`, 'error');
//       return;
//     }
//     setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'running' } } : n) }), true);

//     try {
//       if (!user || !user.org_id) {
//         throw new Error("Cannot execute node: Organization ID is missing.");
//       }

//       const nodeTypePascal = toPascalCase(node.type);
//       const semanticIdMap = getSemanticIdMap();
//       const semanticNodeId = semanticIdMap.get(node.id) || 'unknown_node';

//       let baseParameters = { ...(node.data.config || {}) };
//       if ((node.type === 'textNode' || node.type === 'inputNode') && node.data.text) {
//         baseParameters.text = node.data.text;
//       }

//       // 2. Transform the parameters if it's a complex node like aiAgentNode
//       // We need to pass all nodes and edges for context (e.g., to find connected tools)
//       let apiParameters = transformNodeParametersForApi(node, nodesRef.current, edges);
      
//       // 3. Resolve any {{...}} references in the now-correctly-structured parameters
//       const resolvedParameters = resolveParameterReferences(apiParameters, nodeTestOutputsRef.current);
//       addLog(`Executing with transformed & resolved parameters...`, 'info');
//       // --- END OF KEY CHANGE ---

//       // Special handling for file nodes should use the resolved values
//       if (nodeTypePascal === 'UploadNode' && resolvedParameters.file_paths) {
//         resolvedParameters.file_url = resolvedParameters.file_paths[0];
//         delete resolvedParameters.file_paths;
//       }
//       if (nodeTypePascal === "FileIONode" && resolvedParameters.file_paths) {
//         resolvedParameters.file_path = resolvedParameters.file_paths[0];
//         delete resolvedParameters.file_paths;
//       }

//       const response = await apiService.executeNode(user.org_id, semanticNodeId, nodeTypePascal, resolvedParameters);

//       if (response && response.status === 'success' && response.data) {
//         const { node_status, node_output } = response.data;
//         addLog(`Node ${node.data.title} executed with status: ${node_status}.`, 'success');

//         if (node_status === 'success') {
//           setNodeTestOutputs(prevOutputs => {
//             const updatedOutputs = { ...prevOutputs, [semanticNodeId]: node_output };
//             nodeTestOutputsRef.current = updatedOutputs;
//             return updatedOutputs;
//           });
//         }

//         handleSetNodeOutput({
//           node_id: nodeId,
//           node_type: nodeTypePascal,
//           node_status: node_status,
//           node_output: node_output,
//         });

//         setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: node_status } } : n) }), true);
//       } else {
//         throw new Error(response.message || `API returned status '${response.status}'`);
//       }
//     } catch (error) {
//       const errorMessage = error.message || 'An unknown error occurred during node execution.';
//       addLog(`API Error for ${node.data.title}: ${errorMessage}`, 'error');
//       handleSetNodeOutput({
//         node_id: nodeId,
//         node_type: toPascalCase(node.type),
//         node_status: 'error',
//         node_output: { error: errorMessage }
//       });
//       setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'error' } } : n) }), true);
//     } finally {
//       setTimeout(() => {
//         setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: null } } : n) }), true);
//       }, 5000);
//     }
// }, [addLog, setFlowState, handleSetNodeOutput, toPascalCase, user, getSemanticIdMap, edges, nodeTestOutputs, setNodeTestOutputs]);




//   const performLoadWorkflow = useCallback(async (idToLoad) => {
//     addLog(`Loading workflow ID: ${idToLoad}...`, 'info');
//     try {
//       const response = await apiService.getWorkflow(idToLoad);
//       const workflowData = response?.data;
//       const workflowJson = workflowData?.workflow_json;

//       if (!workflowData || !workflowJson || !workflowJson.nodes || !workflowJson.connections) {
//         throw new Error('Invalid workflow data received from the server.');
//       }

//       const backendNodes = workflowJson.nodes;
//       const backendConnections = workflowJson.connections;
//       const reconstructedNodes = [];
//       const idMap = new Map();

//       backendNodes.forEach((node, index) => {
//         let frontendNodeType;
//         let nodeParams = node.parameters || {};

//         if (node.type === 'GuardrailNode') {
//           switch (nodeParams.subtype) {
//             case 'prompt': frontendNodeType = 'promptGuardrailNode'; break;
//             case 'generation': frontendNodeType = 'generationGuardrailNode'; break;
//             case 'input': frontendNodeType = 'inputGuardrailNode'; break;
//             case 'retrieval': frontendNodeType = 'retrievalGuardrailNode'; break;
//             default: frontendNodeType = 'inputGuardrailNode';
//           }
//         } else {
//           const nodeInfo = nodeInfoMap.get(node.type);
//           if (!nodeInfo) {
//             console.warn(`Skipping unknown or unmapped node type: ${node.type}`);
//             return;
//           }
//           frontendNodeType = nodeInfo.id;
//         }

//         if (frontendNodeType === 'upload_node' && nodeParams.file_url) {
//           nodeParams.file_url = [nodeParams.file_url];
//           delete nodeParams.file_url;
//         }
//         if (frontendNodeType === 'fileIONode' && nodeParams.file_path) {
//           nodeParams.file_paths = Array.isArray(nodeParams.file_path) ? nodeParams.file_path : [nodeParams.file_path];
//           delete nodeParams.file_path;
//         }
//       // ... inside performLoadWorkflow -> backendNodes.forEach
// if (frontendNodeType === 'aiAgentNode' && nodeParams.llm_params) {
//     // First, handle the transformations from the saved format
//     if (nodeParams.llm_params.model_name) {
//       nodeParams.llm_params.model = nodeParams.llm_params.model_name;
//       delete nodeParams.llm_params.model_name;
//     }
//     if (nodeParams.semantiq_params) {
//       nodeParams.llm_params.params = { ...nodeParams.semantiq_params };
//       delete nodeParams.semantiq_params;
//     }

//     // NOW, safely check for and add default params if they are missing.
//     // This code is now correctly inside the agent node check.
//     if (!nodeParams.llm_params.params) {
//       const memoryType = nodeParams.llm_params.memory_type || 'semantiq';
//       if (memoryType === 'semantiq') {
//         nodeParams.llm_params.params = {
//           uri: "http://43.204.160.77:19530",
//           collection_name: "document_store",
//           mode: "query"
//         };
//       } else {
//         nodeParams.llm_params.params = {};
//       }
//     }
//   }


//         let fullNodeInfo = null;
//         let categoryName = '';
//         for (const category of nodeCategories) {
//           const foundItem = category.items.find((item) => item.id === frontendNodeType);
//           if (foundItem) {
//             fullNodeInfo = foundItem;
//             categoryName = category.category;
//             break;
//           }
//         }
//         if (!fullNodeInfo) {
//           console.warn(`Could not find frontend definition for type: ${frontendNodeType}`);
//           return;
//         }

//         const newId = getNewNodeId();
//         idMap.set(node.id, newId);
//         const iconData = iconMap[categoryName] || iconMap['Default'];
//         const position = node.position || { x: 250, y: index * 120 };
//         const newNodeData = {
//           title: fullNodeInfo.title,
//           subtitle: fullNodeInfo.subtitle,
//           icon: iconData.icon,
//           color: iconData.color,
//           onDelete: deleteNode,
//           onRunNode: handleRunSingleNode,
//           category: categoryName,
//           //config: nodeParams,
//         };
//         if ((frontendNodeType === 'textNode' || frontendNodeType === 'inputNode') && node.parameters.text) {
//           newNodeData.text = node.parameters.text;
//         }
//         reconstructedNodes.push({
//           id: newId, type: frontendNodeType, position, data: newNodeData,
//         });
//       });

//       const reconstructedEdges = [];
//       Object.entries(backendConnections).forEach(([sourceId, targets]) => {
//         const frontendSourceId = idMap.get(sourceId);
//         if (!frontendSourceId) return;

//         targets.forEach(target => { // target is now an object like { node: '...', handle: '...' }
//           const frontendTargetId = idMap.get(target.node);
//           if (!frontendTargetId) return;

//           // Create the base edge
//           const newEdge = {
//             id: `reactflow__edge-${frontendSourceId}-${frontendTargetId}-${target.handle || 'default'}`,
//             source: frontendSourceId,
//             target: frontendTargetId,
//             data: { onDeleteEdge },
//             markerEnd: { type: 'arrowclosed' },
//           };

//           // If a handle was saved, add it to the edge object
//           if (target.handle) {
//             newEdge.sourceHandle = target.handle;
//           }

//           reconstructedEdges.push(newEdge);
//         });
//       });

//       resetFlowState({ nodes: reconstructedNodes, edges: reconstructedEdges });
//       setCurrentWorkflowId(idToLoad);
//       const wfFromList = savedWorkflows.find(w => w.workflow_id === idToLoad);
//       const workflowName = workflowData?.workflow_name || wfFromList?.workflow_name || 'Loaded Workflow';
//       setCurrentWorkflowName(workflowName);
//       setIsModalOpen(false);
//       setLastExecutionInfo({ workflowId: null, executionId: null });
//       addLog('Workflow loaded successfully.', 'success');

//       if (reactFlowInstance && reconstructedNodes.length > 0) {
//         setTimeout(() => {
//           const nodesBounds = getRectOfNodes(reconstructedNodes);
//           const centerX = nodesBounds.x + nodesBounds.width / 2;
//           const centerY = nodesBounds.y + nodesBounds.height / 2;
//           reactFlowInstance.setCenter(centerX, centerY, { zoom: 1, duration: 400 });
//         }, 100);
//       }

//     } catch (error) {
//       addLog(`Error loading workflow: ${error.message}`, 'error');
//       console.error(error);
//     }
//   }, [addLog, nodeInfoMap, savedWorkflows, reactFlowInstance, resetFlowState, deleteNode, handleRunSingleNode, onDeleteEdge]);

//   useEffect(() => {
//     const loadWf = performLoadWorkflow;
//     if (workflowIdFromUrl && workflowIdFromUrl !== 'new' && loadedWorkflowIdRef.current !== workflowIdFromUrl) {
//       loadedWorkflowIdRef.current = workflowIdFromUrl;
//       loadWf(workflowIdFromUrl);
//     }
//   }, [workflowIdFromUrl, performLoadWorkflow]);


//   useEffect(() => {
//     if (reactFlowInstance) {
//       reactFlowInstance.setViewport({ x: 200, y: 50, zoom: 1 });
//     }
//   }, [reactFlowInstance]);

//   const defaultConfig = useMemo(() => ({
//     aiAgentToolNode: {
//       config: {
//         agent_name: "ai_wrapper",
//         description: "A sub-agent that performs a specialized task.",
//         llm_params: {
//           llm_provider: "byteplus",
//           model: "skylark-pro",
//           api_key: "",
//           max_tokens: 1024,
//           temperature: 0.7,
//           memory_type: "working",
//           memory_category: "simple",
//           params: {}
//         }
//       }
//     },
//     textNode: { text: '' },
//     inputNode: { text: '' },
//     outputNode: {},
//     openAiGptNode: { config: { apiKey: '', model: 'gpt-3.5-turbo', systemPrompt: 'You are a helpful assistant.', temperature: 0.7, maxTokens: 150, prompt: "What is the capital of France?" } },
//     bytePlusNode: { config: { api_key: '', model: 'skylark-pro' } },
//     groqNode: { config: { api_key: '', model: 'llama-3.1-70b-versatile', input_text: '<stored_text>', max_tokens: 256, temperature: 0.5 } },
//     apiNode: { config: { url: 'https://jsonplaceholder.typicode.com/posts/1', method: 'GET', headers: { 'Content-Type': 'application/json' }, params: { 'userId': 1 }, payload: {} } },
//     fileIONode: { config: { file_paths: [] } },
//     upload_node: { config: { file_paths: [] } },
//     toxicityValidatorNode: { config: {} },
//     milvusNode: { config: { uri: 'http://http://43.204.160.77', collection_name: 'document_store', mode: 'store', source_name: 'file_input' } },
//     ifElseNode: { config: { combinator: 'AND', conditions: [{ input: '', operator: 'contains', value: '' }] } },
//     switchNode: { config: { cases: [{ value1: '', operator: 'equals', value2: '', type: 'string' }], default_case: 'default' } },    matchNode: { config: { match_fn: 'MatchNode.classify_text', default: 'Unknown', input_data: '<stored_text-milvus_node_output>' } },
//     matchNode: { config: { match_fn: 'MatchNode.classify_text', default: 'Unknown', input_data: '<stored_text-milvus_node_output>' } },
//     policyEnforcementNode: { config: { input_data: '<stored_text>', required_policies: ['KYC', 'Data Protection', 'Audit'] } },
//     filterNode: { config: { input_data: '<stored_text>', mask_patterns: ['\\d{10}'], whitelist_keywords: ['KYC', 'Data Protection'] } },
//     webhookTriggerNode: { config: { method: 'POST', content_type: 'application/json', endpoint_url: '/my-webhook' } },
//     scheduleTriggerNode: { config: { schedule_type: 'daily', trigger_times: [{ hour: 9, minute: 0, second: 0 }], timezone: 'Asia/Kolkata', max_runs: 1, weekday: null, month_day: null } },
//     promptValidatorNode: { config: { user_prompt: 'what is the information is about?' } },
//     promptGuardrailNode: { config: { mode: 'prompt', subtype: 'prompt' } },
//     generationGuardrailNode: { config: { mode: 'prompt', subtype: 'generation' } },
//     inputGuardrailNode: { config: { mode: 'text', subtype: 'input', guardrail_id: '', guardrail_name: '' } },
//     retrievalGuardrailNode: { config: { mode: 'text', subtype: 'retrieval' } },
//     chunkingNode: { config: { chunk_size: 1000 } },
//     delayNode: { config: { delay_seconds: 2 } },
//     qdrantNode: { config: { host: 'localhost', port: 6333, collection_name: 'test_collection' } },
//     itiNode: { config: { api_key: '', model: 'seedream-4-0-250828', api_endpoint: 'https://ark.ap-southeast.bytepluses.com/api/v3/images/generations', prompt: "Add a futuristic element to the image.", file_url: "" } },
//     vlmNode: { config: { api_key: '', model: 'skylark-vision-250515', api_endpoint: 'https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions', prompt: 'Describe the image.', file_url: '' } },
//     ocrNode: { config: { api_key: '', model: 'meta-llama/llama-4-scout-17b-16e-instruct', image_input: '' } },
//     textToSpeechNode: { config: {} },
//     speechToTextNode: { config: { api_key: '', model: 'whisper-large-v3', file_url: '' } },
//     pineconeNode: { config: { api_key: '', environment: 'us-west1-gcp', index_name: 'test_index', mode: 'upsert', vectors: [{ id: 'vec1', values: [0.1, 0.2, 0.3], metadata: { source: 'doc1' } }], top_k: 10, query_vector: [0.1, 0.2, 0.3], filter: { category: 'finance' } } },
//     weaviateNode: { config: { host: 'http://localhost:8080', index_name: 'test_index', mode: 'store', file_content: '<file_result>', chunk_size: 5000, embedding_vector: [0.1, 0.2, 0.3], top_k: 10, filters: { path: ['category'], operator: 'Equal', valueString: 'finance' } } },
//     openAiEmbeddingNode: { config: { api_key: '', model: 'text-embedding-ada-002' } },
//     bytePlusEmbeddingNode: { config: { api_key: '', model: 'some-byteplus-model' } },
//     embeddingNode: { config: { model_name: 'all-MiniLM-L6-v2' } },
//     MySQLNode: { config: { operation: 'fetch', host: '43.204.160.77', port: '3306', user: 'root', password: '', database: 'test_db', table_name: 'financial_diagnostic_submissions', columns: ['*'], where_clause: '', order_by: 'id', limit: 10 } },
//     pgSqlNode: { config: { host: 'localhost', user: 'postgres', password: '', database: 'test_db', operation: 'insert', query: 'INSERT INTO users (name, age) VALUES (%s, %s)', values: ['Alice', 30], commit: true } },
//     mongoDbNode: { config: { host: 'localhost', port: 27017, database: 'test_db', collection: 'users', operation: 'insert', document: { name: 'Bob', age: 25, department: 'Marketing' }, query: { age: { $gt: 20 } }, update: { $set: { department: 'Sales' } }, limit: 10 } },
//     supabaseNode: { config: { url: "https://czhcucyvicrnqsdhrdcu.supabase.co", anon_key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN6aGN1Y3l2aWNybnFzZGhyZGN1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgyNzg3MTEsImV4cCI6MjA3Mzg1NDcxMX0.lHexF-fqfdfjm9e2oF0ranilhnyjHzXc-2jIWXA_PxE", table_name: "financial_diagnostic_submissions", order_by: "created_at", columns: ['*'] } },
//     FinancialReportNode: { config: { title: "Reliance Q2 Financial Risk Report", metadata: { "Prepared For": "Estrel ai", "Report Date": "September 18, 2025", "Generated By": "LLM Output" } } },
//     aiAgentNode: {
//       config: {
//         agent_name: "",
//         description: "An agent that can perform tasks using tools and memory.",
//         source_type: "manual",
//         prompt_message: "You are a helpful assistant. Use your tools to answer the user's request.",
//         chatInput: "",
//         input_data: "",
//         session_id: "<input_node.sessionId>",
//         llm_params: {
//           llm_provider: "groq",
//           model: "skylark-pro",
//           api_key: "",
//           max_tokens: 1024,
//           temperature: 0.7,
//           memory_type: "working",
//           memory_category: "simple",
//           params: {                           
//           uri: "http://43.204.160.77:19530",
//           collection_name: "document_store",
//           mode: "query"
//         }

//         }
//       }
//     },
//     apiCallToolNode: {
//       config: {
//         url: "https://api.example.com/posts",
//         method: "POST",
//         headers: { "Content-Type": "application/json", "Authorization": "Bearer YOUR_TOKEN" },
//         body: { "title": "New Post", "content": "Post content here", "userId": 1 }
//       }
//     },
//     wikipediaScraperToolNode: {
//       config: {
//         url: "https://en.wikipedia.org/wiki/Python_(programming_language)",
//         num_words: 200
//       }
//     },
//     ocrToolNode: {
//       config: {
//         image_input: "https://example.com/document.jpg",
//         api_key: "gsk_your_groq_api_key",
//         model: "meta-llama/llama-4-scout-17b-16e-instruct"
//       }
//     },
//     mcpToolNode: {
//       config: {
//         mcp_name: "database_mcp",
//         connection: {
//           transport: "http",
//           url: "https://db-mcp.example.com",
//           tool_name: "query_database",
//           tool_input: { "query": "SELECT * FROM users WHERE active = true", "limit": 10 },
//           timeout: 60,
//           tls: { "verify": true }
//         },
//         auth: { "auth_type": "basic", "username": "admin", "reference": "password123" }
//       }
//     },
//     outlookToolNode: {
//       config: {
//         integration_id: "",
//         operation: "fetch_emails",
//         // Fields for fetch_emails
//         folder: "inbox",
//         filters: { unread: true },
//         limit: 10,
//         // Fields for send_email
//         to: [],
//         cc: [],
//         bcc: [],
//         subject: "",
//         body: "",
//         attachments: [],
//       }
//     },
//     outlookNode: {
//       config: {
//         integration_id: "",
//         operation: "fetch_emails",
//         // Fields for fetch_emails
//         folder: "inbox",
//         filters: { unread: true },
//         limit: 10,
//         // Fields for send_email
//         to: [],
//         cc: [],
//         bcc: [],
//         subject: "",
//         body: "",
//         attachments: [],
//         variables: {},
//       }
//     },
//     jupyterExecutorNode: {
//       config: {
//         notebook_url: "",
//         kernel_name: "python3",
//         timeout: 600,
//         jupyter_token: ""
//       }
//     },
//     gmailNode: { // ADD THIS ENTIRE BLOCK
//     config: {
//       integration_id: "",
//       operation: "fetch_emails",
//       filters: { unread: true, label: "INBOX" },
//       limit: 10,
//     }
//    },
//     universalMcpAdapterNode: {
//       config: {
//         mcp_name: "Korea Weather MCP",
//         tool_name: "tool_get_nearest_station_post",
//         description: "",
//         parameters: {
//           latitude: 37.5665,
//           longitude: 126.9783
//         }
//       }
//     },
//   }), []);

//   const resetAllNodeStatuses = useCallback(() => {
//     setFlowState(s => ({
//       ...s,
//       nodes: s.nodes.map(n => ({
//         ...n,
//         data: { ...n.data, status: null }
//       }))
//     }), true);
//   }, [setFlowState]);


//   const onNodesChange = useCallback((changes) => {
//     setFlowState(state => ({ ...state, nodes: applyNodeChanges(changes, state.nodes) }));
//   }, [setFlowState]);

//   const onEdgesChange = useCallback((changes) => {
//     setFlowState(state => ({ ...state, edges: applyEdgeChanges(changes, state.edges) }));
//   }, [setFlowState]);

//   const updateNodeData = (nodeId, newData) => {
//     setFlowState(state => {
//         const newNodes = state.nodes.map((node) => {
//             if (node.id === nodeId) {
//                 // Create a completely new node object to ensure re-render
//                 const updatedNode = { 
//                     ...node, 
//                     data: { ...node.data, ...newData } 
//                 };

//                 // If it's a switch node, we also update the caseCount property
//                 // This is the key to forcing the canvas node to update its handles
//                 if (updatedNode.type === 'switchNode' && newData.config?.cases) {
//                     updatedNode.caseCount = newData.config.cases.length;
//                 }
                
//                 return updatedNode;
//             }
//             return node;
//         });

//         return {
//             ...state,
//             nodes: newNodes,
//         };
//     }, true);
//   };

//   const onConnect = useCallback((params) => {
//     const newEdge = { ...params, data: { onDeleteEdge }, markerEnd: { type: 'arrowclosed' } };
//     setFlowState(state => ({ ...state, edges: addEdge(newEdge, state.edges) }));
//     const sourceNode = nodes.find((n) => n.id === params.source);
//     const targetNode = nodes.find((n) => n.id === params.target);
//     if (sourceNode && targetNode) addLog(`Connection added: ${sourceNode.data.title} → ${targetNode.data.title}`);
//   }, [nodes, setFlowState, addLog, onDeleteEdge]);


//   const handleAddCase = useCallback((nodeId) => {
//     setFlowState(state => {
//         const newNodes = state.nodes.map(node => {
//             if (node.id === nodeId && node.type === 'switchNode') {
//                 const currentCases = node.data.config?.cases || [];
//                 const newCase = { value1: '', operator: 'equals', value2: '', type: 'string' };
//                 const newConfig = { ...node.data.config, cases: [...currentCases, newCase] };

//                 // Return a completely new node object to trigger re-render
//                 return {
//                     ...node,
//                     data: {
//                         ...node.data,
//                         config: newConfig
//                     }
//                 };
//             }
//             return node;
//         });
//         return { ...state, nodes: newNodes };
//     });
//   }, [setFlowState]);

//    const onDrop = useCallback((event) => {
//     event.preventDefault();
//     if (!reactFlowInstance) return;

//     // Get the type of node being dropped from the data transfer object
//     const type = event.dataTransfer.getData('application/reactflow-type');

//     // If the type is invalid or missing, do nothing
//     if (typeof type === 'undefined' || !type) {
//       return;
//     }

//     // --- Find default information for the new node ---
//     let nodeInfo = null;
//     let categoryName = '';
//     // Loop through all categories to find the matching node item
//     for (const category of nodeCategories) {
//       const foundItem = category.items.find((item) => item.id === type);
//       if (foundItem) {
//         nodeInfo = foundItem; // Store the found item's details (id, title, subtitle)
//         categoryName = category.category; // Store the category name for icon/color lookup
//         break; // Stop searching once found
//       }
//     }

//     // If no matching node information was found in our configuration, do nothing
//     if (!nodeInfo) {
//       return;
//     }

//     // --- Calculate the position of the new node on the canvas ---
//     const position = reactFlowInstance.screenToFlowPosition({
//       x: event.clientX,
//       y: event.clientY,
//     });
    
//     // --- THIS IS THE CORRECTED LOGIC ---
//     const newNodeId = getNewNodeId(); // Generate ID once and store it

//     // --- Prepare the 'data' object for the new node ---
//     const newNodeData = {
//       title: nodeInfo.title,
//       subtitle: nodeInfo.subtitle,
//       icon: iconMap[categoryName]?.icon || iconMap['Default'].icon,
//       color: iconMap[categoryName]?.color || iconMap['Default'].color,
//       onDelete: deleteNode,
//       onRunNode: handleRunSingleNode,
//       category: categoryName,
//     };
    
//     // If it's a switch node, add the specific handler for the '+' button
//     if (type === 'switchNode') {
//         newNodeData.onAddCase = () => handleAddCase(newNodeId);
//     }
    
//     Object.assign(newNodeData, defaultConfig[type] || {});

//     // --- Create the final new node object ---
//     const newNode = {
//       id: (() => {
//         if (type === 'ReportNode') {
//           return 'report_generator';
//         }
//         return getNewNodeId(); // Default case for all other nodes
//       })(),

//       type,
//       position,
//       data: newNodeData,
//     };

//     // --- Update the application's state with the new node ---
//     setFlowState(currentState => {
//       if (newNode.type === 'ReportNode') {
//         const idExists = currentState.nodes.some(node => node.id === 'report_generator');
//         if (idExists) {
//           alert("Error: A 'File Creation Node 2' already exists. Only one is allowed per workflow due to backend requirements.");
//           return currentState;
//         }
//       }

//       // If there is no ID conflict, proceed with adding the new node.
//       // Return a new state object with the new node concatenated to the existing nodes array.
//       return {
//         ...currentState,
//         nodes: currentState.nodes.concat(newNode)
//       };
//     });

//     // Log the action for debugging or user feedback
//     addLog(`Added ${nodeInfo.title} node`);

//   }, [reactFlowInstance, setFlowState, deleteNode, addLog, defaultConfig, handleRunSingleNode]);


//   const onNodeClick = useCallback((event, node) => {
//     setSelectedNode(node);
//     setFlowState(state => ({ ...state, edges: state.edges.map(e => ({ ...e, selected: false })) }), true);
//   }, [setFlowState]);

//   const onEdgeClick = useCallback((event, edge) => {
//     setSelectedNode(null);
//     setFlowState(state => ({ ...state, edges: state.edges.map(e => ({ ...e, selected: e.id === edge.id })) }), true);
//   }, [setFlowState]);

//   const onPaneClick = useCallback(() => {
//     setSelectedNode(null);
//     setFlowState(state => ({ ...state, edges: state.edges.map(e => ({ ...e, selected: false })) }), true);
//   }, [setFlowState]);









//   const handleNodePreview = useCallback((nodeType) => {
//     let nodeInfo = null;
//     let categoryName = '';
//     for (const category of nodeCategories) {
//       const foundItem = category.items.find((item) => item.id === nodeType);
//       if (foundItem) {
//         nodeInfo = foundItem;
//         categoryName = category.category;
//         break;
//       }
//     }
//     if (!nodeInfo) return;

//     const tempNodeData = {
//       title: nodeInfo.title,
//       subtitle: nodeInfo.subtitle,
//       icon: iconMap[categoryName]?.icon || iconMap['Default'].icon,
//       color: iconMap[categoryName]?.color || iconMap['Default'].color,
//       category: categoryName,
//     };

//     Object.assign(tempNodeData, defaultConfig[nodeType] || {});

//     const tempNode = { id: `preview_${nodeType}`, type: nodeType, data: tempNodeData, };
//     setSelectedNode(tempNode);
//   }, [defaultConfig]);

//   const handleRenameWorkflow = (newName) => {
//     setCurrentWorkflowName(newName);
//     addLog(`Workflow renamed locally to "${newName}". Don't forget to save.`, 'info');
//   };

//   const handleCloseToast = () => {
//     setToastInfo(prev => ({ ...prev, isOpen: false }));
//   };

//   const handleLoadWorkflow = useCallback(async (workflowId) => {
//     if (nodes.length > 0 && !window.confirm('Loading a new workflow will replace your current canvas. Are you sure?')) {
//       return;
//     }
//     await performLoadWorkflow(workflowId);
//     setIsModalOpen(false);
//     setIsNewWorkflowModalOpen(false);
//   }, [nodes.length, performLoadWorkflow]);




//   const validateWorkflow = useCallback(() => {
//     if (nodes.length === 0) {
//       addLog('Cannot process an empty workflow.', 'warning');
//       return false;
//     }

//     const allToolNodeTypes = [
//       'apiCallToolNode',
//       'wikipediaScraperToolNode',
//       'ocrToolNode',
//       'mcpToolNode',
//       'universalMcpAdapterNode',
//       'outlookToolNode',
//       'aiAgentToolNode'
//     ];

//     const potentialStartNodes = nodes.filter(n => !edges.some(e => e.target === n.id));

//     if (potentialStartNodes.length === 0 && nodes.length > 0) {
//       addLog('Validation Error: Your workflow has a circular connection and no starting point.', 'error');
//       setIsValidationWarningOpen(true);
//       return false;
//     }

//     const mainStartNodes = potentialStartNodes.filter(n => !allToolNodeTypes.includes(n.type));

//     if (mainStartNodes.length > 1) {
//       addLog(`Validation Error: Multiple starting points found (${mainStartNodes.map(n => `"${n.data.title}"`).join(', ')}). Please connect all nodes into a single flow.`, 'error');
//       setIsValidationWarningOpen(true);
//       return false;
//     }

//     if (mainStartNodes.length === 0 && nodes.length > 0) {
//       addLog('Validation Error: Could not determine the main workflow starting point. Please add a trigger or input node.', 'error');
//       setIsValidationWarningOpen(true);
//       return false;
//     }

//     const mainStartNode = mainStartNodes[0];
//     const visited = new Set();
//     const queue = [mainStartNode.id];
//     visited.add(mainStartNode.id);

//     // --- START: NEW RECURSIVE LOGIC ---
//     // Helper function to find all connected tools, including nested ones.
//     const visitToolsRecursive = (agentNodeId) => {
//       // Find all tools connected TO this agent/sub-agent
//       edges
//         .filter(edge => edge.target === agentNodeId)
//         .forEach(edge => {
//           const toolNode = nodes.find(n => n.id === edge.source);

//           // If the connected node is a tool and we haven't seen it yet...
//           if (toolNode && allToolNodeTypes.includes(toolNode.type) && !visited.has(toolNode.id)) {
//             // ...mark it as visited.
//             visited.add(toolNode.id);

//             // If this tool is ALSO a sub-agent, recurse to find its tools.
//             if (toolNode.type === 'aiAgentToolNode') {
//               visitToolsRecursive(toolNode.id);
//             }
//           }
//         });
//     };
//     // --- END: NEW RECURSIVE LOGIC ---

//     while (queue.length > 0) {
//       const nodeId = queue.shift();
//       const currentNode = nodes.find(n => n.id === nodeId);

//       // Main forward traversal (following the flow of execution)
//       edges.filter(e => e.source === nodeId).forEach(edge => {
//         if (!visited.has(edge.target)) {
//           visited.add(edge.target);
//           queue.push(edge.target);
//         }
//       });

//       // If the current node is any kind of agent...
//       if (currentNode && (currentNode.type === 'aiAgentNode' || currentNode.type === 'aiAgentToolNode')) {
//         // ...find all of its tools recursively.
//         visitToolsRecursive(currentNode.id);
//       }
//     }

//     if (visited.size < nodes.length) {
//       const unvisitedNodes = nodes.filter(n => !visited.has(n.id));
//       const unvisitedTitles = unvisitedNodes.map(n => `"${n.data.title}"`).join(', ');
//       addLog(`Validation Error: The following nodes are not connected to the main workflow: ${unvisitedTitles}.`, 'error');
//       setIsValidationWarningOpen(true);
//       return false;
//     }

//     return true;
//   }, [nodes, edges, addLog]);







//   const generateSemanticId = (node, existingIds) => { const baseId = node.type.replace(/([A-Z])/g, "_$1").toLowerCase(); let finalId = baseId; let counter = 2; while (existingIds.has(finalId)) { finalId = `${baseId}_${counter}`; counter++; } return finalId; };
//   // const generateApiJson = () => {
//     const idMap = new Map();
//     const semanticIds = new Set();
//     const nonConfigurableNodeTypes = ['toxicityValidatorNode', 'policyEnforcementNode', 'outputNode'];
//     const guardrailFrontendTypes = ['promptGuardrailNode', 'generationGuardrailNode', 'inputGuardrailNode', 'retrievalGuardrailNode'];

// const toolNodeMapping = {
//   apiCallToolNode: 'api_call',
//   wikipediaScraperToolNode: 'wikipedia_scraper',
//   ocrToolNode: 'ocr_tool',
//   mcpToolNode: 'mcp_tool',
//   universalMcpAdapterNode: 'mcp_tool',
//   outlookToolNode: 'outlook_email_tool',
//   vlmNode: 'vlm_tool',
// };
// const allToolNodeTypes = Object.keys(toolNodeMapping);
// allToolNodeTypes.push('aiAgentToolNode');
//   const buildToolObject = (toolNode, allNodes, allEdges) => {
//       const config = toolNode.data.config || {};

//       if (toolNode.type === 'aiAgentToolNode') {
//         // Use a deep copy to avoid modifying the original node config
//         const subAgentLLMParams = JSON.parse(JSON.stringify(config.llm_params || {}));

//         // Find tools connected to THIS sub-agent (recursive call)
//         const subAgentTools = allEdges
//           .filter(edge => edge.target === toolNode.id)
//           .flatMap(edge => { // <-- CHANGED .map to .flatMap
//             const subToolNode = allNodes.find(n => n.id === edge.source);
//             if (subToolNode && allToolNodeTypes.includes(subToolNode.type)) {
//               // buildToolObject can return a single object or an array of objects.
//               // flatMap will handle both cases correctly.
//               return buildToolObject(subToolNode, allNodes, allEdges);
//             }
//             return []; // Return an empty array to be flattened away
//           });

//         subAgentLLMParams.model_name = subAgentLLMParams.model;
//         delete subAgentLLMParams.model;

//         // 2. Handle memory parameters, converting 'params' to 'semantiq_params'
//         const memoryType = subAgentLLMParams.memory_type;
//         const memoryParams = subAgentLLMParams.params || {};

//         if (memoryType === 'semantiq') {
//           subAgentLLMParams.semantiq_params = { ...memoryParams };
//         } else if (memoryType === 'episodic_memory') {
//           subAgentLLMParams.semantiq_params = {
//             "uri": "http://43.204.160.77:19530",
//             "collection_name": "document_store",
//             "mode": "query"
//           };
//         }
//         delete subAgentLLMParams.params;

//         // 3. Add the recursively found tools
//         subAgentLLMParams.available_tools = subAgentTools;
//         // --- END: APPLY MISSING TRANSFORMATIONS ---

//         return {
//           tool_name: 'ai_wrapper',
//           description: config.description || 'A sub-agent that can perform a task.',
//           parameters: {
//             agent_name: config.agent_name || 'sub_agent',
//             // Use the fully transformed llm_params object
//             llm_params: subAgentLLMParams,
//           },
//         };
//       } else if (toolNode.type === 'universalMcpAdapterNode') {
//         // Special handling for MCP Adapter which can represent multiple tools
//         const mcpGroups = {
//           [config.mcp_id || config.mcp_name]: {
//             mcp_id: config.mcp_id || "",
//             mcp_name: config.mcp_name || "",
//             tool_name: config.tool_name || [],
//             description: config.description || toolNode.data.subtitle,
//             parameters: config.parameters || {},
//           }
//         };
//         return Object.values(mcpGroups);
//       } else {
//         // Handle all other simple tools
//         let toolObject;
//         if (toolNode.type === 'mcpToolNode') {
//           toolObject = { /* existing mcpToolNode logic */ };
//         } else {
//           toolObject = {
//             tool_name: toolNodeMapping[toolNode.type],
//             tool_params: config,
//           };
//         }
//         return toolObject;
//       }
//     };

// const transformNodeParametersForApi = (node, allNodes, allEdges) => {
//   // Start with a deep copy to avoid modifying the original node data
//   let parameters = JSON.parse(JSON.stringify(node.data.config || {}));

//   if (node.type === 'aiAgentNode') {
//     delete parameters.tools;

//     // This block is almost identical to the one in generateApiJson
//     if (parameters.llm_params) {
//       if (parameters.session_id) {
//         parameters.llm_params.session_id = parameters.session_id;
//       }
      
//       // Rebuild the tools specifically for this node
//       const agentTools = allEdges
//         .filter(edge => edge.target === node.id)
//         .flatMap(edge => {
//           const sourceNode = allNodes.find(n => n.id === edge.source);
//           if (sourceNode && (Object.keys(toolNodeMapping).includes(sourceNode.type) || sourceNode.type === 'aiAgentToolNode')) {
//              return buildToolObject(sourceNode, allNodes, allEdges);
//           }
//           return [];
//         });

//       parameters.llm_params.available_tools = agentTools;
//       parameters.llm_params.model_name = parameters.llm_params.model;
//       delete parameters.llm_params.model;

//       const memoryType = parameters.llm_params.memory_type || 'semantiq';
//       const memoryParams = parameters.llm_params.params || {};

//       if (memoryType === 'semantiq') {
//         parameters.llm_params.semantiq_params = {
//           uri: memoryParams.uri || "http://43.204.160.77:19530",
//           collection_name: memoryParams.collection_name || "document_store",
//           mode: memoryParams.mode || "query"
//         };
//       } else if (memoryType === 'episodic_memory') {
//         parameters.llm_params.semantiq_params = {
//           "uri": "http://43.204.160.77:19530",
//           "collection_name": "document_store",
//           "mode": "query"
//         };
//       }
//       delete parameters.llm_params.params;
//     }

//     // Handle source type logic
//     switch (parameters.source_type) {
//         case 'manual':
//             delete parameters.chatInput;
//             delete parameters.input_data;
//             break;
//         // ... other cases
//         default:
//             delete parameters.chatInput;
//             delete parameters.input_data;
//             break;
//     }

//     // *** THE CRUCIAL FLATTENING STEP ***
//     if (parameters.llm_params) {
//         const llmParamsContent = parameters.llm_params;
//         delete parameters.llm_params;
//         parameters = { ...parameters, ...llmParamsContent };
//     }
//   }
//   // Return the transformed parameters
//   return parameters;
// };

//   const generateApiJson = () => {
//     const idMap = new Map();
//     const semanticIds = new Set();
//     const nonConfigurableNodeTypes = ['toxicityValidatorNode', 'policyEnforcementNode', 'outputNode'];
//     const guardrailFrontendTypes = ['promptGuardrailNode', 'generationGuardrailNode', 'inputGuardrailNode', 'retrievalGuardrailNode'];

//     const toolNodeMapping = {
//       apiCallToolNode: 'api_call',
//       wikipediaScraperToolNode: 'wikipedia_scraper',
//       ocrToolNode: 'ocr_tool',
//       mcpToolNode: 'mcp_tool',
//       universalMcpAdapterNode: 'mcp_tool', // This now correctly maps to mcp_tool
//       outlookToolNode: 'outlook_email_tool',
//       vlmNode: 'vlm_tool', // ADD THIS LINE
//     };
//     const allToolNodeTypes = Object.keys(toolNodeMapping);
//     allToolNodeTypes.push('aiAgentToolNode'); // <-- ADD THIS LINE

//     // src/pages/Workflow_Page_Editor.js -> inside generateApiJson()

//     // DELETE the old `const agentToolsMap = new Map();` and the `edges.forEach(...)` loop that populates it.
//     // REPLACE it with this entire block of code:

//     // START: NEW LOGIC FOR HANDLING ALL TOOLS, INCLUDING NESTED SUB-AGENTS
  

//     const agentToolsMap = new Map();
//     edges.forEach(edge => {
//       const sourceNode = nodes.find(n => n.id === edge.source);
//       const targetNode = nodes.find(n => n.id === edge.target);

//       if (sourceNode && targetNode && allToolNodeTypes.includes(sourceNode.type) && targetNode.type === 'aiAgentNode') {
//         if (!agentToolsMap.has(targetNode.id)) {
//           agentToolsMap.set(targetNode.id, []);
//         }
//         const toolObjectOrArray = buildToolObject(sourceNode, nodes, edges);
//         if (Array.isArray(toolObjectOrArray)) {
//           agentToolsMap.get(targetNode.id).push(...toolObjectOrArray);
//         } else {
//           agentToolsMap.get(targetNode.id).push(toolObjectOrArray);
//         }
//       }
//     });

//     const finalApiNodes = [];
//     nodes.forEach(node => {
//       if (allToolNodeTypes.includes(node.type)) {
//         return; // Go to the next node in the loop
//       }

//       let newId;
//       const isGuardrail = guardrailFrontendTypes.includes(node.type);
//       const isChunking = node.type === 'chunkingNode';
//       const isFileReader = node.type === 'fileIONode';
//       const isJupyterExecutor = node.type === 'jupyterExecutorNode';
//       const isAgentNode = node.type === 'aiAgentNode';

//       if (isGuardrail) {
//         newId = "guardrail_node";
//       } else if (isChunking) {
//         newId = "chunking_node";
//       } else if (isFileReader) {
//         newId = "file_reader_node";
//         semanticIds.add(newId);
//       } else if (isJupyterExecutor) {
//         newId = "jupyter_executor";
//         semanticIds.add(newId);
//       } else if (isAgentNode) {
//         newId = "agent_node";
//         semanticIds.add(newId);
//       }
//        else if (node.type === 'inputNode') { // ADD THIS BLOCK
//     newId = "chat_input_node";
//     semanticIds.add(newId);
// }
//        else {
//         newId = generateSemanticId(node, semanticIds);
//         semanticIds.add(newId);
//       }

//       idMap.set(node.id, newId);

//       let apiType = toPascalCase(node.type);
//       let parameters = nonConfigurableNodeTypes.includes(node.type) ? {} : { ...(node.data.config || {}) };
// if (node.type === 'inputNode') {
//     apiType = 'ChatNode'; // Change the type from InputNode to ChatNode
//     parameters = {
//         // Use a dynamic session ID for robustness, or a default.
//         sessionId: node.data.config?.sessionId || `session_${Date.now()}`,
//         // Map the 'text' property from the UI to 'chatInput' for the API.
//         chatInput: node.data.text || ""
//     };
// }
//       if (node.type === 'IfNode') {
//         delete parameters.input_data;
//         const conditions = parameters.conditions || [];
//         if (conditions.length <= 1) {
//           // If there's 1 or 0 conditions, the combinator is irrelevant.
//           // Remove it from the payload sent to the backend.
//           delete parameters.combinator;
//         }
//       }



//       if (node.type === 'scheduleTriggerNode') {
//         apiType = 'ScheduleNode';
//         if (parameters.schedule_type !== 'weekly') {
//           parameters.weekday = null;
//         }
//         if (parameters.schedule_type !== 'monthly') {
//           parameters.month_day = null;
//         }
//       }

//       if (node.type === 'jupyterExecutorNode') {
//         parameters.file_url = parameters.notebook_url;
//         delete parameters.notebook_url;
//       }

//       let nodeParameters = { ...(node.data.config || {}) };
//       // Special handling for nodes with a 'text' property not in 'config'
//       if ((node.type === 'textNode' || node.type === 'inputNode') && node.data.text) {
//         nodeParameters.text = node.data.text;
//       }

//       if (node.type === 'fileIONode') {
//         parameters.file_path = parameters.file_paths || [];
//         delete parameters.file_paths;
//       }

//       if (node.type === 'upload_node') {
//             // The full workflow API expects a single 'file_url'.
//             // The frontend config uses 'file_paths' (an array).
//             // We take the first item from the array for the full run.
//             if (parameters.file_paths && parameters.file_paths.length > 0) {
//                 parameters.file_url = parameters.file_paths[0];
//             } else {
//                 parameters.file_url = null; // Ensure the key exists but is empty if no path is set
//             }
//             // Clean up the frontend-specific key before sending to the backend.
//             delete parameters.file_paths;
//         }

//       if (isGuardrail) {
//         apiType = 'GuardrailNode';
//         delete parameters.guardrail_name;
//       } else if (isChunking) {
//         apiType = 'ChunkingNode';
//       }

// if (isAgentNode) {
//     parameters = transformNodeParametersForApi(node, nodes, edges);
//   }
//       if ((node.type === 'textNode' || node.type === 'inputNode') && node.data.text) {
//         parameters.text = node.data.text;
//       }

//       if (node.type === 'outlookToolNode') {
//         const operation = parameters.operation || 'not_set';
//         const opDescriptions = {
//           'fetch_emails': 'Fetch emails from an Outlook folder',
//           'send_with_attachments': 'Send an email via Outlook',
//           'get_email_body': 'Get the body content of a specific email',
//           'list_attachments': 'List all attachments for a specific email',
//           'download_attachment': 'Download a specific email attachment',
//           'mark_as_read': 'Mark an email as read or unread',
//           'flag_email': 'Flag or unflag an email',
//           'delete_email': 'Delete a specific email',
//           'move_email': 'Move an email to a different folder',
//           'mark_multiple_as_read': 'Bulk mark multiple emails as read or unread',
//           'flag_multiple_emails': 'Bulk flag multiple emails',
//           'delete_multiple_emails': 'Bulk delete multiple emails'
//         };
//         const description = opDescriptions[operation] || 'Performs a custom Outlook email action.';

//         // Start building the final parameters object
//         const finalParameters = {
//           integration_id: parameters.integration_id || "",
//           action: operation,
//         };

//         // Conditionally add ALL possible parameters based on the operation
//         switch (operation) {
//           case 'fetch_emails':
//             finalParameters.folder = parameters.folder;
//             finalParameters.filters = parameters.filters;
//             finalParameters.limit = parameters.limit;
//             finalParameters.skip = parameters.skip;
//             break;
//           case 'send_with_attachments':
//             finalParameters.to = parameters.to;
//             finalParameters.cc = parameters.cc;
//             finalParameters.bcc = parameters.bcc;
//             finalParameters.subject = parameters.subject;
//             finalParameters.body = parameters.body;
//             finalParameters.attachments = parameters.attachments;
//             finalParameters.variables = parameters.variables;
//             break;
//           case 'get_email_body':
//             finalParameters.message_id = parameters.message_id;
//             finalParameters.include_attachments = parameters.include_attachments;
//             break;
//           case 'list_attachments':
//           case 'download_attachment':
//           case 'delete_email':
//           case 'move_email':
//             finalParameters.message_id = parameters.message_id;
//             if (operation === 'download_attachment') finalParameters.attachment_id = parameters.attachment_id;
//             if (operation === 'delete_email') finalParameters.permanent = parameters.permanent;
//             if (operation === 'move_email') finalParameters.destination_folder = parameters.destination_folder;
//             break;
//           case 'mark_as_read':
//           case 'flag_email':
//             finalParameters.message_id = parameters.message_id;
//             if (operation === 'mark_as_read') finalParameters.is_read = parameters.is_read;
//             if (operation === 'flag_email') finalParameters.flag_status = parameters.flag_status;
//             break;
//           case 'mark_multiple_as_read':
//           case 'flag_multiple_emails':
//           case 'delete_multiple_emails':
//             finalParameters.message_ids = parameters.message_ids;
//             if (operation === 'mark_multiple_as_read') finalParameters.is_read = parameters.is_read;
//             if (operation === 'flag_multiple_emails') finalParameters.flag_status = parameters.flag_status;
//             if (operation === 'delete_multiple_emails') finalParameters.permanent = parameters.permanent;
//             break;
//           default:
//             break;
//         }

//         const finalNodeObject = {
//           id: newId,
//           type: apiType,
//           tool_name: 'outlook',
//           description: description,
//           parameters: finalParameters,
//           position: node.position
//         };

//         finalApiNodes.push(finalNodeObject);

//       } else {
//         // This is the original logic for all other nodes
//         finalApiNodes.push({ id: newId, type: apiType, parameters: parameters, position: node.position });
//       }
//     });

//     const connections = edges.reduce((acc, edge) => {
//       const sourceId = idMap.get(edge.source);
//       const targetId = idMap.get(edge.target);
//       if (!sourceId || !targetId) return acc;

//       if (!acc[sourceId]) {
//         acc[sourceId] = [];
//       }

//       const targetObject = { node: targetId };
//       // FIX: Use 'sourceHandle' to save the 'true'/'false' path correctly
//       if (edge.sourceHandle) {
//         targetObject.handle = edge.sourceHandle;
//       }

//       acc[sourceId].push(targetObject);
//       return acc;
//     }, {});

//     if (!user || !user.org_id) {
//       addLog("Error: Could not generate API JSON. User organization ID is missing.", "error");
//       throw new Error("User organization ID is missing.");
//     }
//     return { org_id: user.org_id, workflow_name: currentWorkflowName, workflow_json: { nodes: finalApiNodes, connections: connections } };

//   };




//   // --- END: REPLACE THE ENTIRE FUNCTION WITH THIS ---

//   const handleExportWorkflow = () => {
//     if (nodes.length === 0) { addLog('Cannot export an empty workflow.', 'warning'); return; }
//     const workflowJson = generateApiJson(); console.log("Transformed Workflow JSON:", workflowJson); addLog('Workflow JSON logged to console.', 'info');
//   };


//   const handleSaveWorkflow = async () => {
//     // --- START: ADD VALIDATION CHECK ---
//     if (!validateWorkflow()) {
//       return; // Stop execution if validation fails
//     }
//     // --- END: ADD VALIDATION CHECK ---

//     if (currentWorkflowId) {
//       setIsSaveModalOpen(true);
//     } else {
//       const name = prompt("Please enter a name for this workflow:", currentWorkflowName === 'AI Workflow Studio' ? '' : currentWorkflowName);
//       if (name) {
//         await performSave(name);
//       } else {
//         addLog('Save cancelled.', 'info');
//       }
//     }
//   };
//   const performSave = async (name, id = null) => {
//     const verb = isScheduleWorkflow ? "Scheduling" : "Saving";
//     addLog(`${verb} workflow "${name}"...`, 'info');

//     const workflowJsonForSave = generateApiJson();
//     workflowJsonForSave.workflow_name = name;

//     try {
//       let response;
//       if (isScheduleWorkflow) {

//         // Determine the correct team_id to send based on the user's role.
//         const teamIdToSend = user.role === 'admin' ? null : user.team_id;
//         // Call the scheduleWorkflow API with the correct parameters, including user.org_id.
//         response = await apiService.scheduleWorkflow(name, workflowJsonForSave.workflow_json, user.org_id, teamIdToSend, id);

//         addLog(`Workflow scheduled successfully! ID: ${response.workflow_id}`, 'success');
//         if (response.schedule_info && response.schedule_info.next_run) {
//           const nextRunDate = new Date(response.schedule_info.next_run).toLocaleString();
//           addLog(`Next run is scheduled for: ${nextRunDate}`, 'info');
//         }
//       } else {
//         //chnage
//         // In performSave function
//         if (user.role === 'admin') {
//           response = await apiService.saveWorkflow(name, workflowJsonForSave.workflow_json, user.org_id, null, id);
//         } else {
//           response = await apiService.saveWorkflow(name, workflowJsonForSave.workflow_json, user.org_id, user.team_id, id);
//         }
//         addLog(`Workflow saved successfully! ID: ${response.workflow_id}`, 'success');
//       }
//       setCurrentWorkflowId(response.workflow_id);
//       setCurrentWorkflowName(name);
//       return response;

//     } catch (error) {
//       if (error.message && error.message.includes('Workflow name already exists')) {
//         addLog(`The name "${name}" is already taken.`, 'warning');
//         const newName = prompt(
//           `The workflow name "${name}" already exists.\n\nPlease enter a new name to save a copy.`,
//         );

//         if (newName && newName.trim() !== '' && newName.trim() !== name) {
//           return await performSave(newName, null);
//         } else {
//           addLog('Save cancelled by user due to duplicate name.', 'info');
//           return null;
//         }
//       } else {
//         addLog(`Error saving workflow: ${error.message}`, 'error');
//         throw error;
//       }
//     }
//   };

//   const handleOverwrite = async () => { await performSave(currentWorkflowName, currentWorkflowId); setIsSaveModalOpen(false); };
//   const handleSaveAsNew = async () => { setIsSaveModalOpen(false); const newName = prompt("Enter a new name for the workflow copy"); if (newName) { await performSave(newName); } else { addLog('Save as new cancelled.', 'info'); } };

//   const handleStartBlankWorkflow = () => {
//     if (nodes.length > 0 && !window.confirm('Are you sure you want to start a new workflow? Any unsaved changes will be lost.')) {
//       return;
//     }
//     resetFlowState({ nodes: [], edges: [] });
//     setCurrentWorkflowId(null);
//     setCurrentWorkflowName('AI Workflow Studio');
//     setLastExecutionInfo({ workflowId: null, executionId: null });
//     addLog('New workflow started.');
//     if (reactFlowInstance) {
//       reactFlowInstance.setViewport({ x: 200, y: 50, zoom: 1 });
//     }
//     setIsNewWorkflowModalOpen(false);
//   };

//   const handleClosePanel = useCallback(() => { setSelectedNode(null); }, []);
//   const onDragOver = useCallback((event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; }, []);

//   const fetchWorkflows = useCallback(async (page) => {
//     // Basic guards to prevent unnecessary API calls
//     if (!user || page < 1 || (page > totalPages && totalPages > 1)) {
//       return;
//     }

//     setIsLoadingWorkflows(true);
//     setWorkflowError(null);
//     addLog(`Fetching page ${page} of saved workflows...`, 'info');

//     try {
//       // --- THIS IS THE CORRECTED AND BULLETPROOF LOGIC ---
//       // Determine the teamId to send based on the user's role.
//       // If the role is 'admin', teamIdToSend will be null.
//       // If the role is 'editor' or 'viewer', it will be the user's actual team_id.
//       const teamIdToSend = user.role === 'admin' ? null : user.team_id;

//       // Log the exact parameters being sent for easy debugging in the browser console.
//       console.log("Fetching workflows with parameters:", {
//         org_id: user.org_id,
//         team_id: teamIdToSend,
//         page: page
//       });

//       // Add safety checks to prevent API calls with invalid data.
//       if (!user.org_id) {
//         throw new Error("Cannot fetch workflows: Organization ID is missing.");
//       }
//       if (user.role !== 'admin' && !teamIdToSend) {
//         throw new Error("Cannot fetch workflows: Team ID is missing for this user.");
//       }

//       // Make the single, clean API call with the correct parameters.
//       const response = await apiService.listWorkflows(user.org_id, teamIdToSend, page);

//       // Update the state with the data received from the API.
//       setSavedWorkflows(response.data || []);
//       setTotalPages(response.total_pages || 1);
//       setCurrentPage(page);

//     } catch (error) {
//       const errorMsg = error.message || 'Failed to fetch workflows. Please try again.';
//       addLog(errorMsg, 'error');
//       setWorkflowError(errorMsg);
//       // In case of an error, clear the workflows to avoid showing stale data.
//       setSavedWorkflows([]);
//     } finally {
//       setIsLoadingWorkflows(false);
//     }
//   }, [user, totalPages, addLog]); // `user` is a dependency, so this function gets the latest user data. // Make sure `user` is a dependency

//   const fetchWorkflowTemplates = useCallback(async () => {
//     addLog('Fetching workflow templates...', 'info');
//     try {
//       const response = await apiService.getWorkflowTemplates();
//       if (response.status === 'success') {
//         setTemplateWorkflows(response.data || []);
//       } else {
//         throw new Error(response.message || 'API returned an error for templates');
//       }
//     } catch (error) {
//       addLog(`Failed to fetch workflow templates: ${error.message}`, 'error');
//     }
//   }, [addLog]);

//   const handleOpenNewModal = useCallback(async () => {
//     await fetchWorkflows(1);
//     await fetchWorkflowTemplates();
//     setIsNewWorkflowModalOpen(true);
//   }, [fetchWorkflows, fetchWorkflowTemplates]);

//   const handleOpenLoadModal = async () => {
//     await fetchWorkflows(1);
//     await fetchWorkflowTemplates();
//     setIsModalOpen(true);
//   };
//   const handleCloseLoadModal = () => { setIsModalOpen(false); setSearchTerm(''); setSortOrder('date_desc'); };

//   const handleDeleteWorkflow = async (workflowId, workflowName) => {
//     if (!window.confirm(`Are you sure you want to delete "${workflowName}"? This action cannot be undone.`)) return;
//     addLog(`Deleting workflow ID: ${workflowId}...`, 'info');
//     try {
//       await apiService.deleteWorkflow(workflowId);
//       addLog('Workflow deleted successfully.', 'success');
//       fetchWorkflows(currentPage);
//       fetchWorkflowTemplates();
//     } catch (error) {
//       addLog(`Error deleting workflow: ${error.message}`, 'error');
//     }
//   };

//   const handleShowExecutionLogs = (workflowId, executionId) => { if (!workflowId || !executionId) { addLog('No execution information available to show output.', 'warning'); return; } const encodedName = encodeURIComponent(currentWorkflowName); const outputUrl = `/aistudio/output/${workflowId}/${executionId}?name=${encodedName}`; window.open(outputUrl, '_blank', 'noopener,noreferrer'); };
//   const handleExecuteWorkflow = async (workflowId, workflowName) => { addLog(`Triggering server-side execution for "${workflowName}" (ID: ${workflowId})...`, 'info'); try { const response = await apiService.executeWorkflow(workflowId); addLog(`Server Response: ${response.message}`, 'success'); if (response.execution_id) { setCurrentWorkflowId(workflowId); setCurrentWorkflowName(workflowName); const newExecInfo = { workflowId, executionId: response.execution_id }; setLastExecutionInfo(newExecInfo); setToastInfo({ isOpen: true, title: 'Execution Started', message: `Workflow "${workflowName}" is running on the server.`, workflowId: workflowId, onShowOutput: () => handleShowExecutionLogs(newExecInfo.workflowId, newExecInfo.executionId), }); } } catch (error) { addLog(`Error executing workflow on server: ${error.message}`, 'error'); } };
//   const executeWorkflow = async (startNodeId, initialPayload = null) => { const localSetNodes = (action) => setFlowState(s => ({ ...s, nodes: typeof action === 'function' ? action(s.nodes) : action }), true); isExecutionStopped.current = false; const executionOrder = []; let currentNode = nodes.find(n => n.id === startNodeId); if (!currentNode) throw new Error(`Start node with ID ${startNodeId} not found.`); while (currentNode) { executionOrder.push(currentNode); const nextEdge = edges.find((edge) => edge.source === currentNode.id); currentNode = nextEdge ? nodes.find((node) => node.id === nextEdge.target) : null; } let currentPayload = initialPayload; let successfulNodes = 0; for (const node of executionOrder) { if (isExecutionStopped.current) { addLog('Workflow execution stopped by user.', 'warning'); localSetNodes((nds) => nds.map((n) => (n.id === node.id ? { ...n, data: { ...n.data, status: 'aborted' } } : n))); break; } localSetNodes((nds) => nds.map((n) => (n.id === node.id ? { ...n, data: { ...n.data, status: 'running' } } : n))); addLog(`Executing: ${node.data.title}`); const logic = nodeExecutionLogic[node.type] || nodeExecutionLogic.default; const payloadForThisNode = (successfulNodes === 0 && initialPayload !== null) ? initialPayload : currentPayload; try { currentPayload = await logic(node, payloadForThisNode, addLog); addLog(`Output of ${node.data.title}: ${typeof currentPayload === 'string' ? `"${currentPayload.substring(0, 50)}..."` : JSON.stringify(currentPayload)}`); localSetNodes((nds) => nds.map((n) => (n.id === node.id ? { ...n, data: { ...n.data, status: 'success' } } : n))); successfulNodes++; setProgress((successfulNodes / executionOrder.length) * 100); } catch (error) { localSetNodes((nds) => nds.map((n) => (n.id === node.id ? { ...n, data: { ...n.data, status: 'error' } } : n))); throw error; } } return currentPayload; };
//   const handleExecuteSavedWorkflow = async () => {
//     if (isScheduleWorkflow) {
//       addLog('Scheduled workflows cannot be executed on demand.', 'warning');
//       return;
//     }
//     if (!currentWorkflowId) { addLog('Cannot execute. No saved workflow is currently loaded.', 'error'); return; }
//     addLog(`Executing saved workflow: "${currentWorkflowName}" (ID: ${currentWorkflowId})...`, 'info');
//     setIsRunning(true); setFlowState(s => ({ ...s, nodes: s.nodes.map(n => ({ ...n, data: { ...n.data, status: 'running' } })) }), true);
//     setProgress(50);
//     try { const response = await apiService.executeWorkflow(currentWorkflowId, user.org_id, user.team_id); addLog(`Server Response: ${response.message}`, 'success'); if (response.execution_id) { const newExecInfo = { workflowId: currentWorkflowId, executionId: response.execution_id }; setLastExecutionInfo(newExecInfo); setToastInfo({ isOpen: true, title: 'Execution Started', message: `Workflow "${currentWorkflowName}" is running on the server.`, workflowId: currentWorkflowId, onShowOutput: () => handleShowExecutionLogs(newExecInfo.workflowId, newExecInfo.executionId), }); } setProgress(100); setFlowState(s => ({ ...s, nodes: s.nodes.map(n => ({ ...n, data: { ...n.data, status: 'success' } })) }), true); } catch (error) { addLog(`Error executing workflow: ${error.message}`, 'error'); setFlowState(s => ({ ...s, nodes: s.nodes.map(n => ({ ...n, data: { ...n.data, status: 'error' } })) }), true); } finally { setIsRunning(false); }
//   };

//   const handleRunWorkflow = async () => {
//     // --- START: ADD VALIDATION CHECK ---
//     if (!validateWorkflow()) {
//       return; // Stop execution if validation fails
//     }
//     setIsRunning(true);
//     setProgress(0);
//     const actionVerb = isScheduleWorkflow ? "Scheduling" : "Executing";
//     addLog(`Starting server-side ${actionVerb}...`, 'info');
//     setFlowState(s => ({ ...s, nodes: s.nodes.map((n) => ({ ...n, data: { ...n.data, status: 'running' } })) }), true);

//     try {
//       addLog('Step 1/2: Saving workflow to the server...', 'info');
//       setProgress(25);

//       let saveResponse;
//       if (currentWorkflowId) {
//         saveResponse = await performSave(currentWorkflowName, currentWorkflowId);
//       } else {
//         const workflowPayload = generateApiJson();
//         const workflowNameToSave = workflowPayload.workflow_name === 'AI Workflow Studio' ? 'Untitled Workflow (from Run)' : workflowPayload.workflow_name;
//         saveResponse = await performSave(workflowNameToSave, null);
//       }

//       if (!saveResponse || !saveResponse.workflow_id) {
//         addLog('Workflow run aborted because the save operation failed or was cancelled.', 'warning');
//         handleStopWorkflow();
//         return;
//       }

//       const newWorkflowId = saveResponse.workflow_id;
//       addLog(`Workflow saved as "${currentWorkflowName}" with ID: ${newWorkflowId}.`, 'success');
//       setProgress(50);

//       if (isScheduleWorkflow) {
//         setToastInfo({
//           isOpen: true,
//           title: 'Workflow Scheduled Successfully',
//           message: `Workflow "${currentWorkflowName}" is scheduled. Next run: ${new Date(saveResponse.schedule_info.next_run).toLocaleString()}`,
//           workflowId: newWorkflowId,
//         });
//         setProgress(100);
//         setFlowState(s => ({ ...s, nodes: s.nodes.map(n => ({ ...n, data: { ...n.data, status: 'success' } })) }), true);
//       } else {
//         addLog(`Step 2/2: Triggering execution for workflow ID: ${newWorkflowId}...`, 'info');
//         const executeResponse = await apiService.executeWorkflow(newWorkflowId, user.org_id, user.team_id);
//         addLog(`Server responded: "${executeResponse.message}"`, 'success');
//         setProgress(100);
//         setFlowState(s => ({ ...s, nodes: s.nodes.map(n => ({ ...n, data: { ...n.data, status: 'success' } })) }), true);

//         if (executeResponse.execution_id) {
//           const newExecInfo = { workflowId: newWorkflowId, executionId: executeResponse.execution_id };
//           setLastExecutionInfo(newExecInfo);
//           setToastInfo({
//             isOpen: true,
//             title: 'Execution Started Successfully',
//             message: `Workflow "${currentWorkflowName}" is now running on the server.`,
//             workflowId: newWorkflowId,
//             onShowOutput: () => handleShowExecutionLogs(newExecInfo.workflowId, newExecInfo.executionId),
//           });
//         }
//       }

//     } catch (error) {
//       addLog(`Server-side ${actionVerb} failed: ${error.message}`, 'error');
//       setFlowState(s => ({ ...s, nodes: s.nodes.map(n => ({ ...n, data: { ...n.data, status: 'error' } })) }), true);
//     } finally {
//       setIsRunning(false);
//     }
//   };

//   const handleStopWorkflow = () => { isExecutionStopped.current = true; setIsRunning(false); setProgress(0); setFlowState(s => ({ ...s, nodes: s.nodes.map(n => ({ ...n, data: { ...n.data, status: null } })), }), true); addLog('Workflow execution stopped.', 'warning'); };




//   const handleStartDebug = useCallback(() => {
//     if (nodes.length === 0) {
//       addLog("Cannot start debug on an empty workflow.", 'warning');
//       return;
//     }
//     const startNode = nodes.find(n => !edges.some(e => e.target === n.id));
//     if (!startNode) {
//       addLog("Could not find a start node for debugging (a node with no inputs).", 'error');
//       return;
//     }

//     setIsDebugMode(true);
//     resetAllNodeStatuses();
//     setDebugState({
//       debugQueue: [startNode.id],
//       payloads: {},
//       visited: new Set(),
//     });
//     addLog("Debug mode started. Click 'Next Step' to proceed.", 'info');
//   }, [nodes, edges, addLog, resetAllNodeStatuses]);

//   const handleStopDebug = useCallback(() => {
//     setIsDebugMode(false);
//     resetAllNodeStatuses();
//     setDebugState({ debugQueue: [], payloads: {}, visited: new Set() });
//     addLog("Debug mode stopped.", 'info');
//   }, [resetAllNodeStatuses]);

//   const handleNextStep = useCallback(async () => {
//     const queue = [...debugState.debugQueue];
//     const currentNodeId = queue.shift(); // Get the next node from the queue

//     if (!currentNodeId) {
//       addLog("Debugging finished. No more nodes to execute.", 'success');
//       handleStopDebug();
//       return;
//     }

//     const currentNode = nodes.find(n => n.id === currentNodeId);

//     // This handles cycles and ensures we don't re-run nodes
//     if (!currentNode || debugState.visited.has(currentNodeId)) {
//       setDebugState(prev => ({ ...prev, debugQueue: queue }));
//       addLog(`[Debug] Skipping already visited node: ${currentNode?.data.title || 'Unknown'}`, 'info');
//       // Automatically trigger the next step if there are more items in the queue
//       if (queue.length > 0) {
//         handleNextStep();
//       }
//       return;
//     }

//     const incomingEdge = edges.find(e => e.target === currentNode.id);
//     const sourceNodeId = incomingEdge ? incomingEdge.source : null;
//     const inputPayload = sourceNodeId ? (debugState.payloads[sourceNodeId]?.output || debugState.payloads[sourceNodeId]) : null;

//     setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === currentNode.id ? { ...n, data: { ...n.data, status: 'running' } } : n) }), true);
//     addLog(`[Debug] Executing: ${currentNode.data.title}`);

//     try {
//       const logic = nodeExecutionLogic[currentNode.type] || nodeExecutionLogic.default;
//       const outputPayload = await logic(currentNode, inputPayload, addLog);

//       const outputToLog = (outputPayload && outputPayload.output !== undefined) ? outputPayload.output : outputPayload;
//       addLog(`[Debug] Output of ${currentNode.data.title}: ${typeof outputToLog === 'string' ? `"${String(outputToLog).substring(0, 50)}..."` : JSON.stringify(outputToLog)}`, 'info');

//       // Find next node(s) based on node type
//       let nextNodeIds = [];
//       if (currentNode.type === 'ifElseNode') {
//         const branch = outputPayload.branch_taken; // 'true' or 'false'
//         const nextEdge = edges.find(e => e.source === currentNode.id && e.sourceHandle === branch);
//         if (nextEdge) {
//           nextNodeIds.push(nextEdge.target);
//         }
//       } else {
//         // Default behavior for all other nodes
//         edges.filter(e => e.source === currentNode.id).forEach(edge => {
//           nextNodeIds.push(edge.target);
//         });
//       }

//       // Add the next nodes to the front of our processing queue
//       queue.unshift(...nextNodeIds);

//       setDebugState(prev => ({
//         ...prev,
//         debugQueue: queue,
//         payloads: { ...prev.payloads, [currentNode.id]: outputPayload },
//         visited: new Set(prev.visited).add(currentNodeId),
//       }));

//       setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === currentNode.id ? { ...n, data: { ...n.data, status: 'success' } } : n) }), true);

//     } catch (error) {
//       addLog(`[Debug] Error executing ${currentNode.data.title}: ${error.message}`, 'error');
//       setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === currentNode.id ? { ...n, data: { ...n.data, status: 'error' } } : n) }), true);
//       handleStopDebug();
//     }
//   }, [debugState, nodes, edges, setFlowState, addLog, handleStopDebug]);


//   const handleKeyDown = useCallback((event) => {
//     if (event.ctrlKey || event.metaKey) {
//       if (event.key === 'c') {
//         const selectedNodes = nodes.filter(n => n.selected);
//         if (selectedNodes.length > 0) {
//           // Store a clean, serializable version of the nodes
//           const clipboardData = selectedNodes.map(node => ({
//             type: node.type,
//             position: node.position,
//             data: {
//               ...node.data,
//               // Exclude non-serializable properties like icons and functions
//               icon: null,
//               onDelete: null,
//               onRunNode: null
//             }
//           }));
//           setClipboard(clipboardData);
//           addLog(`Copied ${selectedNodes.length} node(s) to clipboard.`, 'info');
//         }
//       } else if (event.key === 'v') {
//         if (!clipboard || clipboard.length === 0) {
//           return;
//         }
//         event.preventDefault();

//         const newNodes = clipboard.map((node) => {
//           const newNodeId = getNewNodeId();
//           const newPosition = {
//             x: node.position.x + 25,
//             y: node.position.y + 25,
//           };

//           // --- THIS IS THE CRITICAL FIX ---
//           // Rebuild the data object to ensure functions and icons are correctly assigned

//           let nodeInfo = null;
//           let categoryName = '';

//           // Find the original node's definition to get the correct icon
//           for (const category of nodeCategories) {
//             const foundItem = category.items.find((item) => item.id === node.type);
//             if (foundItem) {
//               nodeInfo = foundItem;
//               categoryName = category.category;
//               break;
//             }
//           }

//           // Create a deep copy of the configurable data
//           const newConfigData = JSON.parse(JSON.stringify(node.data));

//           const finalNewData = {
//             ...newConfigData, // Paste all the copied config, text, etc.
//             onDelete: deleteNode, // Re-assign the delete function
//             onRunNode: handleRunSingleNode, // Re-assign the run function
//             icon: iconMap[categoryName]?.icon || iconMap['Default'].icon, // Re-assign the correct icon component
//             color: iconMap[categoryName]?.color || iconMap['Default'].color, // Re-assign the correct color
//           };

//           return {
//             ...node,
//             id: newNodeId,
//             position: newPosition,
//             selected: true,
//             data: finalNewData,
//           };
//         });

//         setFlowState(state => ({
//           ...state,
//           nodes: [
//             ...state.nodes.map(n => ({ ...n, selected: false })),
//             ...newNodes
//           ],
//         }));

//         addLog(`Pasted ${newNodes.length} node(s) from clipboard.`, 'info');
//       }
//     }
//   }, [nodes, clipboard, addLog, setFlowState, deleteNode, handleRunSingleNode]);







//   const location = useLocation();
//   const navigate = useNavigate();

//   useEffect(() => {
//     const params = new URLSearchParams(location.search);
//     if (params.get('action') === 'new') {
//       handleOpenNewModal();
//       // Clean URL after opening modal
//       navigate('.', { replace: true });
//     }
//     if (params.get('outlook_auth_status') === 'success') {
//       const integrationId = params.get('integration_id');
//       setToastInfo({
//         isOpen: true,
//         title: 'Outlook Connected',
//         message: `Successfully connected a new Outlook account. You can now select it in the node properties.`,
//         workflowId: null,
//       });
//       navigate('.', { replace: true });
//     } else if (params.get('outlook_auth_status') === 'error') {
//       const errorMessage = params.get('error_message') || 'An unknown error occurred during authentication.';
//       addLog(`Outlook connection failed: ${errorMessage}`, 'error');
//       navigate('.', { replace: true });
//     }
//   }, [location.search, handleOpenNewModal, navigate, addLog]);
//   const fullSelectedNode = selectedNode ? nodes.find(n => n.id === selectedNode.id) : null;
//   return (
//     <ReactFlowProvider>
//       <div className="workflow-page">
//         <TopToolbar
//           onRun={handleRunWorkflow}
//           onSave={handleSaveWorkflow}
//           onLoad={handleOpenLoadModal}
//           onNew={handleOpenNewModal}
//           onExport={handleExportWorkflow}
//           isRunning={isRunning}
//           progress={progress}
//           onStop={handleStopWorkflow}
//           onUndo={undo}
//           onRedo={redo}
//           canUndo={canUndo}
//           canRedo={canRedo}
//           workflowName={currentWorkflowName}
//           onRename={handleRenameWorkflow}
//           onShowOutput={() => handleShowExecutionLogs(lastExecutionInfo.workflowId, lastExecutionInfo.executionId)}
//           canShowOutput={!!lastExecutionInfo.executionId}
//           onExecute={handleExecuteSavedWorkflow}
//           workflowId={currentWorkflowId}
//           isDebugMode={isDebugMode}
//           onStartDebug={handleStartDebug}
//           onStopDebug={handleStopDebug}
//           onNextStep={handleNextStep}
//           canStartDebug={nodes.length > 0}
//           nodeCount={nodes.length}
//           isScheduleWorkflow={isScheduleWorkflow}
//           onManageSchedules={() => setIsSchedulesModalOpen(true)}
//         />
//         <div className="main-content">
//           <LeftPanel onNodeSelect={handleNodePreview} />
//           <div className="editor-wrapper"
//             onKeyDown={handleKeyDown}
//             tabIndex={0}
//           >
//             <ReactFlow
//               nodes={nodesWithDebugState}
//               edges={edges}
//               onNodesChange={onNodesChange}
//               onEdgesChange={onEdgesChange}
//               onConnect={onConnect}
//               onNodeClick={onNodeClick}
//               onEdgeClick={onEdgeClick}
//               onPaneClick={onPaneClick}
//               onDrop={onDrop}
//               onDragOver={onDragOver}
//               nodeTypes={allNodeTypes}
//               edgeTypes={edgeTypes}
//               onInit={setReactFlowInstance}
//               minZoom={0.5}
//               maxZoom={1.5}
//             >
//               <Controls />
//               <Background />
//             </ReactFlow>
//             <Console
//               logs={logs}
//               nodeCount={nodes.length}
//               connectionCount={edges.length}
//               nodeOutput={lastNodeOutput}
//             />
//           </div>


          
//           {fullSelectedNode && (
//             <RightPanel
//               node={fullSelectedNode} // <-- This will now work correctly
//               onClose={handleClosePanel}
//               onNodeDataChange={updateNodeData}
//               onTestRun={executeWorkflow}
//               nodes={nodes}
//               edges={edges}
//               onShowOutput={() => handleShowExecutionLogs(lastExecutionInfo.workflowId, lastExecutionInfo.executionId)}
//               canShowOutput={!!lastExecutionInfo.executionId}
//               currentWorkflowId={currentWorkflowId}
//               onSetNodeOutput={handleSetNodeOutput}
//             />
//           )}
//         </div>
//         <Manage_Workflows
//           isOpen={isModalOpen}
//           onClose={handleCloseLoadModal}
//           workflows={savedWorkflows}
//           templates={templateWorkflows}
//           onLoad={handleLoadWorkflow}
//           onExecute={handleExecuteWorkflow}
//           onDelete={handleDeleteWorkflow}
//           currentPage={currentPage}
//           totalPages={totalPages}
//           onPageChange={fetchWorkflows}
//           isLoading={isLoadingWorkflows}
//           error={workflowError}
//           searchTerm={searchTerm}
//           onSearchChange={(e) => setSearchTerm(e.target.value)}
//           sortOrder={sortOrder}
//           onSortChange={(e) => setSortOrder(e.target.value)}
//         />
//         <ManageScheduledWorkflows
//           isOpen={isSchedulesModalOpen}
//           onClose={() => setIsSchedulesModalOpen(false)}
//           user={user} 
//         />
//         <NewWorkflowModal
//           isOpen={isNewWorkflowModalOpen}
//           onClose={() => setIsNewWorkflowModalOpen(false)}
//           templates={templateWorkflows}
//           history={savedWorkflows}
//           onStartBlank={handleStartBlankWorkflow}
//           onLoadWorkflow={handleLoadWorkflow}
//         />
//         <SaveConfirmationModal
//           isOpen={isSaveModalOpen}
//           onClose={() => setIsSaveModalOpen(false)}
//           onOverwrite={handleOverwrite}
//           onSaveAsNew={handleSaveAsNew}
//           workflowName={currentWorkflowName}
//         />

//         <ValidationWarningModal
//           isOpen={isValidationWarningOpen}
//           onClose={() => setIsValidationWarningOpen(false)}
//         />

//         <SuccessToast
//           isOpen={toastInfo.isOpen}
//           onClose={handleCloseToast}
//           title={toastInfo.title}
//           message={toastInfo.message}
//           workflowId={toastInfo.workflowId}
//           onShowOutput={toastInfo.onShowOutput}
//         />
//       </div>
//     </ReactFlowProvider>
//   );
// };

// export default WorkflowEditor;
































// src/pages/Workflow_Page_Editor.js

import React, { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import 'reactflow/dist/style.css';
import './Workflow_Page_Editor.css';
import './CustomNode.css';
import ReactFlow, { ReactFlowProvider, addEdge, applyNodeChanges, applyEdgeChanges, useReactFlow, Controls, Background, useOnViewportChange, getRectOfNodes } from 'reactflow';
import { FaUndo, FaRedo, FaSearchMinus, FaSearchPlus, FaExpandArrowsAlt, FaPlay, FiPlus, FaStop, FaRegSave, FaFileExport, FaFolderOpen, FaFile, FaArrowLeft, FaEye, FaTrash, FaSearch, FaBug, FaStepForward, FaCalendarAlt } from 'react-icons/fa';
import { FiCheckCircle, FiX, FiLoader } from 'react-icons/fi';

import LeftPanel from './LeftPanel';
import RightPanel from './RightPanel';
import Console from './Console';
import WorkflowNameEditor from './WorkflowNameEditor';
import CustomNode from './CustomNode';
import ProgressBar from './ProgressBar';
import { nodeCategories, iconMap } from './nodeData';
import { useLogger } from './hooks/useLogger';
import CustomEdge from './CustomEdge';
import * as apiService from './services/apiService';
import SaveConfirmationModal from './SaveConfirmationModal';
import ManageScheduledWorkflows from './ManageScheduledWorkflows';
import { useAuth } from '../context/AuthContext';
import IfElseNode from './IfElseNode';
import SwitchNode from './SwitchNode';


// Helper for ifElseNode logic
const evaluateCondition = (inputValue, operator, conditionValue) => {
  // Coerce types for numerical comparisons
  const numInput = parseFloat(inputValue);
  const numValue = parseFloat(conditionValue);

  switch (operator) {
    // String
    case "equals": return String(inputValue) === String(conditionValue);
    case "not_equals": return String(inputValue) !== String(conditionValue);
    case "contains": return String(inputValue).includes(String(conditionValue));
    case "not_contains": return !String(inputValue).includes(String(conditionValue));
    case "starts_with": return String(inputValue).startsWith(String(conditionValue));
    case "ends_with": return String(inputValue).endsWith(String(conditionValue));
    case "is_empty": return inputValue === null || inputValue === undefined || String(inputValue).trim() === '';
    case "is_not_empty": return inputValue !== null && inputValue !== undefined && String(inputValue).trim() !== '';
    // Number
    case "greater_than": return !isNaN(numInput) && !isNaN(numValue) && numInput > numValue;
    case "less_than": return !isNaN(numInput) && !isNaN(numValue) && numInput < numValue;
    case "greater_than_or_equal": return !isNaN(numInput) && !isNaN(numValue) && numInput >= numValue;
    case "less_than_or_equal": return !isNaN(numInput) && !isNaN(numValue) && numInput <= numValue;
    // Boolean
    case "is_true": return inputValue === true || inputValue === 'true';
    case "is_false": return inputValue === false || inputValue === 'false';
    // Array (simple string split for mock)
    case "in_list": return String(conditionValue).split(',').map(s => s.trim()).includes(String(inputValue));
    case "not_in_list": return !String(conditionValue).split(',').map(s => s.trim()).includes(String(inputValue));
    default: return false;
  }
};

// A component to display a success notification toast.
const SuccessToast = ({ isOpen, onClose, title, message, workflowId, onShowOutput, duration = 6000 }) => {
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => { onClose(); }, duration);
      return () => clearTimeout(timer);
    }
  }, [isOpen, duration, onClose]);

  if (!isOpen) return null;

  return (
    <div className="toast-container">
      <div className="toast-icon"><FiCheckCircle size={24} /></div>
      <div className="toast-content">
        <p className="toast-title">{title}</p>
        <p className="toast-message">{message}</p>
        {workflowId && (<p className="toast-workflow-id">Workflow ID: <span>{workflowId}</span></p>)}
        {onShowOutput && (
          <button className="toast-action-button" onClick={onShowOutput}>
            <FaEye /> Show Output
          </button>
        )}
      </div>
      <button className="toast-close-button" onClick={onClose}><FiX size={20} /></button>
    </div>
  );
};

// A custom hook to manage state with undo and redo functionality.
const useUndoRedo = (initialState) => {
  const [state, setState] = useState({ past: [], present: initialState, future: [] });
  const canUndo = state.past.length > 0;
  const canRedo = state.future.length > 0;

  const undo = useCallback(() => {
    setState((currentState) => {
      const { past, present, future } = currentState;
      if (past.length === 0) return currentState;
      const previous = past[past.length - 1];
      const newPast = past.slice(0, past.length - 1);
      return { past: newPast, present: previous, future: [present, ...future] };
    });
  }, []);

  const redo = useCallback(() => {
    setState((currentState) => {
      const { past, present, future } = currentState;
      if (future.length === 0) return currentState;
      const next = future[0];
      const newFuture = future.slice(1);
      return { past: [...past, present], present: next, future: newFuture };
    });
  }, []);

  const set = useCallback((newState, overwrite = false) => {
    setState((currentState) => {
      const { past, present } = currentState;
      const newPresent = typeof newState === 'function' ? newState(present) : newState;
      if (newPresent === present) return currentState;
      if (overwrite) return { ...currentState, present: newPresent };
      return { past: [...past, present], present: newPresent, future: [] };
    });
  }, []);

  const reset = useCallback((newInitialState) => {
    setState({ past: [], present: newInitialState, future: [] });
  }, []);

  return [state.present, set, undo, redo, canUndo, canRedo, reset];
};


// The enhanced workflow modal component
const Manage_Workflows = ({
  isOpen,
  onClose,
  workflows,
  templates,
  onLoad,
  onExecute,
  onDelete,
  currentPage,
  totalPages,
  onPageChange,
  isLoading,
  error,
  searchTerm,
  onSearchChange,
  sortOrder,
  onSortChange
}) => {
  const [activeTab, setActiveTab] = useState('user');

  const filteredAndSortedItems = useMemo(() => {
    const sourceList = activeTab === 'user' ? workflows : templates;
    if (!sourceList) return [];

    const filtered = sourceList.filter(wf =>
      wf.workflow_name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return filtered.sort((a, b) => {
      switch (sortOrder) {
        case 'name_asc':
          return a.workflow_name.localeCompare(b.workflow_name);
        case 'name_desc':
          return b.workflow_name.localeCompare(a.workflow_name);
        case 'date_asc':
          return new Date(a.update_datetime) - new Date(b.update_datetime);
        case 'date_desc':
        default:
          return new Date(b.update_datetime) - new Date(a.update_datetime);
      }
    });
  }, [workflows, templates, activeTab, searchTerm, sortOrder]);

  if (!isOpen) return null;

  const renderList = (items) => {
    if (items.length > 0) {
      return (
        <ul className="workflow-list">
          {items.map((wf) => (
            <li key={wf.workflow_id} className="workflow-item">
              <div className="workflow-info">
                <span className="workflow-name" title={wf.workflow_name}>{wf.workflow_name}</span>
                <span className="workflow-date">Last updated: {new Date(wf.update_datetime).toLocaleString()}</span>
              </div>
              <div className="workflow-actions">
                <button onClick={() => onLoad(wf.workflow_id)} className="action-btn load-btn" title="Load">
                  <FaFolderOpen />
                </button>
                {activeTab === 'user' && (
                  <button onClick={() => onDelete(wf.workflow_id, wf.workflow_name)} className="action-btn delete-btn" title="Delete">
                    <FaTrash />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      );
    }
    return (
      <p className="no-workflows-message">
        {searchTerm ? 'No items match your search.' : `No saved ${activeTab === 'user' ? 'workflows' : 'templates'} found.`}
      </p>
    );
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Manage Workflows</h2>
          <button onClick={onClose} className="modal-close-btn"><FiX size={24} /></button>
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

        <div className="modal-controls">
          <div className="search-bar">
            <FaSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={onSearchChange}
            />
          </div>
          <select value={sortOrder} onChange={onSortChange} className="sort-dropdown">
            <option value="date_desc">Sort by: Newest First</option>
            <option value="date_asc">Sort by: Oldest First</option>
            <option value="name_asc">Sort by: Name (A-Z)</option>
            <option value="name_desc">Sort by: Name (Z-A)</option>
          </select>
        </div>
        <div className="modal-body">
          {isLoading && activeTab === 'user' ? (
            <div className="loading-state">
              <FiLoader className="spinner" size={32} />
              <p>Loading Workflows...</p>
            </div>
          ) : error && activeTab === 'user' ? (
            <div className="error-state">{error}</div>
          ) : (
            renderList(filteredAndSortedItems)
          )}
        </div>
        {activeTab === 'user' && !isLoading && !error && totalPages > 1 && (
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

const NewWorkflowModal = ({
  isOpen,
  onClose,
  templates,
  history,
  onStartBlank,
  onLoadWorkflow,
}) => {
  if (!isOpen) return null;

  return (
    <div className="new-workflow-modal-overlay" onClick={onClose}>
      <div className="new-workflow-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="new-workflow-modal-header">
          <h1>Create or open a workflow</h1>
          <button onClick={onClose} className="modal-close-btn"><FiX size={28} /></button>
        </div>
        <div className="new-workflow-modal-body">
          <div className="workflow-section">
            <h2>Start fresh</h2>
            <div className="workflow-box-container single">
              <div className="workflow-box blank" onClick={onStartBlank}>
                <FaFile size={40} />
                <h3>New Workflow</h3>
                <p>Begin with an empty canvas</p>
              </div>
            </div>
          </div>

          {templates && templates.length > 0 && (
            <div className="workflow-section">
              <h2>Start from a template</h2>
              <div className="workflow-box-container">
                {templates.map(template => (
                  <div key={template.workflow_id} className="workflow-box" onClick={() => onLoadWorkflow(template.workflow_id)}>
                    <FaFileExport size={32} />
                    <h3>{template.workflow_name}</h3>
                    <p>Last updated: {new Date(template.update_datetime).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {history && history.length > 0 && (
            <div className="workflow-section">
              <h2>Open a recent workflow</h2>
              <div className="workflow-box-container">
                {history.slice(0, 10).map(wf => ( // Show up to 10 recent items
                  <div key={wf.workflow_id} className="workflow-box" onClick={() => onLoadWorkflow(wf.workflow_id)}>
                    <FaFolderOpen size={32} />
                    <h3>{wf.workflow_name}</h3>
                    <p>Last updated: {new Date(wf.update_datetime).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


const ValidationWarningModal = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content-workflow-popup" style={{ maxWidth: '480px' }}>
        <div className="modal-header">
          <h2>Incomplete Workflow</h2>
          <button onClick={onClose} className="modal-close-btn"><FiX /></button>
        </div>
        <div className="modal-body">
          <p style={{ margin: '0 0 24px 0', color: '#6d6d6dff', lineHeight: '1.6' }}>
            Your workflow cannot be saved or run because one or more nodes are not connected to the main flow.
            <br /><br />
            Please connect all nodes to form a single, complete workflow before proceeding.
          </p>
          <div className="save-modal-actions">
            <button className="modal-action-btn" onClick={onClose}>Okay, I'll fix it</button>
          </div>
        </div>
      </div>
    </div>
  );
};

// This local execution logic is still used by Debug Mode and the "Test Run" button in the Right Panel.
const realOpenApiCall = async (prompt, config) => {
  if (!config.apiKey) {
    throw new Error('OpenAI API key is missing.');
  }
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
    body: JSON.stringify({
      model: config.model || 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: config.systemPrompt || 'You are a helpful assistant.' },
        { role: 'user', content: prompt }
      ],
      temperature: parseFloat(config.temperature) || 0.7,
      max_tokens: parseInt(config.maxTokens) || 150,
    }),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`API Error (${response.status}): ${errorData.error.message}`);
  }
  const data = await response.json();
  return data.choices[0].message.content;
};



// A helper function for condition evaluation (can be placed above nodeExecutionLogic)
const evaluateSwitchCondition = (val1, operator, val2, type) => {
    let v1 = val1;
    let v2 = val2;

    if (type === 'number') {
        v1 = parseFloat(v1);
        v2 = parseFloat(v2);
    } else if (type === 'integer') {
        v1 = parseInt(v1, 10);
        v2 = parseInt(v2, 10);
    } else if (type === 'boolean') {
        v1 = String(v1).toLowerCase() === 'true';
        v2 = String(v2).toLowerCase() === 'true';
    }

    switch (operator) {
        case "equals": return v1 === v2;
        case "not_equals": return v1 !== v2;
        case "contains": return String(v1).includes(String(v2));
        case "not_contains": return !String(v1).includes(String(v2));
        case "starts_with": return String(v1).startsWith(String(v2));
        case "ends_with": return String(v1).endsWith(String(v2));
        case "is_empty": return v1 === null || v1 === undefined || String(v1).trim() === '';
        case "is_not_empty": return !(v1 === null || v1 === undefined || String(v1).trim() === '');
        case "greater_than": return typeof v1 === 'number' && typeof v2 === 'number' && v1 > v2;
        case "less_than": return typeof v1 === 'number' && typeof v2 === 'number' && v1 < v2;
        case "greater_than_or_equal": return typeof v1 === 'number' && typeof v2 === 'number' && v1 >= v2;
        case "less_than_or_equal": return typeof v1 === 'number' && typeof v2 === 'number' && v1 <= v2;
        // Simplified regex and list for local testing
        case "regex_match": return new RegExp(v2).test(v1);
        case "in_list": return String(v2).split(',').map(s => s.trim()).includes(String(v1));
        case "not_in_list": return !String(v2).split(',').map(s => s.trim()).includes(String(v1));
        default: return false;
    }
};


const nodeExecutionLogic = {
  textNode: async (node, inputPayload, addLog) => node.data.text,
  inputNode: async (node, inputPayload, addLog) => node.data.text,
  outputNode: async (node, inputPayload, addLog) => {
    addLog('Workflow finished. Final output is available.');
    return inputPayload;
  },
  openAiGptNode: async (node, inputPayload, addLog) => {
    if (!inputPayload) {
      throw new Error('OpenAI node requires an input prompt.');
    }
    return await realOpenApiCall(inputPayload, node.data.config || {});
  },
  fileIONode: async (node, inputPayload, addLog) => {
    const filePaths = node.data.config?.file_paths;
    if (!filePaths || filePaths.length === 0) {
      throw new Error('File Reader node is not configured. Please add files.');
    }
    addLog(`File Reader node providing ${filePaths.length} URL(s).`);
    return filePaths;
  },
  fileUploadNode: async (node, inputPayload, addLog) => {
    const filePaths = node.data.config?.file_paths;
    if (!filePaths || filePaths.length === 0) {
      throw new Error('File Upload node is not configured. Please upload files.');
    }
    addLog(`File Upload node providing ${filePaths.length} URL(s).`);
    return filePaths;
  },
  bytePlusNode: async (node, input, addLog) => {
    if (!input) throw new Error('BytePlus node requires input.');
    return `Mock response from Skylark for: ${input.substring(0, 30)}...`;
  },
  apiNode: async (node, input, addLog) => {
    addLog(`Calling API: ${node.data.config.method} ${node.data.config.url}`);
    return { data: { id: 1, title: 'Mock API Response', body: 'This is a test body.' }, status: 200 };
  },
  toxicityValidatorNode: async (node, input, addLog) => {
    addLog('Validating text for toxicity...');
    return input; // Pass-through node
  },
  milvusNode: async (node, input, addLog) => {
    addLog(`Storing content in Milvus collection: ${node.data.config.collection_name}`);
    return 'Successfully stored in Milvus.';
  },

  ifElseNode: async (node, inputPayload, addLog) => {
    const config = node.data.config || {};
    const conditions = config.conditions || [];
    const combinator = config.combinator || 'AND';
    let overallResult = combinator === 'AND'; // Start with true for AND, false for OR

    if (conditions.length === 0) {
      addLog('If/Else node has no conditions, defaulting to false.', 'warning');
      overallResult = false;
    } else {
      for (const condition of conditions) {
        // For this mock, we assume the direct inputPayload is the value to test.
        // A real implementation would resolve `condition.input` as a JSONPath against the payload.
        const dataToTest = (condition.input && typeof inputPayload === 'object' && inputPayload !== null && inputPayload[condition.input])
          ? inputPayload[condition.input]
          : inputPayload;

        const conditionResult = evaluateCondition(dataToTest, condition.operator, condition.value);

        if (combinator === 'AND') {
          if (!conditionResult) {
            overallResult = false;
            break; // No need to check further for AND
          }
        } else { // OR logic
          if (conditionResult) {
            overallResult = true;
            break; // No need to check further for OR
          }
        }
      }
    }

    const branchTaken = overallResult ? 'true' : 'false';
    addLog(`If/Else condition resulted in: ${branchTaken}.`);

    // Return a structured output that the execution loop can use
    return {
      output: inputPayload, // Pass the original payload through
      branch_taken: branchTaken,
      condition_result: overallResult,
    };
  },
  switchNode: async (node, inputPayload, addLog) => {
    const config = node.data.config || {};
    const cases = config.cases || [];

    for (let i = 0; i < cases.length; i++) {
        const currentCase = cases[i];
        // For local testing, we assume value1 is the direct inputPayload.
        // A real implementation would resolve template strings like {{...}}
        const value1 = inputPayload; 
        
        const result = evaluateSwitchCondition(value1, currentCase.operator, currentCase.value2, currentCase.type);
        
        if (result) {
            const branch = `case_${i}`;
            addLog(`Switch condition met for Case ${i + 1}. Taking branch: ${branch}`);
            return {
                output: inputPayload, // Pass the original payload through
                branch_taken: branch,
            };
        }
    }

    addLog(`No switch conditions met. Taking default branch.`);
    return {
        output: inputPayload,
        branch_taken: 'default',
    };
  },
  matchNode: async (node, input, addLog) => {
    addLog('Matching input against functions...');
    return 'Classified as "Compliance Document".';
  },
  policyEnforcementNode: async (node, input, addLog) => {
    addLog('Enforcing policies...');
    return input; // Pass-through
  },
  filterNode: async (node, input, addLog) => {
    addLog('Filtering content...');
    return 'Filtered content without sensitive numbers.';
  },
  webhookTriggerNode: async (node, input, addLog) => {
    addLog(`Webhook triggered via ${node.data.config.method} to ${node.data.config.endpoint_url}`);
    return { "status": "webhook triggered successfully", "data": "mock webhook payload" };
  },
  scheduleTriggerNode: async (node, input, addLog) => {
    addLog(`Schedule triggered with type: ${node.data.config.schedule_type} in timezone ${node.data.config.timezone}`);
    return { "status": "schedule triggered successfully", "data": "mock schedule payload" };
  },
  promptValidatorNode: async (node, input, addLog) => {
    addLog('Validating prompt...');
    return node.data.config.user_prompt;
  },
  delayNode: async (node, input, addLog) => {
    const delay = parseInt(node.data.config.delay_seconds, 10) * 1000;
    addLog(`Delaying for ${node.data.config.delay_seconds} seconds...`);
    await new Promise(res => setTimeout(res, delay));
    return input;
  },
  qdrantNode: async (node, input, addLog) => {
    addLog(`Querying Qdrant collection: ${node.data.config.collection_name}`);
    return 'Mock data from Qdrant.';
  },
  itiNode: async (node, input, addLog) => {
    addLog('Generating new image based on prompt and source image...');
    return 'Mock ITI result: New image generated and available at a new URL.';
  },
  vlmNode: async (node, input, addLog) => {
    addLog('Performing VLM analysis on image...');
    return 'Mock VLM analysis result: The image contains a bus with number 1234.';
  },
  ocrNode: async (node, input, addLog) => {
    addLog('Performing OCR on image...');
    return 'This is the extracted text from the mock image.';
  },
  textToSpeechNode: async (node, input, addLog) => {
    addLog('Converting text to speech...');
    return 'Audio generated for the provided text.';
  },
  speechToTextNode: async (node, input, addLog) => {
    addLog(`Transcribing audio from URL: ${node.data.config.file_url}`);
    return 'This is the mock transcribed text from the audio file.';
  },
  pineconeNode: async (node, input, addLog) => {
    addLog(`Processing Pinecone ${node.data.config.mode} operation on index: ${node.data.config.index_name}`);
    return `Mock Pinecone ${node.data.config.mode} response`;
  },
  weaviateNode: async (node, input, addLog) => {
    addLog(`Processing Weaviate ${node.data.config.mode} operation on index: ${node.data.config.index_name}`);
    return `Mock Weaviate ${node.data.config.mode} response`;
  },
  openAiEmbeddingNode: async (node, input, addLog) => {
    addLog(`Generating embedding with OpenAI model: ${node.data.config.model}`);
    return `Mock embedding vector for: ${node.data.config.input_text.substring(0, 30)}...`;
  },
  bytePlusEmbeddingNode: async (node, input, addLog) => {
    addLog(`Generating embedding with BytePlus model: ${node.data.config.model}`);
    return `Mock embedding vector for: ${node.data.config.input_text.substring(0, 30)}...`;
  },
  embeddingNode: async (node, input, addLog) => {
    addLog(`Generating embedding with Sentence Transformer model: ${node.data.config.model_name}`);
    return `Mock embedding vector for input text...`;
  },
  MySQLNode: async (node, input, addLog) => {
    addLog(`Executing MySQL ${node.data.config.operation} on database: ${node.data.config.database}`);
    return `Mock MySQL ${node.data.config.operation} response`;
  },
  pgSqlNode: async (node, input, addLog) => {
    addLog(`Executing PostgreSQL ${node.data.config.operation} on database: ${node.data.config.database}`);
    return `Mock PostgreSQL ${node.data.config.operation} response`;
  },
  mongoDbNode: async (node, input, addLog) => {
    addLog(`Executing MongoDB ${node.data.config.operation} on collection: ${node.data.config.collection}`);
    return `Mock MongoDB ${node.data.config.operation} response`;
  },
  promptGuardrailNode: async (node, input, addLog) => {
    addLog(`Applying Prompt Guardrail (mode: ${node.data.config.mode})`);
    return input;
  },
  generationGuardrailNode: async (node, input, addLog) => {
    addLog(`Applying Generation Guardrail (mode: ${node.data.config.mode})`);
    return input;
  },
  inputGuardrailNode: async (node, input, addLog) => {
    const guardrailName = node.data.config.guardrail_name || 'Unnamed Guardrail';
    addLog(`Applying Input Guardrail: "${guardrailName}" (ID: ${node.data.config.guardrail_id})`);
    return input;
  },
  retrievalGuardrailNode: async (node, input, addLog) => {
    addLog(`Applying Retrieval Guardrail (mode: ${node.data.config.mode})`);
    return input;
  },
  chunkingNode: async (node, input, addLog) => {
    addLog(`Chunking text with chunk size: ${node.data.config.chunk_size}`);
    return `Text chunked into pieces of ${node.data.config.chunk_size}.`;
  },
  FinancialReportNode: async (node, input, addLog) => {
    addLog(`Generating financial report titled: "${node.data.config.title}"`);
    return `Report generated for: ${node.data.config.title}`;
  },
  supabaseNode: async (node, input, addLog) => {
    addLog(`Executing Supabase ${node.data.config.operation} on table: ${node.data.config.table_name}`);
    return `Mock Supabase ${node.data.config.operation} response`;
  },
  aiAgentNode: async (node, input, addLog) => {
    const config = node.data.config;
    addLog(`Executing AI Agent: "${config.agent_name}"`);
    addLog(`- LLM: ${config.llm_provider} (${config.model})`);
    addLog(`- Memory: ${config.memory.memory_type} (${config.memory.memory_category})`);
    addLog(`- Tools: ${(config.tools || []).length} configured`);
    return `Mock response from agent "${config.agent_name}" for input: ${input}`;
  },
  outlookNode: async (node, input, addLog) => {
    const config = node.data.config;
    addLog(`Sending email from "${config.email}" to "${config.to.join(', ')}" with subject "${config.subject}"`);
    return 'Mock response: Email sent successfully via Outlook.';
  },
  jupyterExecutorNode: async (node, input, addLog) => {
    addLog(`Executing Jupyter Notebook from URL: ${node.data.config.file_url}`);
    return `Mock response: Notebook executed, results available.`;
  },
  universalMcpAdapterNode: async (node, input, addLog) => {
    const config = node.data.config;
    addLog(`Executing MCP Adapter: "${config.mcp_name}" with tool: "${config.tool_name}"`);
    return `Mock response from MCP tool "${config.tool_name}" for input: ${JSON.stringify(config.tool_input)}`;
  },
  default: async (node, inputPayload, addLog) => inputPayload,
};

const allNodeTypes = {};
nodeCategories.forEach((category) => {
  category.items.forEach((item) => {
    allNodeTypes[item.id] = CustomNode;
  });
});

allNodeTypes['IfNode'] = IfElseNode;
allNodeTypes['switchNode'] = SwitchNode;


let idCounter = 1;
const getNewNodeId = () => `dndnode_${idCounter++}`;

const IconButton = ({ children, tooltip, onClick, disabled = false }) => (
  <div className="tooltip-container">
    <button className="icon-button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
    <span className="tooltip-text">{tooltip}</span>
  </div>
);

// The TopToolbar component
const TopToolbar = ({
  onRun,
  onSave,
  onLoad,
  onNew,
  onExport,
  isRunning,
  progress,
  onStop,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  workflowName,
  onRename,
  onShowOutput,
  canShowOutput,
  onExecute,
  workflowId,
  isDebugMode,
  onStartDebug,
  onStopDebug,
  onNextStep,
  canStartDebug,
  nodeCount,
  isScheduleWorkflow,
  onManageSchedules,
}) => {
  const { zoomIn, zoomOut, fitView, setViewport } = useReactFlow();
  const navigate = useNavigate();
  const [zoomLevel, setZoomLevel] = useState(1);
  useOnViewportChange({
    onChange: (viewport) => setZoomLevel(viewport.zoom)
  });

  const handleFitView = () => {
    if (nodeCount > 0) {
      fitView({ minZoom: 0.5, maxZoom: 1, duration: 400 });
    } else {
      setViewport({ x: 200, y: 50, zoom: 1 }, { duration: 400 });
    }
  };

  const runButtonText = isScheduleWorkflow ? "Schedule" : "Run";
  const runButtonTooltip = isScheduleWorkflow
    ? `Save and schedule "${workflowName}" to run automatically.`
    : "Save and run the current workflow";

  return (
    <header className="top-toolbar">
      <IconButton tooltip="Back to Home" onClick={() => navigate('/aistudio')}>
        <FaArrowLeft size={18} />
      </IconButton>

      <div className="separator" />
      <WorkflowNameEditor workflowName={workflowName} onRename={onRename} />
      <div className="separator" />
      <div className="icon-group">
        <IconButton tooltip="Undo" onClick={onUndo} disabled={!canUndo}><FaUndo size={18} /></IconButton>
        <IconButton tooltip="Redo" onClick={onRedo} disabled={!canRedo}><FaRedo size={18} /></IconButton>
      </div>
      <div className="separator" />
      <div className="icon-group">
        <IconButton tooltip="Zoom Out" onClick={() => zoomOut()}><FaSearchMinus size={18} /></IconButton>
        <span className="zoom-level">{`${Math.round(zoomLevel * 100)}%`}</span>
        <IconButton tooltip="Zoom In" onClick={() => zoomIn()}><FaSearchPlus size={18} /></IconButton>
        <IconButton tooltip="Fit to Screen" onClick={handleFitView}><FaExpandArrowsAlt size={18} /></IconButton>
      </div>
      <div className="toolbar-right">
        <div className="icon-group">
          <button className="text-button" onClick={onShowOutput} disabled={!canShowOutput} title={!canShowOutput ? "Run a workflow first to see output" : "Show output of the last run"}>
            <FaEye /> Output
          </button>
          <button className="text-button" onClick={onNew}><FaFile /> New</button>
          <button className="text-button" onClick={onSave}><FaRegSave /> Save</button>
          <button className="text-button" onClick={onLoad}><FaFolderOpen /> Load</button>
          <button className="text-button" onClick={onManageSchedules}><FaCalendarAlt /> Schedules</button>
          <button className="text-button" onClick={onExport}><FaFileExport /> Export</button>
        </div>
        {isRunning && (
          <div className="progress-container">
            <ProgressBar progress={progress} />
            <span className="progress-text">{Math.round(progress)}%</span>
          </div>
        )}

        {isDebugMode ? (
          <>
            <button className="text-button next-step-button" onClick={onNextStep}>
              <FaStepForward /> Next Step
            </button>
            <button className="stop-button debug" onClick={onStopDebug}>
              <FaStop /> Stop Debug
            </button>
          </>
        ) : (
          <>
            <button
              className="text-button debug-button"
              onClick={onStartDebug}
              disabled={isRunning || !canStartDebug}
              title={!canStartDebug ? "Workflow is empty, cannot start debug." : "Start step-by-step debugging"}
            >
              <FaBug /> Debug
            </button>
            {isRunning ? (
              <button className="stop-button" onClick={onStop}><FaStop /> Stop</button>
            ) : workflowId ? (


              <button className="run-button" onClick={onExecute} disabled={isScheduleWorkflow} title={isScheduleWorkflow ? "Scheduled workflows cannot be executed on demand." : `Execute the saved version of "${workflowName}"`}>
                <FaPlay /> Execute
              </button>
            ) : (
              <button className="run-button" onClick={onRun} title={runButtonTooltip}>
                <FaPlay /> {runButtonText}
              </button>


            )}
          </>
        )}
      </div>
    </header>
  );
};

const WorkflowEditor = () => {
  const [flowState, setFlowState, undo, redo, canUndo, canRedo, resetFlowState] = useUndoRedo({ nodes: [], edges: [] });
  const { nodes, edges } = flowState;
  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const { logs, addLog } = useLogger();
  const { user } = useAuth();
  const [clipboard, setClipboard] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const isExecutionStopped = useRef(false);
  const [currentWorkflowId, setCurrentWorkflowId] = useState(null);
  const [currentWorkflowName, setCurrentWorkflowName] = useState('AI Workflow Studio');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isNewWorkflowModalOpen, setIsNewWorkflowModalOpen] = useState(false);
  const [isSchedulesModalOpen, setIsSchedulesModalOpen] = useState(false);
  const [savedWorkflows, setSavedWorkflows] = useState([]);
  const [templateWorkflows, setTemplateWorkflows] = useState([]);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [toastInfo, setToastInfo] = useState({ isOpen: false, title: '', message: '', workflowId: null });
  const [lastExecutionInfo, setLastExecutionInfo] = useState({ workflowId: null, executionId: null });
  const [isValidationWarningOpen, setIsValidationWarningOpen] = useState(false);

  const edgeTypes = useMemo(() => ({ default: CustomEdge }), []);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoadingWorkflows, setIsLoadingWorkflows] = useState(false);
  const [workflowError, setWorkflowError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState('date_desc');

  const [isDebugMode, setIsDebugMode] = useState(false);
  // const [debugState, setDebugState] = useState({
  //   debugQueue: [],
  //   payloads: {},
  //   visited: new Set(),
  // });

  const [debugState, setDebugState] = useState({
    debugQueue: [],
    payloads: {},
    visited: new Set(),
  });

  const [lastNodeOutput, setLastNodeOutput] = useState(null);
  const [nodeTestOutputs, setNodeTestOutputs] = useState({});

  const nodeTestOutputsRef = useRef({});

  useEffect(() => {
    nodeTestOutputsRef.current = nodeTestOutputs;
  }, [nodeTestOutputs]);

  const startNode = useMemo(() => nodes.find(n => !edges.some(e => e.target === n.id)), [nodes, edges]);
  const isScheduleWorkflow = useMemo(() => startNode && startNode.type === 'scheduleTriggerNode', [startNode]);

  // --- CORRECTED CODE BLOCK ---
  /**
   * A centralized utility to convert frontend node IDs to the PascalCase format
   * expected by the backend API. This ensures symmetrical conversion for saving and loading.
   */
  const toPascalCase = (str) => {
    if (!str) return '';
    if (str === 'scheduleTriggerNode') return 'ScheduleNode';
    if (str.includes('GuardrailNode')) return 'GuardrailNode';
    if (str === 'chunkingNode') return 'ChunkingNode';
    if (str === 'aiAgentNode') return 'AgentNode';
    if (str === 'upload_node') return 'UploadNode';
    if (str === 'ocrNode') return 'OCRNode';
    if (str === 'vlmNode') return 'VLMNode';
    if (str === 'itiNode') return 'ITINode';
    if (str === 'universalMcpAdapterNode') return 'UniversalMCPAdapterNode';
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  const nodeInfoMap = useMemo(() => {
    const map = new Map();
    nodeCategories.forEach(category => {
      category.items.forEach(item => {
        // Now this works perfectly because the function is defined above
        const apiType = toPascalCase(item.id);
        map.set(apiType, { ...item, category: category.category });
      });
    });
    return map;
  }, []);

  const nodesRef = useRef(nodes);
  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  /**
   * Creates a map from internal React Flow node IDs (e.g., 'dndnode_3')
   * to user-friendly semantic IDs (e.g., 'file_upload_node').
   * This logic is extracted from `generateApiJson` to ensure consistency.
   */
  const getSemanticIdMap = useCallback(() => {
    const idMap = new Map();
    const semanticIds = new Set();
    const nodesInGraph = nodesRef.current; // Use the ref for the most current node list

    const generateIdWithCollisionCheck = (baseId, existingIds) => {
      let finalId = baseId;
      let counter = 2;
      while (existingIds.has(finalId)) {
        finalId = `${baseId}_${counter}`;
        counter++;
      }
      return finalId;
    };

    const guardrailFrontendTypes = ['promptGuardrailNode', 'generationGuardrailNode', 'inputGuardrailNode', 'retrievalGuardrailNode'];
    const allToolNodeTypes = ['apiCallToolNode', 'wikipediaScraperToolNode', 'ocrToolNode', 'mcpToolNode', 'outlookToolNode'];

    nodesInGraph.forEach(node => {
      if (allToolNodeTypes.includes(node.type)) {
        return; // Skip tool nodes as they don't produce direct draggable output
      }

      let baseId;
      const isGuardrail = guardrailFrontendTypes.includes(node.type);

      if (node.type === 'inputNode') {
        baseId = 'input_node';
      } else if (isGuardrail) {
        baseId = "guardrail";
      } else if (node.type === 'chunkingNode') {
        baseId = "chunking";
      } else if (node.type === 'fileIONode') {
        baseId = "file_reader";
      } else if (node.type === 'jupyterExecutorNode') {
        baseId = "nb";
      } else if (node.type === 'upload_node') {
        baseId = 'upload_node';
      } else if (node.type === 'aiAgentNode') {
        baseId = "agent";
      } else {
        baseId = node.type.replace(/([A-Z])/g, "_$1").toLowerCase().replace(/_node$/, '');
      }

      const finalId = generateIdWithCollisionCheck(baseId, semanticIds);
      semanticIds.add(finalId);
      idMap.set(node.id, finalId);
    });

    return idMap;
  }, [nodesRef]); // Dependency ensures it can be recalculated if needed

  /**
   * Intercepts the raw node output, processes it to use a semantic ID,
   * simplifies the data structure, and then updates the state.
   */
  const handleSetNodeOutput = useCallback((output) => {
    if (!output || !output.node_id) {
      setLastNodeOutput(null);
      return;
    }

    const semanticIdMap = getSemanticIdMap();
    const semanticId = semanticIdMap.get(output.node_id) || output.node_id;

    let processedOutputData = output.node_output;

    if (processedOutputData && typeof processedOutputData === 'object' && processedOutputData.hasOwnProperty('data')) {
      processedOutputData = processedOutputData.data;
    }

    if (semanticId.startsWith('upload_node') && processedOutputData && processedOutputData.files && processedOutputData.files.length > 0) {
      const firstSuccess = processedOutputData.files.find(f => f.db_saved && f.file_url);


      if (firstSuccess) {
        processedOutputData = {
          url: firstSuccess.file_url,
          content_id: firstSuccess.content_id,
          file_name: firstSuccess.file_name,
        };
      } else {
        processedOutputData = { error: "No files were uploaded successfully." };
      }
    }

    const newOutput = {
      ...output,
      node_id: semanticId, // Use the new semantic ID
      node_output: processedOutputData, // Use the simplified data
    };

    setLastNodeOutput(newOutput);
  }, [getSemanticIdMap]);

  const nodesWithDebugState = useMemo(() => {
    return nodes.map(node => {
        const newNode = {
            ...node,
            data: {
                ...node.data,
                isDebugMode: isDebugMode,
            }
        };


        if (node.type === 'switchNode') {
            newNode.caseCount = node.data.config?.cases?.length || 0;
        }

        return newNode;
    });
  }, [nodes, isDebugMode]);

  const { workflowId: workflowIdFromUrl } = useParams();
  const loadedWorkflowIdRef = useRef(null);

  const onDeleteEdge = useCallback((edgeIdToDelete) => {
    const edgeToRemove = edges.find(e => e.id === edgeIdToDelete);
    if (edgeToRemove) {
      const sourceNode = nodes.find(n => n.id === edgeToRemove.source);
      const targetNode = nodes.find(n => n.id === edgeToRemove.target);
      if (sourceNode && targetNode) addLog(`Removed connection: ${sourceNode.data.title} → ${targetNode.data.title}`);
    }
    setFlowState(state => ({
      ...state,
      edges: state.edges.filter((edge) => edge.id !== edgeIdToDelete)
    }));
  }, [edges, nodes, setFlowState, addLog]);

  const deleteNode = useCallback((nodeIdToDelete) => {
    const nodeToRemove = nodes.find((n) => n.id === nodeIdToDelete);
    if (nodeToRemove) addLog(`Removed ${nodeToRemove.data.title} node`);
    setFlowState(state => ({
      ...state,
      nodes: state.nodes.filter((node) => node.id !== nodeIdToDelete),
      edges: state.edges.filter((edge) => edge.source !== nodeIdToDelete && edge.target !== nodeIdToDelete),
    }));
  }, [nodes, setFlowState, addLog]);

  // This is the function that resolves references like {{node_id.key}}

  const resolveParameterReferences = (params, outputs) => {
    const resolvedParams = JSON.parse(JSON.stringify(params));

    const getNestedValue = (obj, path) => {
      // CRITICAL FIX: If the path is empty, it means we want the entire object.
      if (!path) return obj;
      if (!obj) return undefined;
      return path.split('.').reduce((acc, part) => acc && acc[part], obj);
    };

    const traverseAndResolve = (currentObject) => {
      for (const key in currentObject) {
        if (!currentObject.hasOwnProperty(key)) continue;

        const value = currentObject[key];

        if (typeof value === 'string') {
          const references = value.match(/{{(.*?)}}/g);
          if (!references) continue;

          if (references.length === 1 && references[0] === value) {
            const path = value.substring(2, value.length - 2).trim();
            const [nodeSemanticId, ...keyParts] = path.split('.');
            const keyPath = keyParts.join('.');
            const outputData = outputs[nodeSemanticId];

            if (outputData !== undefined) {
              currentObject[key] = getNestedValue(outputData, keyPath);
            }
          } else {
            let finalString = value;
            references.forEach(ref => {
              const path = ref.substring(2, ref.length - 2).trim();
              const [nodeSemanticId, ...keyParts] = path.split('.');
              const keyPath = keyParts.join('.');
              const outputData = outputs[nodeSemanticId];

              if (outputData !== undefined) {
                const actualValue = getNestedValue(outputData, keyPath);
                if (actualValue !== undefined && actualValue !== null) {
                  // If the actual value is an object, stringify it for injection
                  const replacement = typeof actualValue === 'object' ? JSON.stringify(actualValue) : String(actualValue);
                  finalString = finalString.replace(ref, replacement);
                }
              }
            });
            currentObject[key] = finalString;
          }
        } else if (typeof value === 'object' && value !== null) {
          traverseAndResolve(value);
        }
      }
    };

    traverseAndResolve(resolvedParams);
    return resolvedParams;
  };


//   const handleRunSingleNode = useCallback(async (nodeId) => {
//     addLog(`API test run started for node: ${nodeId}`, 'info');
//     setLastNodeOutput(null);
//     const node = nodesRef.current.find(n => n.id === nodeId);
//     if (!node) {
//       addLog(`Error: Could not find node with ID ${nodeId} to run.`, 'error');
//       return;
//     }
//     setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'running' } } : n) }), true);

//     try {
//       if (!user || !user.org_id) {
//         throw new Error("Cannot execute node: Organization ID is missing.");
//       }

//       // const nodeTypePascal = toPascalCase(node.type);


//       const semanticIdMap = getSemanticIdMap();
//       const semanticNodeId = semanticIdMap.get(node.id) || 'unknown_node';
      
      
//       let nodeTypeForApi = toPascalCase(node.type);
//       let apiParameters = transformNodeParametersForApi(node, nodesRef.current, edges);

//       // This block mirrors `generateApiJson` to ensure single-node tests behave like full workflow runs.
//       if (node.type === 'inputNode') {
//         // The backend expects the 'InputNode' from the UI to be treated as a 'ChatNode'.
//         nodeTypeForApi = 'ChatNode';
//         // We manually construct the correct parameters payload.
//         apiParameters = {
//           sessionId: node.data.config?.sessionId || `session_test_${Date.now()}`,
//           // The 'text' from the node's data is mapped to 'chatInput'.
//           chatInput: node.data.text || ""
//         };
//       } else if ((node.type === 'textNode') && node.data.text) {
//         // Also handle textNode for consistency, which may not be in config.
//         apiParameters.text = node.data.text;
//       }


//       // 3. Resolve any {{...}} references in the now-correctly-structured parameters
//       const resolvedParameters = resolveParameterReferences(apiParameters, nodeTestOutputsRef.current);
//       addLog(`Executing with transformed & resolved parameters...`, 'info');
//       // --- END OF KEY CHANGE ---

//       // Special handling for file nodes should use the resolved values
//       if (nodeTypePascal === 'UploadNode' && resolvedParameters.file_paths) {
//         resolvedParameters.file_url = resolvedParameters.file_paths[0];
//         delete resolvedParameters.file_paths;
//       }
//       if (nodeTypePascal === "FileIONode" && resolvedParameters.file_paths) {
//         resolvedParameters.file_path = resolvedParameters.file_paths[0];
//         delete resolvedParameters.file_paths;
//       }

//       const response = await apiService.executeNode(user.org_id, semanticNodeId, nodeTypePascal, resolvedParameters);

//       if (response && response.status === 'success' && response.data) {
//         const { node_status, node_output } = response.data;
//         addLog(`Node ${node.data.title} executed with status: ${node_status}.`, 'success');

//         if (node_status === 'success') {
//           setNodeTestOutputs(prevOutputs => {
//             const updatedOutputs = { ...prevOutputs, [semanticNodeId]: node_output };
//             nodeTestOutputsRef.current = updatedOutputs;
//             return updatedOutputs;
//           });
//         }

//         handleSetNodeOutput({
//           node_id: nodeId,
//           node_type: nodeTypeForApi,
//           node_status: node_status,
//           node_output: node_output,
//         });

//         setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: node_status } } : n) }), true);
//       } else {
//         throw new Error(response.message || `API returned status '${response.status}'`);
//       }
//     } catch (error) {
//       const errorMessage = error.message || 'An unknown error occurred during node execution.';
//       addLog(`API Error for ${node.data.title}: ${errorMessage}`, 'error');
//       handleSetNodeOutput({
//         node_id: nodeId,
//         node_type: toPascalCase(node.type),
//         node_status: 'error',
//         node_output: { error: errorMessage }
//       });
//       setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'error' } } : n) }), true);
//     } finally {
//       setTimeout(() => {
//         setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: null } } : n) }), true);
//       }, 5000);
//     }
// }, [addLog, setFlowState, handleSetNodeOutput, toPascalCase, user, getSemanticIdMap, edges, nodeTestOutputs, setNodeTestOutputs]);

  // PASTE THIS ENTIRE FUNCTION to replace the old one in your file.

const handleRunSingleNode = useCallback(async (nodeId) => {
    addLog(`API test run started for node: ${nodeId}`, 'info');
    setLastNodeOutput(null);
    const node = nodesRef.current.find(n => n.id === nodeId);
    if (!node) {
      addLog(`Error: Could not find node with ID ${nodeId} to run.`, 'error');
      return;
    }
    setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'running' } } : n) }), true);

    try {
      if (!user || !user.org_id) {
        throw new Error("Cannot execute node: Organization ID is missing.");
      }

      const semanticIdMap = getSemanticIdMap();
      const semanticNodeId = semanticIdMap.get(node.id) || 'unknown_node';
      
      let nodeTypeForApi = toPascalCase(node.type);
      let apiParameters = transformNodeParametersForApi(node, nodesRef.current, edges);

      // This block mirrors `generateApiJson` to ensure single-node tests behave like full workflow runs.
      if (node.type === 'inputNode') {
        // The backend expects the 'InputNode' from the UI to be treated as a 'ChatNode'.
        nodeTypeForApi = 'ChatNode';
        // We manually construct the correct parameters payload.
        apiParameters = {
          sessionId: node.data.config?.sessionId || `session_test_${Date.now()}`,
          // The 'text' from the node's data is mapped to 'chatInput'.
          chatInput: node.data.text || ""
        };
      } else if ((node.type === 'textNode') && node.data.text) {
        // Also handle textNode for consistency, which may not be in config.
        apiParameters.text = node.data.text;
      }

      // Resolve any {{...}} references in the now-correctly-structured parameters
      const resolvedParameters = resolveParameterReferences(apiParameters, nodeTestOutputsRef.current);
      addLog(`Executing with transformed & resolved parameters...`, 'info');

      // [FIXED] Use the new `nodeTypeForApi` variable here
      if (nodeTypeForApi === 'UploadNode' && resolvedParameters.file_paths) { 
        resolvedParameters.file_url = resolvedParameters.file_paths[0];
        delete resolvedParameters.file_paths;
      }
      // [FIXED] Use the new `nodeTypeForApi` variable here
      if (nodeTypeForApi === "FileIONode" && resolvedParameters.file_paths) {
        resolvedParameters.file_path = resolvedParameters.file_paths[0];
        delete resolvedParameters.file_paths;
      }

      // [FIXED] Use the corrected `nodeTypeForApi` variable for the API call
      const response = await apiService.executeNode(user.org_id, semanticNodeId, nodeTypeForApi, resolvedParameters);

      if (response && response.status === 'success' && response.data) {
        const { node_status, node_output } = response.data;
        addLog(`Node ${node.data.title} executed with status: ${node_status}.`, 'success');

        if (node_status === 'success') {
          setNodeTestOutputs(prevOutputs => {
            const updatedOutputs = { ...prevOutputs, [semanticNodeId]: node_output };
            nodeTestOutputsRef.current = updatedOutputs;
            return updatedOutputs;
          });
        }

        handleSetNodeOutput({
          node_id: nodeId,
          node_type: nodeTypeForApi,
          node_status: node_status,
          node_output: node_output,
        });

        setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: node_status } } : n) }), true);
      } else {
        throw new Error(response.message || `API returned status '${response.status}'`);
      }
    } catch (error) {
      const errorMessage = error.message || 'An unknown error occurred during node execution.';
      addLog(`API Error for ${node.data.title}: ${errorMessage}`, 'error');
      handleSetNodeOutput({
        node_id: nodeId,
        node_type: toPascalCase(node.type),
        node_status: 'error',
        node_output: { error: errorMessage }
      });
      setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'error' } } : n) }), true);
    } finally {
      setTimeout(() => {
        setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: null } } : n) }), true);
      }, 5000);
    }
}, [addLog, setFlowState, handleSetNodeOutput, toPascalCase, user, getSemanticIdMap, edges, nodeTestOutputs, setNodeTestOutputs]);


  const performLoadWorkflow = useCallback(async (idToLoad) => {
    addLog(`Loading workflow ID: ${idToLoad}...`, 'info');
    try {
      const response = await apiService.getWorkflow(idToLoad);
      const workflowData = response?.data;
      const workflowJson = workflowData?.workflow_json;

      if (!workflowData || !workflowJson || !workflowJson.nodes || !workflowJson.connections) {
        throw new Error('Invalid workflow data received from the server.');
      }

      const backendNodes = workflowJson.nodes;
      const backendConnections = workflowJson.connections;
      const reconstructedNodes = [];
      const idMap = new Map();

      backendNodes.forEach((node, index) => {
        let frontendNodeType;
        let nodeParams = node.parameters || {};

        if (node.type === 'GuardrailNode') {
          switch (nodeParams.subtype) {
            case 'prompt': frontendNodeType = 'promptGuardrailNode'; break;
            case 'generation': frontendNodeType = 'generationGuardrailNode'; break;
            case 'input': frontendNodeType = 'inputGuardrailNode'; break;
            case 'retrieval': frontendNodeType = 'retrievalGuardrailNode'; break;
            default: frontendNodeType = 'inputGuardrailNode';
          }
        } else {
          const nodeInfo = nodeInfoMap.get(node.type);
          if (!nodeInfo) {
            console.warn(`Skipping unknown or unmapped node type: ${node.type}`);
            return;
          }
          frontendNodeType = nodeInfo.id;
        }

        if (frontendNodeType === 'upload_node' && nodeParams.file_url) {
          nodeParams.file_url = [nodeParams.file_url];
          delete nodeParams.file_url;
        }
        if (frontendNodeType === 'fileIONode' && nodeParams.file_path) {
          nodeParams.file_paths = Array.isArray(nodeParams.file_path) ? nodeParams.file_path : [nodeParams.file_path];
          delete nodeParams.file_path;
        }
      // ... inside performLoadWorkflow -> backendNodes.forEach
if (frontendNodeType === 'aiAgentNode' && nodeParams.llm_params) {
    // First, handle the transformations from the saved format
    if (nodeParams.llm_params.model_name) {
      nodeParams.llm_params.model = nodeParams.llm_params.model_name;
      delete nodeParams.llm_params.model_name;
    }
    if (nodeParams.semantiq_params) {
      nodeParams.llm_params.params = { ...nodeParams.semantiq_params };
      delete nodeParams.semantiq_params;
    }

    // NOW, safely check for and add default params if they are missing.
    // This code is now correctly inside the agent node check.
    if (!nodeParams.llm_params.params) {
      const memoryType = nodeParams.llm_params.memory_type || 'semantiq';
      if (memoryType === 'semantiq') {
        nodeParams.llm_params.params = {
          uri: "http://43.204.160.77:19530",
          collection_name: "document_store",
          mode: "query"
        };
      } else {
        nodeParams.llm_params.params = {};
      }
    }
  }


        let fullNodeInfo = null;
        let categoryName = '';
        for (const category of nodeCategories) {
          const foundItem = category.items.find((item) => item.id === frontendNodeType);
          if (foundItem) {
            fullNodeInfo = foundItem;
            categoryName = category.category;
            break;
          }
        }
        if (!fullNodeInfo) {
          console.warn(`Could not find frontend definition for type: ${frontendNodeType}`);
          return;
        }

        const newId = getNewNodeId();
        idMap.set(node.id, newId);
        const iconData = iconMap[categoryName] || iconMap['Default'];
        const position = node.position || { x: 250, y: index * 120 };
        const newNodeData = {
          title: fullNodeInfo.title,
          subtitle: fullNodeInfo.subtitle,
          icon: iconData.icon,
          color: iconData.color,
          onDelete: deleteNode,
          onRunNode: handleRunSingleNode,
          category: categoryName,
          //config: nodeParams,
        };
        if ((frontendNodeType === 'textNode' || frontendNodeType === 'inputNode') && node.parameters.text) {
          newNodeData.text = node.parameters.text;
        }
        reconstructedNodes.push({
          id: newId, type: frontendNodeType, position, data: newNodeData,
        });
      });

      const reconstructedEdges = [];
      Object.entries(backendConnections).forEach(([sourceId, targets]) => {
        const frontendSourceId = idMap.get(sourceId);
        if (!frontendSourceId) return;

        targets.forEach(target => { // target is now an object like { node: '...', handle: '...' }
          const frontendTargetId = idMap.get(target.node);
          if (!frontendTargetId) return;

          // Create the base edge
          const newEdge = {
            id: `reactflow__edge-${frontendSourceId}-${frontendTargetId}-${target.handle || 'default'}`,
            source: frontendSourceId,
            target: frontendTargetId,
            data: { onDeleteEdge },
            markerEnd: { type: 'arrowclosed' },
          };

          // If a handle was saved, add it to the edge object
          if (target.handle) {
            newEdge.sourceHandle = target.handle;
          }

          reconstructedEdges.push(newEdge);
        });
      });

      resetFlowState({ nodes: reconstructedNodes, edges: reconstructedEdges });
      setCurrentWorkflowId(idToLoad);
      const wfFromList = savedWorkflows.find(w => w.workflow_id === idToLoad);
      const workflowName = workflowData?.workflow_name || wfFromList?.workflow_name || 'Loaded Workflow';
      setCurrentWorkflowName(workflowName);
      setIsModalOpen(false);
      setLastExecutionInfo({ workflowId: null, executionId: null });
      addLog('Workflow loaded successfully.', 'success');

      if (reactFlowInstance && reconstructedNodes.length > 0) {
        setTimeout(() => {
          const nodesBounds = getRectOfNodes(reconstructedNodes);
          const centerX = nodesBounds.x + nodesBounds.width / 2;
          const centerY = nodesBounds.y + nodesBounds.height / 2;
          reactFlowInstance.setCenter(centerX, centerY, { zoom: 1, duration: 400 });
        }, 100);
      }

    } catch (error) {
      addLog(`Error loading workflow: ${error.message}`, 'error');
      console.error(error);
    }
  }, [addLog, nodeInfoMap, savedWorkflows, reactFlowInstance, resetFlowState, deleteNode, handleRunSingleNode, onDeleteEdge]);

  useEffect(() => {
    const loadWf = performLoadWorkflow;
    if (workflowIdFromUrl && workflowIdFromUrl !== 'new' && loadedWorkflowIdRef.current !== workflowIdFromUrl) {
      loadedWorkflowIdRef.current = workflowIdFromUrl;
      loadWf(workflowIdFromUrl);
    }
  }, [workflowIdFromUrl, performLoadWorkflow]);


  useEffect(() => {
    if (reactFlowInstance) {
      reactFlowInstance.setViewport({ x: 200, y: 50, zoom: 1 });
    }
  }, [reactFlowInstance]);

  const defaultConfig = useMemo(() => ({
    aiAgentToolNode: {
      config: {
        agent_name: "ai_wrapper",
        description: "A sub-agent that performs a specialized task.",
        llm_params: {
          llm_provider: "byteplus",
          model: "skylark-pro",
          api_key: "",
          max_tokens: 1024,
          temperature: 0.7,
          memory_type: "working",
          memory_category: "simple",
          params: {}
        }
      }
    },
    textNode: { text: '' },
    inputNode: { text: '' },
    outputNode: {},
    openAiGptNode: { config: { apiKey: '', model: 'gpt-3.5-turbo', systemPrompt: 'You are a helpful assistant.', temperature: 0.7, maxTokens: 150, prompt: "What is the capital of France?" } },
    bytePlusNode: { config: { api_key: '', model: 'skylark-pro' } },
    groqNode: { config: { api_key: '', model: 'llama-3.1-70b-versatile', input_text: '<stored_text>', max_tokens: 256, temperature: 0.5 } },
    apiNode: { config: { url: 'https://jsonplaceholder.typicode.com/posts/1', method: 'GET', headers: { 'Content-Type': 'application/json' }, params: { 'userId': 1 }, payload: {} } },
    fileIONode: { config: { file_paths: [] } },
    upload_node: { config: { file_paths: [] } },
    toxicityValidatorNode: { config: {} },
    milvusNode: { config: { uri: 'http://http://43.204.160.77', collection_name: 'document_store', mode: 'store', source_name: 'file_input' } },
    ifElseNode: { config: { combinator: 'AND', conditions: [{ input: '', operator: 'contains', value: '' }] } },
    switchNode: { config: { cases: [{ value1: '', operator: 'equals', value2: '', type: 'string' }], default_case: 'default' } },    matchNode: { config: { match_fn: 'MatchNode.classify_text', default: 'Unknown', input_data: '<stored_text-milvus_node_output>' } },
    matchNode: { config: { match_fn: 'MatchNode.classify_text', default: 'Unknown', input_data: '<stored_text-milvus_node_output>' } },
    policyEnforcementNode: { config: { input_data: '<stored_text>', required_policies: ['KYC', 'Data Protection', 'Audit'] } },
    filterNode: { config: { input_data: '<stored_text>', mask_patterns: ['\\d{10}'], whitelist_keywords: ['KYC', 'Data Protection'] } },
    webhookTriggerNode: { config: { method: 'POST', content_type: 'application/json', endpoint_url: '/my-webhook' } },
    scheduleTriggerNode: { config: { schedule_type: 'daily', trigger_times: [{ hour: 9, minute: 0, second: 0 }], timezone: 'Asia/Kolkata', max_runs: 1, weekday: null, month_day: null } },
    promptValidatorNode: { config: { user_prompt: 'what is the information is about?' } },
    promptGuardrailNode: { config: { mode: 'prompt', subtype: 'prompt' } },
    generationGuardrailNode: { config: { mode: 'prompt', subtype: 'generation' } },
    inputGuardrailNode: { config: { mode: 'text', subtype: 'input', guardrail_id: '', guardrail_name: '' } },
    retrievalGuardrailNode: { config: { mode: 'text', subtype: 'retrieval' } },
    chunkingNode: { config: { chunk_size: 1000 } },
    delayNode: { config: { delay_seconds: 2 } },
    qdrantNode: { config: { host: 'localhost', port: 6333, collection_name: 'test_collection' } },
    itiNode: { config: { api_key: '', model: 'seedream-4-0-250828', api_endpoint: 'https://ark.ap-southeast.bytepluses.com/api/v3/images/generations', prompt: "Add a futuristic element to the image.", file_url: "" } },
    vlmNode: { config: { api_key: '', model: 'skylark-vision-250515', api_endpoint: 'https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions', prompt: 'Describe the image.', file_url: '' } },
    ocrNode: { config: { api_key: '', model: 'meta-llama/llama-4-scout-17b-16e-instruct', image_input: '' } },
    textToSpeechNode: { config: {} },
    speechToTextNode: { config: { api_key: '', model: 'whisper-large-v3', file_url: '' } },
    pineconeNode: { config: { api_key: '', environment: 'us-west1-gcp', index_name: 'test_index', mode: 'upsert', vectors: [{ id: 'vec1', values: [0.1, 0.2, 0.3], metadata: { source: 'doc1' } }], top_k: 10, query_vector: [0.1, 0.2, 0.3], filter: { category: 'finance' } } },
    weaviateNode: { config: { host: 'http://localhost:8080', index_name: 'test_index', mode: 'store', file_content: '<file_result>', chunk_size: 5000, embedding_vector: [0.1, 0.2, 0.3], top_k: 10, filters: { path: ['category'], operator: 'Equal', valueString: 'finance' } } },
    openAiEmbeddingNode: { config: { api_key: '', model: 'text-embedding-ada-002' } },
    bytePlusEmbeddingNode: { config: { api_key: '', model: 'some-byteplus-model' } },
    embeddingNode: { config: { model_name: 'all-MiniLM-L6-v2' } },
    MySQLNode: { config: { operation: 'fetch', host: '43.204.160.77', port: '3306', user: 'root', password: '', database: 'test_db', table_name: 'financial_diagnostic_submissions', columns: ['*'], where_clause: '', order_by: 'id', limit: 10 } },
    pgSqlNode: { config: { host: 'localhost', user: 'postgres', password: '', database: 'test_db', operation: 'insert', query: 'INSERT INTO users (name, age) VALUES (%s, %s)', values: ['Alice', 30], commit: true } },
    mongoDbNode: { config: { host: 'localhost', port: 27017, database: 'test_db', collection: 'users', operation: 'insert', document: { name: 'Bob', age: 25, department: 'Marketing' }, query: { age: { $gt: 20 } }, update: { $set: { department: 'Sales' } }, limit: 10 } },
    supabaseNode: { config: { url: "https://czhcucyvicrnqsdhrdcu.supabase.co", anon_key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN6aGN1Y3l2aWNybnFzZGhyZGN1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgyNzg3MTEsImV4cCI6MjA3Mzg1NDcxMX0.lHexF-fqfdfjm9e2oF0ranilhnyjHzXc-2jIWXA_PxE", table_name: "financial_diagnostic_submissions", order_by: "created_at", columns: ['*'] } },
    FinancialReportNode: { config: { title: "Reliance Q2 Financial Risk Report", metadata: { "Prepared For": "Estrel ai", "Report Date": "September 18, 2025", "Generated By": "LLM Output" } } },
    aiAgentNode: {
      config: {
        agent_name: "",
        description: "An agent that can perform tasks using tools and memory.",
        source_type: "manual",
        prompt_message: "You are a helpful assistant. Use your tools to answer the user's request.",
        chatInput: "",
        input_data: "",
        session_id: "<input_node.sessionId>",
        llm_params: {
          llm_provider: "groq",
          model: "skylark-pro",
          api_key: "",
          max_tokens: 1024,
          temperature: 0.7,
          memory_type: "working",
          memory_category: "simple",
          params: {                           
          uri: "http://43.204.160.77:19530",
          collection_name: "document_store",
          mode: "query"
        }

        }
      }
    },
    apiCallToolNode: {
      config: {
        url: "https://api.example.com/posts",
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer YOUR_TOKEN" },
        body: { "title": "New Post", "content": "Post content here", "userId": 1 }
      }
    },
    wikipediaScraperToolNode: {
      config: {
        url: "https://en.wikipedia.org/wiki/Python_(programming_language)",
        num_words: 200
      }
    },
    ocrToolNode: {
      config: {
        image_input: "https://example.com/document.jpg",
        api_key: "gsk_your_groq_api_key",
        model: "meta-llama/llama-4-scout-17b-16e-instruct"
      }
    },
    mcpToolNode: {
      config: {
        mcp_name: "database_mcp",
        connection: {
          transport: "http",
          url: "https://db-mcp.example.com",
          tool_name: "query_database",
          tool_input: { "query": "SELECT * FROM users WHERE active = true", "limit": 10 },
          timeout: 60,
          tls: { "verify": true }
        },
        auth: { "auth_type": "basic", "username": "admin", "reference": "password123" }
      }
    },
    outlookToolNode: {
      config: {
        integration_id: "",
        operation: "fetch_emails",
        // Fields for fetch_emails
        folder: "inbox",
        filters: { unread: true },
        limit: 10,
        // Fields for send_email
        to: [],
        cc: [],
        bcc: [],
        subject: "",
        body: "",
        attachments: [],
      }
    },
    outlookNode: {
      config: {
        integration_id: "",
        operation: "fetch_emails",
        // Fields for fetch_emails
        folder: "inbox",
        filters: { unread: true },
        limit: 10,
        // Fields for send_email
        to: [],
        cc: [],
        bcc: [],
        subject: "",
        body: "",
        attachments: [],
        variables: {},
      }
    },
    jupyterExecutorNode: {
      config: {
        notebook_url: "",
        kernel_name: "python3",
        timeout: 600,
        jupyter_token: ""
      }
    },
    gmailNode: { // ADD THIS ENTIRE BLOCK
    config: {
      integration_id: "",
      operation: "fetch_emails",
      filters: { unread: true, label: "INBOX" },
      limit: 10,
    }
   },
    universalMcpAdapterNode: {
      config: {
        mcp_name: "Korea Weather MCP",
        tool_name: "tool_get_nearest_station_post",
        description: "",
        parameters: {
          latitude: 37.5665,
          longitude: 126.9783
        }
      }
    },
  }), []);

  const resetAllNodeStatuses = useCallback(() => {
    setFlowState(s => ({
      ...s,
      nodes: s.nodes.map(n => ({
        ...n,
        data: { ...n.data, status: null }
      }))
    }), true);
  }, [setFlowState]);


  const onNodesChange = useCallback((changes) => {
    setFlowState(state => ({ ...state, nodes: applyNodeChanges(changes, state.nodes) }));
  }, [setFlowState]);

  const onEdgesChange = useCallback((changes) => {
    setFlowState(state => ({ ...state, edges: applyEdgeChanges(changes, state.edges) }));
  }, [setFlowState]);

  const updateNodeData = (nodeId, newData) => {
    setFlowState(state => {
        const newNodes = state.nodes.map((node) => {
            if (node.id === nodeId) {
                // Create a completely new node object to ensure re-render
                const updatedNode = { 
                    ...node, 
                    data: { ...node.data, ...newData } 
                };

                // If it's a switch node, we also update the caseCount property
                // This is the key to forcing the canvas node to update its handles
                if (updatedNode.type === 'switchNode' && newData.config?.cases) {
                    updatedNode.caseCount = newData.config.cases.length;
                }
                
                return updatedNode;
            }
            return node;
        });

        return {
            ...state,
            nodes: newNodes,
        };
    }, true);
  };

  const onConnect = useCallback((params) => {
    const newEdge = { ...params, data: { onDeleteEdge }, markerEnd: { type: 'arrowclosed' } };
    setFlowState(state => ({ ...state, edges: addEdge(newEdge, state.edges) }));
    const sourceNode = nodes.find((n) => n.id === params.source);
    const targetNode = nodes.find((n) => n.id === params.target);
    if (sourceNode && targetNode) addLog(`Connection added: ${sourceNode.data.title} → ${targetNode.data.title}`);
  }, [nodes, setFlowState, addLog, onDeleteEdge]);


  const handleAddCase = useCallback((nodeId) => {
    setFlowState(state => {
        const newNodes = state.nodes.map(node => {
            if (node.id === nodeId && node.type === 'switchNode') {
                const currentCases = node.data.config?.cases || [];
                const newCase = { value1: '', operator: 'equals', value2: '', type: 'string' };
                const newConfig = { ...node.data.config, cases: [...currentCases, newCase] };

                // Return a completely new node object to trigger re-render
                return {
                    ...node,
                    data: {
                        ...node.data,
                        config: newConfig
                    }
                };
            }
            return node;
        });
        return { ...state, nodes: newNodes };
    });
  }, [setFlowState]);

   const onDrop = useCallback((event) => {
    event.preventDefault();
    if (!reactFlowInstance) return;

    // Get the type of node being dropped from the data transfer object
    const type = event.dataTransfer.getData('application/reactflow-type');

    // If the type is invalid or missing, do nothing
    if (typeof type === 'undefined' || !type) {
      return;
    }

    // --- Find default information for the new node ---
    let nodeInfo = null;
    let categoryName = '';
    // Loop through all categories to find the matching node item
    for (const category of nodeCategories) {
      const foundItem = category.items.find((item) => item.id === type);
      if (foundItem) {
        nodeInfo = foundItem; // Store the found item's details (id, title, subtitle)
        categoryName = category.category; // Store the category name for icon/color lookup
        break; // Stop searching once found
      }
    }

    // If no matching node information was found in our configuration, do nothing
    if (!nodeInfo) {
      return;
    }

    // --- Calculate the position of the new node on the canvas ---
    const position = reactFlowInstance.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });
    
    // --- THIS IS THE CORRECTED LOGIC ---
    const newNodeId = getNewNodeId(); // Generate ID once and store it

    // --- Prepare the 'data' object for the new node ---
    const newNodeData = {
      title: nodeInfo.title,
      subtitle: nodeInfo.subtitle,
      icon: iconMap[categoryName]?.icon || iconMap['Default'].icon,
      color: iconMap[categoryName]?.color || iconMap['Default'].color,
      onDelete: deleteNode,
      onRunNode: handleRunSingleNode,
      category: categoryName,
    };
    
    // If it's a switch node, add the specific handler for the '+' button
    if (type === 'switchNode') {
        newNodeData.onAddCase = () => handleAddCase(newNodeId);
    }
    
    Object.assign(newNodeData, defaultConfig[type] || {});

    // Create the final new node object
    const newNode = {
      id: newNodeId, // Use the pre-generated ID
      type,
      position,
      data: newNodeData,
    };

    // --- Update the application's state with the new node ---
    setFlowState(currentState => {
      if (newNode.type === 'ReportNode') {
        const idExists = currentState.nodes.some(node => node.id === 'report_generator');
        if (idExists) {
          alert("Error: A 'File Creation Node 2' already exists. Only one is allowed per workflow due to backend requirements.");
          return currentState;
        }
      }

      // If there is no ID conflict, proceed with adding the new node.
      // Return a new state object with the new node concatenated to the existing nodes array.
      return {
        ...currentState,
        nodes: currentState.nodes.concat(newNode)
      };
    });

    addLog(`Added ${nodeInfo.title} node`);

  }, [reactFlowInstance, setFlowState, deleteNode, addLog, defaultConfig, handleRunSingleNode, handleAddCase]);


  const onNodeClick = useCallback((event, node) => {
    setSelectedNode(node);
    setFlowState(state => ({ ...state, edges: state.edges.map(e => ({ ...e, selected: false })) }), true);
  }, [setFlowState]);

  const onEdgeClick = useCallback((event, edge) => {
    setSelectedNode(null);
    setFlowState(state => ({ ...state, edges: state.edges.map(e => ({ ...e, selected: e.id === edge.id })) }), true);
  }, [setFlowState]);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
    setFlowState(state => ({ ...state, edges: state.edges.map(e => ({ ...e, selected: false })) }), true);
  }, [setFlowState]);









  const handleNodePreview = useCallback((nodeType) => {
    let nodeInfo = null;
    let categoryName = '';
    for (const category of nodeCategories) {
      const foundItem = category.items.find((item) => item.id === nodeType);
      if (foundItem) {
        nodeInfo = foundItem;
        categoryName = category.category;
        break;
      }
    }
    if (!nodeInfo) return;

    const tempNodeData = {
      title: nodeInfo.title,
      subtitle: nodeInfo.subtitle,
      icon: iconMap[categoryName]?.icon || iconMap['Default'].icon,
      color: iconMap[categoryName]?.color || iconMap['Default'].color,
      category: categoryName,
    };

    Object.assign(tempNodeData, defaultConfig[nodeType] || {});

    const tempNode = { id: `preview_${nodeType}`, type: nodeType, data: tempNodeData, };
    setSelectedNode(tempNode);
  }, [defaultConfig]);

  const handleRenameWorkflow = (newName) => {
    setCurrentWorkflowName(newName);
    addLog(`Workflow renamed locally to "${newName}". Don't forget to save.`, 'info');
  };

  const handleCloseToast = () => {
    setToastInfo(prev => ({ ...prev, isOpen: false }));
  };

  const handleLoadWorkflow = useCallback(async (workflowId) => {
    if (nodes.length > 0 && !window.confirm('Loading a new workflow will replace your current canvas. Are you sure?')) {
      return;
    }
    await performLoadWorkflow(workflowId);
    setIsModalOpen(false);
    setIsNewWorkflowModalOpen(false);
  }, [nodes.length, performLoadWorkflow]);




  const validateWorkflow = useCallback(() => {
    if (nodes.length === 0) {
      addLog('Cannot process an empty workflow.', 'warning');
      return false;
    }

    const allToolNodeTypes = [
      'apiCallToolNode',
      'wikipediaScraperToolNode',
      'ocrToolNode',
      'mcpToolNode',
      'universalMcpAdapterNode',
      'outlookToolNode',
      'aiAgentToolNode'
    ];

    const potentialStartNodes = nodes.filter(n => !edges.some(e => e.target === n.id));

    if (potentialStartNodes.length === 0 && nodes.length > 0) {
      addLog('Validation Error: Your workflow has a circular connection and no starting point.', 'error');
      setIsValidationWarningOpen(true);
      return false;
    }

    const mainStartNodes = potentialStartNodes.filter(n => !allToolNodeTypes.includes(n.type));

    if (mainStartNodes.length > 1) {
      addLog(`Validation Error: Multiple starting points found (${mainStartNodes.map(n => `"${n.data.title}"`).join(', ')}). Please connect all nodes into a single flow.`, 'error');
      setIsValidationWarningOpen(true);
      return false;
    }

    if (mainStartNodes.length === 0 && nodes.length > 0) {
      addLog('Validation Error: Could not determine the main workflow starting point. Please add a trigger or input node.', 'error');
      setIsValidationWarningOpen(true);
      return false;
    }

    const mainStartNode = mainStartNodes[0];
    const visited = new Set();
    const queue = [mainStartNode.id];
    visited.add(mainStartNode.id);

    // --- START: NEW RECURSIVE LOGIC ---
    // Helper function to find all connected tools, including nested ones.
    const visitToolsRecursive = (agentNodeId) => {
      // Find all tools connected TO this agent/sub-agent
      edges
        .filter(edge => edge.target === agentNodeId)
        .forEach(edge => {
          const toolNode = nodes.find(n => n.id === edge.source);

          // If the connected node is a tool and we haven't seen it yet...
          if (toolNode && allToolNodeTypes.includes(toolNode.type) && !visited.has(toolNode.id)) {
            // ...mark it as visited.
            visited.add(toolNode.id);

            // If this tool is ALSO a sub-agent, recurse to find its tools.
            if (toolNode.type === 'aiAgentToolNode') {
              visitToolsRecursive(toolNode.id);
            }
          }
        });
    };
    // --- END: NEW RECURSIVE LOGIC ---

    while (queue.length > 0) {
      const nodeId = queue.shift();
      const currentNode = nodes.find(n => n.id === nodeId);

      // Main forward traversal (following the flow of execution)
      edges.filter(e => e.source === nodeId).forEach(edge => {
        if (!visited.has(edge.target)) {
          visited.add(edge.target);
          queue.push(edge.target);
        }
      });

      // If the current node is any kind of agent...
      if (currentNode && (currentNode.type === 'aiAgentNode' || currentNode.type === 'aiAgentToolNode')) {
        // ...find all of its tools recursively.
        visitToolsRecursive(currentNode.id);
      }
    }

    if (visited.size < nodes.length) {
      const unvisitedNodes = nodes.filter(n => !visited.has(n.id));
      const unvisitedTitles = unvisitedNodes.map(n => `"${n.data.title}"`).join(', ');
      addLog(`Validation Error: The following nodes are not connected to the main workflow: ${unvisitedTitles}.`, 'error');
      setIsValidationWarningOpen(true);
      return false;
    }

    return true;
  }, [nodes, edges, addLog]);







  const generateSemanticId = (node, existingIds) => { const baseId = node.type.replace(/([A-Z])/g, "_$1").toLowerCase(); let finalId = baseId; let counter = 2; while (existingIds.has(finalId)) { finalId = `${baseId}_${counter}`; counter++; } return finalId; };
  // const generateApiJson = () => {
    const idMap = new Map();
    const semanticIds = new Set();
    const nonConfigurableNodeTypes = ['toxicityValidatorNode', 'policyEnforcementNode', 'outputNode'];
    const guardrailFrontendTypes = ['promptGuardrailNode', 'generationGuardrailNode', 'inputGuardrailNode', 'retrievalGuardrailNode'];

const toolNodeMapping = {
  apiCallToolNode: 'api_call',
  wikipediaScraperToolNode: 'wikipedia_scraper',
  ocrToolNode: 'ocr_tool',
  mcpToolNode: 'mcp_tool',
  universalMcpAdapterNode: 'mcp_tool',
  outlookToolNode: 'outlook_email_tool',
  vlmNode: 'vlm_tool',
};
const allToolNodeTypes = Object.keys(toolNodeMapping);
allToolNodeTypes.push('aiAgentToolNode');
  const buildToolObject = (toolNode, allNodes, allEdges) => {
      const config = toolNode.data.config || {};

      if (toolNode.type === 'aiAgentToolNode') {
        // Use a deep copy to avoid modifying the original node config
        const subAgentLLMParams = JSON.parse(JSON.stringify(config.llm_params || {}));

        // Find tools connected to THIS sub-agent (recursive call)
        const subAgentTools = allEdges
          .filter(edge => edge.target === toolNode.id)
          .flatMap(edge => { // <-- CHANGED .map to .flatMap
            const subToolNode = allNodes.find(n => n.id === edge.source);
            if (subToolNode && allToolNodeTypes.includes(subToolNode.type)) {
              // buildToolObject can return a single object or an array of objects.
              // flatMap will handle both cases correctly.
              return buildToolObject(subToolNode, allNodes, allEdges);
            }
            return []; // Return an empty array to be flattened away
          });

        subAgentLLMParams.model_name = subAgentLLMParams.model;
        delete subAgentLLMParams.model;

        // 2. Handle memory parameters, converting 'params' to 'semantiq_params'
        const memoryType = subAgentLLMParams.memory_type;
        const memoryParams = subAgentLLMParams.params || {};

        if (memoryType === 'semantiq') {
          subAgentLLMParams.semantiq_params = { ...memoryParams };
        } else if (memoryType === 'episodic_memory') {
          subAgentLLMParams.semantiq_params = {
            "uri": "http://43.204.160.77:19530",
            "collection_name": "document_store",
            "mode": "query"
          };
        }
        delete subAgentLLMParams.params;

        // 3. Add the recursively found tools
        subAgentLLMParams.available_tools = subAgentTools;
        // --- END: APPLY MISSING TRANSFORMATIONS ---

        return {
          tool_name: 'ai_wrapper',
          description: config.description || 'A sub-agent that can perform a task.',
          parameters: {
            agent_name: config.agent_name || 'sub_agent',
            // Use the fully transformed llm_params object
            llm_params: subAgentLLMParams,
          },
        };
      } else if (toolNode.type === 'universalMcpAdapterNode') {
        // Special handling for MCP Adapter which can represent multiple tools
        const mcpGroups = {
          [config.mcp_id || config.mcp_name]: {
            mcp_id: config.mcp_id || "",
            mcp_name: config.mcp_name || "",
            tool_name: config.tool_name || [],
            description: config.description || toolNode.data.subtitle,
            parameters: config.parameters || {},
          }
        };
        return Object.values(mcpGroups);
      } else {
        // Handle all other simple tools
        let toolObject;
        if (toolNode.type === 'mcpToolNode') {
          toolObject = { /* existing mcpToolNode logic */ };
        } else {
          toolObject = {
            tool_name: toolNodeMapping[toolNode.type],
            tool_params: config,
          };
        }
        return toolObject;
      }
    };

const transformNodeParametersForApi = (node, allNodes, allEdges) => {
  // Start with a deep copy to avoid modifying the original node data
  let parameters = JSON.parse(JSON.stringify(node.data.config || {}));

  if (node.type === 'aiAgentNode') {
    delete parameters.tools;

    // This block is almost identical to the one in generateApiJson
    if (parameters.llm_params) {
      if (parameters.session_id) {
        parameters.llm_params.session_id = parameters.session_id;
      }
      
      // Rebuild the tools specifically for this node
      const agentTools = allEdges
        .filter(edge => edge.target === node.id)
        .flatMap(edge => {
          const sourceNode = allNodes.find(n => n.id === edge.source);
          if (sourceNode && (Object.keys(toolNodeMapping).includes(sourceNode.type) || sourceNode.type === 'aiAgentToolNode')) {
             return buildToolObject(sourceNode, allNodes, allEdges);
          }
          return [];
        });

      parameters.llm_params.available_tools = agentTools;
      parameters.llm_params.model_name = parameters.llm_params.model;
      delete parameters.llm_params.model;

      const memoryType = parameters.llm_params.memory_type || 'semantiq';
      const memoryParams = parameters.llm_params.params || {};

      if (memoryType === 'semantiq') {
        parameters.llm_params.semantiq_params = {
          uri: memoryParams.uri || "http://43.204.160.77:19530",
          collection_name: memoryParams.collection_name || "document_store",
          mode: memoryParams.mode || "query"
        };
      } else if (memoryType === 'episodic_memory') {
        parameters.llm_params.semantiq_params = {
          "uri": "http://43.204.160.77:19530",
          "collection_name": "document_store",
          "mode": "query"
        };
      }
      delete parameters.llm_params.params;
    }

    // Handle source type logic
    switch (parameters.source_type) {
        case 'manual':
            delete parameters.chatInput;
            delete parameters.input_data;
            break;
        // ... other cases
        default:
            delete parameters.chatInput;
            delete parameters.input_data;
            break;
    }

    // *** THE CRUCIAL FLATTENING STEP ***
    if (parameters.llm_params) {
        const llmParamsContent = parameters.llm_params;
        delete parameters.llm_params;
        parameters = { ...parameters, ...llmParamsContent };
    }
  }
  // Return the transformed parameters
  return parameters;
};

  const generateApiJson = () => {
    const idMap = new Map();
    const semanticIds = new Set();
    const nonConfigurableNodeTypes = ['toxicityValidatorNode', 'policyEnforcementNode', 'outputNode'];
    const guardrailFrontendTypes = ['promptGuardrailNode', 'generationGuardrailNode', 'inputGuardrailNode', 'retrievalGuardrailNode'];

    const toolNodeMapping = {
      apiCallToolNode: 'api_call',
      wikipediaScraperToolNode: 'wikipedia_scraper',
      ocrToolNode: 'ocr_tool',
      mcpToolNode: 'mcp_tool',
      universalMcpAdapterNode: 'mcp_tool', // This now correctly maps to mcp_tool
      outlookToolNode: 'outlook_email_tool',
      vlmNode: 'vlm_tool', // ADD THIS LINE
    };
    const allToolNodeTypes = Object.keys(toolNodeMapping);
    allToolNodeTypes.push('aiAgentToolNode'); // <-- ADD THIS LINE

    // src/pages/Workflow_Page_Editor.js -> inside generateApiJson()

    // DELETE the old `const agentToolsMap = new Map();` and the `edges.forEach(...)` loop that populates it.
    // REPLACE it with this entire block of code:

    // START: NEW LOGIC FOR HANDLING ALL TOOLS, INCLUDING NESTED SUB-AGENTS
  

    const agentToolsMap = new Map();
    edges.forEach(edge => {
      const sourceNode = nodes.find(n => n.id === edge.source);
      const targetNode = nodes.find(n => n.id === edge.target);

      if (sourceNode && targetNode && allToolNodeTypes.includes(sourceNode.type) && targetNode.type === 'aiAgentNode') {
        if (!agentToolsMap.has(targetNode.id)) {
          agentToolsMap.set(targetNode.id, []);
        }
        const toolObjectOrArray = buildToolObject(sourceNode, nodes, edges);
        if (Array.isArray(toolObjectOrArray)) {
          agentToolsMap.get(targetNode.id).push(...toolObjectOrArray);
        } else {
          agentToolsMap.get(targetNode.id).push(toolObjectOrArray);
        }
      }
    });

    const finalApiNodes = [];
    nodes.forEach(node => {
      if (allToolNodeTypes.includes(node.type)) {
        return; // Go to the next node in the loop
      }

      let newId;
      const isGuardrail = guardrailFrontendTypes.includes(node.type);
      const isChunking = node.type === 'chunkingNode';
      const isFileReader = node.type === 'fileIONode';
      const isJupyterExecutor = node.type === 'jupyterExecutorNode';
      const isAgentNode = node.type === 'aiAgentNode';

      if (isGuardrail) {
        newId = "guardrail_node";
      } else if (isChunking) {
        newId = "chunking_node";
      } else if (isFileReader) {
        newId = "file_reader_node";
        semanticIds.add(newId);
      } else if (isJupyterExecutor) {
        newId = "jupyter_executor";
        semanticIds.add(newId);
      } else if (isAgentNode) {
        newId = "agent_node";
        semanticIds.add(newId);
      }
       else if (node.type === 'inputNode') { // ADD THIS BLOCK
    newId = "chat_input_node";
    semanticIds.add(newId);
}
       else {
        newId = generateSemanticId(node, semanticIds);
        semanticIds.add(newId);
      }

      idMap.set(node.id, newId);

      let apiType = toPascalCase(node.type);
      let parameters = nonConfigurableNodeTypes.includes(node.type) ? {} : { ...(node.data.config || {}) };
if (node.type === 'inputNode') {
    apiType = 'ChatNode'; // Change the type from InputNode to ChatNode
    parameters = {
        // Use a dynamic session ID for robustness, or a default.
        sessionId: node.data.config?.sessionId || `session_${Date.now()}`,
        // Map the 'text' property from the UI to 'chatInput' for the API.
        chatInput: node.data.text || ""
    };
}
      if (node.type === 'IfNode') {
        delete parameters.input_data;
        const conditions = parameters.conditions || [];
        if (conditions.length <= 1) {
          // If there's 1 or 0 conditions, the combinator is irrelevant.
          // Remove it from the payload sent to the backend.
          delete parameters.combinator;
        }
      }



      if (node.type === 'scheduleTriggerNode') {
        apiType = 'ScheduleNode';
        if (parameters.schedule_type !== 'weekly') {
          parameters.weekday = null;
        }
        if (parameters.schedule_type !== 'monthly') {
          parameters.month_day = null;
        }
      }

      if (node.type === 'jupyterExecutorNode') {
        parameters.file_url = parameters.notebook_url;
        delete parameters.notebook_url;
      }

      let nodeParameters = { ...(node.data.config || {}) };
      // Special handling for nodes with a 'text' property not in 'config'
      if ((node.type === 'textNode' || node.type === 'inputNode') && node.data.text) {
        nodeParameters.text = node.data.text;
      }

      if (node.type === 'fileIONode') {
        parameters.file_path = parameters.file_paths || [];
        delete parameters.file_paths;
      }

      if (node.type === 'upload_node') {
            // The full workflow API expects a single 'file_url'.
            // The frontend config uses 'file_paths' (an array).
            // We take the first item from the array for the full run.
            if (parameters.file_paths && parameters.file_paths.length > 0) {
                parameters.file_url = parameters.file_paths[0];
            } else {
                parameters.file_url = null; // Ensure the key exists but is empty if no path is set
            }
            // Clean up the frontend-specific key before sending to the backend.
            delete parameters.file_paths;
        }

      if (isGuardrail) {
        apiType = 'GuardrailNode';
        delete parameters.guardrail_name;
      } else if (isChunking) {
        apiType = 'ChunkingNode';
      }

if (isAgentNode) {
    parameters = transformNodeParametersForApi(node, nodes, edges);
  }
      if ((node.type === 'textNode' || node.type === 'inputNode') && node.data.text) {
        parameters.text = node.data.text;
      }

      if (node.type === 'outlookToolNode') {
        const operation = parameters.operation || 'not_set';
        const opDescriptions = {
          'fetch_emails': 'Fetch emails from an Outlook folder',
          'send_with_attachments': 'Send an email via Outlook',
          'get_email_body': 'Get the body content of a specific email',
          'list_attachments': 'List all attachments for a specific email',
          'download_attachment': 'Download a specific email attachment',
          'mark_as_read': 'Mark an email as read or unread',
          'flag_email': 'Flag or unflag an email',
          'delete_email': 'Delete a specific email',
          'move_email': 'Move an email to a different folder',
          'mark_multiple_as_read': 'Bulk mark multiple emails as read or unread',
          'flag_multiple_emails': 'Bulk flag multiple emails',
          'delete_multiple_emails': 'Bulk delete multiple emails'
        };
        const description = opDescriptions[operation] || 'Performs a custom Outlook email action.';

        // Start building the final parameters object
        const finalParameters = {
          integration_id: parameters.integration_id || "",
          action: operation,
        };

        // Conditionally add ALL possible parameters based on the operation
        switch (operation) {
          case 'fetch_emails':
            finalParameters.folder = parameters.folder;
            finalParameters.filters = parameters.filters;
            finalParameters.limit = parameters.limit;
            finalParameters.skip = parameters.skip;
            break;
          case 'send_with_attachments':
            finalParameters.to = parameters.to;
            finalParameters.cc = parameters.cc;
            finalParameters.bcc = parameters.bcc;
            finalParameters.subject = parameters.subject;
            finalParameters.body = parameters.body;
            finalParameters.attachments = parameters.attachments;
            finalParameters.variables = parameters.variables;
            break;
          case 'get_email_body':
            finalParameters.message_id = parameters.message_id;
            finalParameters.include_attachments = parameters.include_attachments;
            break;
          case 'list_attachments':
          case 'download_attachment':
          case 'delete_email':
          case 'move_email':
            finalParameters.message_id = parameters.message_id;
            if (operation === 'download_attachment') finalParameters.attachment_id = parameters.attachment_id;
            if (operation === 'delete_email') finalParameters.permanent = parameters.permanent;
            if (operation === 'move_email') finalParameters.destination_folder = parameters.destination_folder;
            break;
          case 'mark_as_read':
          case 'flag_email':
            finalParameters.message_id = parameters.message_id;
            if (operation === 'mark_as_read') finalParameters.is_read = parameters.is_read;
            if (operation === 'flag_email') finalParameters.flag_status = parameters.flag_status;
            break;
          case 'mark_multiple_as_read':
          case 'flag_multiple_emails':
          case 'delete_multiple_emails':
            finalParameters.message_ids = parameters.message_ids;
            if (operation === 'mark_multiple_as_read') finalParameters.is_read = parameters.is_read;
            if (operation === 'flag_multiple_emails') finalParameters.flag_status = parameters.flag_status;
            if (operation === 'delete_multiple_emails') finalParameters.permanent = parameters.permanent;
            break;
          default:
            break;
        }

        const finalNodeObject = {
          id: newId,
          type: apiType,
          tool_name: 'outlook',
          description: description,
          parameters: finalParameters,
          position: node.position
        };

        finalApiNodes.push(finalNodeObject);

      } else {
        // This is the original logic for all other nodes
        finalApiNodes.push({ id: newId, type: apiType, parameters: parameters, position: node.position });
      }
    });

    const connections = edges.reduce((acc, edge) => {
      const sourceId = idMap.get(edge.source);
      const targetId = idMap.get(edge.target);
      if (!sourceId || !targetId) return acc;

      if (!acc[sourceId]) {
        acc[sourceId] = [];
      }

      const targetObject = { node: targetId };
      // FIX: Use 'sourceHandle' to save the 'true'/'false' path correctly
      if (edge.sourceHandle) {
        targetObject.handle = edge.sourceHandle;
      }

      acc[sourceId].push(targetObject);
      return acc;
    }, {});

    if (!user || !user.org_id) {
      addLog("Error: Could not generate API JSON. User organization ID is missing.", "error");
      throw new Error("User organization ID is missing.");
    }
    return { org_id: user.org_id, workflow_name: currentWorkflowName, workflow_json: { nodes: finalApiNodes, connections: connections } };

  };




  // --- END: REPLACE THE ENTIRE FUNCTION WITH THIS ---

  const handleExportWorkflow = () => {
    if (nodes.length === 0) { addLog('Cannot export an empty workflow.', 'warning'); return; }
    const workflowJson = generateApiJson(); console.log("Transformed Workflow JSON:", workflowJson); addLog('Workflow JSON logged to console.', 'info');
  };


  const handleSaveWorkflow = async () => {
    // --- START: ADD VALIDATION CHECK ---
    if (!validateWorkflow()) {
      return; // Stop execution if validation fails
    }
    // --- END: ADD VALIDATION CHECK ---

    if (currentWorkflowId) {
      setIsSaveModalOpen(true);
    } else {
      const name = prompt("Please enter a name for this workflow:", currentWorkflowName === 'AI Workflow Studio' ? '' : currentWorkflowName);
      if (name) {
        await performSave(name);
      } else {
        addLog('Save cancelled.', 'info');
      }
    }
  };
  const performSave = async (name, id = null) => {
    const verb = isScheduleWorkflow ? "Scheduling" : "Saving";
    addLog(`${verb} workflow "${name}"...`, 'info');

    const workflowJsonForSave = generateApiJson();
    workflowJsonForSave.workflow_name = name;

    try {
      let response;
      if (isScheduleWorkflow) {

        // Determine the correct team_id to send based on the user's role.
        const teamIdToSend = user.role === 'admin' ? null : user.team_id;
        // Call the scheduleWorkflow API with the correct parameters, including user.org_id.
        response = await apiService.scheduleWorkflow(name, workflowJsonForSave.workflow_json, user.org_id, teamIdToSend, id);

        addLog(`Workflow scheduled successfully! ID: ${response.workflow_id}`, 'success');
        if (response.schedule_info && response.schedule_info.next_run) {
          const nextRunDate = new Date(response.schedule_info.next_run).toLocaleString();
          addLog(`Next run is scheduled for: ${nextRunDate}`, 'info');
        }
      } else {
        //chnage
        // In performSave function
        if (user.role === 'admin') {
          response = await apiService.saveWorkflow(name, workflowJsonForSave.workflow_json, user.org_id, null, id);
        } else {
          response = await apiService.saveWorkflow(name, workflowJsonForSave.workflow_json, user.org_id, user.team_id, id);
        }
        addLog(`Workflow saved successfully! ID: ${response.workflow_id}`, 'success');
      }
      setCurrentWorkflowId(response.workflow_id);
      setCurrentWorkflowName(name);
      return response;

    } catch (error) {
      if (error.message && error.message.includes('Workflow name already exists')) {
        addLog(`The name "${name}" is already taken.`, 'warning');
        const newName = prompt(
          `The workflow name "${name}" already exists.\n\nPlease enter a new name to save a copy.`,
        );

        if (newName && newName.trim() !== '' && newName.trim() !== name) {
          return await performSave(newName, null);
        } else {
          addLog('Save cancelled by user due to duplicate name.', 'info');
          return null;
        }
      } else {
        addLog(`Error saving workflow: ${error.message}`, 'error');
        throw error;
      }
    }
  };

  const handleOverwrite = async () => { await performSave(currentWorkflowName, currentWorkflowId); setIsSaveModalOpen(false); };
  const handleSaveAsNew = async () => { setIsSaveModalOpen(false); const newName = prompt("Enter a new name for the workflow copy"); if (newName) { await performSave(newName); } else { addLog('Save as new cancelled.', 'info'); } };

  const handleStartBlankWorkflow = () => {
    if (nodes.length > 0 && !window.confirm('Are you sure you want to start a new workflow? Any unsaved changes will be lost.')) {
      return;
    }
    resetFlowState({ nodes: [], edges: [] });
    setCurrentWorkflowId(null);
    setCurrentWorkflowName('AI Workflow Studio');
    setLastExecutionInfo({ workflowId: null, executionId: null });
    addLog('New workflow started.');
    if (reactFlowInstance) {
      reactFlowInstance.setViewport({ x: 200, y: 50, zoom: 1 });
    }
    setIsNewWorkflowModalOpen(false);
  };

  const handleClosePanel = useCallback(() => { setSelectedNode(null); }, []);
  const onDragOver = useCallback((event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; }, []);

  const fetchWorkflows = useCallback(async (page) => {
    // Basic guards to prevent unnecessary API calls
    if (!user || page < 1 || (page > totalPages && totalPages > 1)) {
      return;
    }

    setIsLoadingWorkflows(true);
    setWorkflowError(null);
    addLog(`Fetching page ${page} of saved workflows...`, 'info');

    try {
      // --- THIS IS THE CORRECTED AND BULLETPROOF LOGIC ---
      // Determine the teamId to send based on the user's role.
      // If the role is 'admin', teamIdToSend will be null.
      // If the role is 'editor' or 'viewer', it will be the user's actual team_id.
      const teamIdToSend = user.role === 'admin' ? null : user.team_id;

      // Log the exact parameters being sent for easy debugging in the browser console.
      console.log("Fetching workflows with parameters:", {
        org_id: user.org_id,
        team_id: teamIdToSend,
        page: page
      });

      // Add safety checks to prevent API calls with invalid data.
      if (!user.org_id) {
        throw new Error("Cannot fetch workflows: Organization ID is missing.");
      }
      if (user.role !== 'admin' && !teamIdToSend) {
        throw new Error("Cannot fetch workflows: Team ID is missing for this user.");
      }

      // Make the single, clean API call with the correct parameters.
      const response = await apiService.listWorkflows(user.org_id, teamIdToSend, page);

      // Update the state with the data received from the API.
      setSavedWorkflows(response.data || []);
      setTotalPages(response.total_pages || 1);
      setCurrentPage(page);

    } catch (error) {
      const errorMsg = error.message || 'Failed to fetch workflows. Please try again.';
      addLog(errorMsg, 'error');
      setWorkflowError(errorMsg);
      // In case of an error, clear the workflows to avoid showing stale data.
      setSavedWorkflows([]);
    } finally {
      setIsLoadingWorkflows(false);
    }
  }, [user, totalPages, addLog]); // `user` is a dependency, so this function gets the latest user data. // Make sure `user` is a dependency

  const fetchWorkflowTemplates = useCallback(async () => {
    addLog('Fetching workflow templates...', 'info');
    try {
      const response = await apiService.getWorkflowTemplates();
      if (response.status === 'success') {
        setTemplateWorkflows(response.data || []);
      } else {
        throw new Error(response.message || 'API returned an error for templates');
      }
    } catch (error) {
      addLog(`Failed to fetch workflow templates: ${error.message}`, 'error');
    }
  }, [addLog]);

  const handleOpenNewModal = useCallback(async () => {
    await fetchWorkflows(1);
    await fetchWorkflowTemplates();
    setIsNewWorkflowModalOpen(true);
  }, [fetchWorkflows, fetchWorkflowTemplates]);

  const handleOpenLoadModal = async () => {
    await fetchWorkflows(1);
    await fetchWorkflowTemplates();
    setIsModalOpen(true);
  };
  const handleCloseLoadModal = () => { setIsModalOpen(false); setSearchTerm(''); setSortOrder('date_desc'); };

  const handleDeleteWorkflow = async (workflowId, workflowName) => {
    if (!window.confirm(`Are you sure you want to delete "${workflowName}"? This action cannot be undone.`)) return;
    addLog(`Deleting workflow ID: ${workflowId}...`, 'info');
    try {
      await apiService.deleteWorkflow(workflowId);
      addLog('Workflow deleted successfully.', 'success');
      fetchWorkflows(currentPage);
      fetchWorkflowTemplates();
    } catch (error) {
      addLog(`Error deleting workflow: ${error.message}`, 'error');
    }
  };

  const handleShowExecutionLogs = (workflowId, executionId) => { if (!workflowId || !executionId) { addLog('No execution information available to show output.', 'warning'); return; } const encodedName = encodeURIComponent(currentWorkflowName); const outputUrl = `/aistudio/output/${workflowId}/${executionId}?name=${encodedName}`; window.open(outputUrl, '_blank', 'noopener,noreferrer'); };
  const handleExecuteWorkflow = async (workflowId, workflowName) => { addLog(`Triggering server-side execution for "${workflowName}" (ID: ${workflowId})...`, 'info'); try { const response = await apiService.executeWorkflow(workflowId); addLog(`Server Response: ${response.message}`, 'success'); if (response.execution_id) { setCurrentWorkflowId(workflowId); setCurrentWorkflowName(workflowName); const newExecInfo = { workflowId, executionId: response.execution_id }; setLastExecutionInfo(newExecInfo); setToastInfo({ isOpen: true, title: 'Execution Started', message: `Workflow "${workflowName}" is running on the server.`, workflowId: workflowId, onShowOutput: () => handleShowExecutionLogs(newExecInfo.workflowId, newExecInfo.executionId), }); } } catch (error) { addLog(`Error executing workflow on server: ${error.message}`, 'error'); } };
  const executeWorkflow = async (startNodeId, initialPayload = null) => { const localSetNodes = (action) => setFlowState(s => ({ ...s, nodes: typeof action === 'function' ? action(s.nodes) : action }), true); isExecutionStopped.current = false; const executionOrder = []; let currentNode = nodes.find(n => n.id === startNodeId); if (!currentNode) throw new Error(`Start node with ID ${startNodeId} not found.`); while (currentNode) { executionOrder.push(currentNode); const nextEdge = edges.find((edge) => edge.source === currentNode.id); currentNode = nextEdge ? nodes.find((node) => node.id === nextEdge.target) : null; } let currentPayload = initialPayload; let successfulNodes = 0; for (const node of executionOrder) { if (isExecutionStopped.current) { addLog('Workflow execution stopped by user.', 'warning'); localSetNodes((nds) => nds.map((n) => (n.id === node.id ? { ...n, data: { ...n.data, status: 'aborted' } } : n))); break; } localSetNodes((nds) => nds.map((n) => (n.id === node.id ? { ...n, data: { ...n.data, status: 'running' } } : n))); addLog(`Executing: ${node.data.title}`); const logic = nodeExecutionLogic[node.type] || nodeExecutionLogic.default; const payloadForThisNode = (successfulNodes === 0 && initialPayload !== null) ? initialPayload : currentPayload; try { currentPayload = await logic(node, payloadForThisNode, addLog); addLog(`Output of ${node.data.title}: ${typeof currentPayload === 'string' ? `"${currentPayload.substring(0, 50)}..."` : JSON.stringify(currentPayload)}`); localSetNodes((nds) => nds.map((n) => (n.id === node.id ? { ...n, data: { ...n.data, status: 'success' } } : n))); successfulNodes++; setProgress((successfulNodes / executionOrder.length) * 100); } catch (error) { localSetNodes((nds) => nds.map((n) => (n.id === node.id ? { ...n, data: { ...n.data, status: 'error' } } : n))); throw error; } } return currentPayload; };
  const handleExecuteSavedWorkflow = async () => {
    if (isScheduleWorkflow) {
      addLog('Scheduled workflows cannot be executed on demand.', 'warning');
      return;
    }
    if (!currentWorkflowId) { addLog('Cannot execute. No saved workflow is currently loaded.', 'error'); return; }
    addLog(`Executing saved workflow: "${currentWorkflowName}" (ID: ${currentWorkflowId})...`, 'info');
    setIsRunning(true); setFlowState(s => ({ ...s, nodes: s.nodes.map(n => ({ ...n, data: { ...n.data, status: 'running' } })) }), true);
    setProgress(50);
    try { const response = await apiService.executeWorkflow(currentWorkflowId, user.org_id, user.team_id); addLog(`Server Response: ${response.message}`, 'success'); if (response.execution_id) { const newExecInfo = { workflowId: currentWorkflowId, executionId: response.execution_id }; setLastExecutionInfo(newExecInfo); setToastInfo({ isOpen: true, title: 'Execution Started', message: `Workflow "${currentWorkflowName}" is running on the server.`, workflowId: currentWorkflowId, onShowOutput: () => handleShowExecutionLogs(newExecInfo.workflowId, newExecInfo.executionId), }); } setProgress(100); setFlowState(s => ({ ...s, nodes: s.nodes.map(n => ({ ...n, data: { ...n.data, status: 'success' } })) }), true); } catch (error) { addLog(`Error executing workflow: ${error.message}`, 'error'); setFlowState(s => ({ ...s, nodes: s.nodes.map(n => ({ ...n, data: { ...n.data, status: 'error' } })) }), true); } finally { setIsRunning(false); }
  };

  const handleRunWorkflow = async () => {
    // --- START: ADD VALIDATION CHECK ---
    if (!validateWorkflow()) {
      return; // Stop execution if validation fails
    }
    setIsRunning(true);
    setProgress(0);
    const actionVerb = isScheduleWorkflow ? "Scheduling" : "Executing";
    addLog(`Starting server-side ${actionVerb}...`, 'info');
    setFlowState(s => ({ ...s, nodes: s.nodes.map((n) => ({ ...n, data: { ...n.data, status: 'running' } })) }), true);

    try {
      addLog('Step 1/2: Saving workflow to the server...', 'info');
      setProgress(25);

      let saveResponse;
      if (currentWorkflowId) {
        saveResponse = await performSave(currentWorkflowName, currentWorkflowId);
      } else {
        const workflowPayload = generateApiJson();
        const workflowNameToSave = workflowPayload.workflow_name === 'AI Workflow Studio' ? 'Untitled Workflow (from Run)' : workflowPayload.workflow_name;
        saveResponse = await performSave(workflowNameToSave, null);
      }

      if (!saveResponse || !saveResponse.workflow_id) {
        addLog('Workflow run aborted because the save operation failed or was cancelled.', 'warning');
        handleStopWorkflow();
        return;
      }

      const newWorkflowId = saveResponse.workflow_id;
      addLog(`Workflow saved as "${currentWorkflowName}" with ID: ${newWorkflowId}.`, 'success');
      setProgress(50);

      if (isScheduleWorkflow) {
        setToastInfo({
          isOpen: true,
          title: 'Workflow Scheduled Successfully',
          message: `Workflow "${currentWorkflowName}" is scheduled. Next run: ${new Date(saveResponse.schedule_info.next_run).toLocaleString()}`,
          workflowId: newWorkflowId,
        });
        setProgress(100);
        setFlowState(s => ({ ...s, nodes: s.nodes.map(n => ({ ...n, data: { ...n.data, status: 'success' } })) }), true);
      } else {
        addLog(`Step 2/2: Triggering execution for workflow ID: ${newWorkflowId}...`, 'info');
        const executeResponse = await apiService.executeWorkflow(newWorkflowId, user.org_id, user.team_id);
        addLog(`Server responded: "${executeResponse.message}"`, 'success');
        setProgress(100);
        setFlowState(s => ({ ...s, nodes: s.nodes.map(n => ({ ...n, data: { ...n.data, status: 'success' } })) }), true);

        if (executeResponse.execution_id) {
          const newExecInfo = { workflowId: newWorkflowId, executionId: executeResponse.execution_id };
          setLastExecutionInfo(newExecInfo);
          setToastInfo({
            isOpen: true,
            title: 'Execution Started Successfully',
            message: `Workflow "${currentWorkflowName}" is now running on the server.`,
            workflowId: newWorkflowId,
            onShowOutput: () => handleShowExecutionLogs(newExecInfo.workflowId, newExecInfo.executionId),
          });
        }
      }

    } catch (error) {
      addLog(`Server-side ${actionVerb} failed: ${error.message}`, 'error');
      setFlowState(s => ({ ...s, nodes: s.nodes.map(n => ({ ...n, data: { ...n.data, status: 'error' } })) }), true);
    } finally {
      setIsRunning(false);
    }
  };

  const handleStopWorkflow = () => { isExecutionStopped.current = true; setIsRunning(false); setProgress(0); setFlowState(s => ({ ...s, nodes: s.nodes.map(n => ({ ...n, data: { ...n.data, status: null } })), }), true); addLog('Workflow execution stopped.', 'warning'); };




  const handleStartDebug = useCallback(() => {
    if (nodes.length === 0) {
      addLog("Cannot start debug on an empty workflow.", 'warning');
      return;
    }
    const startNode = nodes.find(n => !edges.some(e => e.target === n.id));
    if (!startNode) {
      addLog("Could not find a start node for debugging (a node with no inputs).", 'error');
      return;
    }

    setIsDebugMode(true);
    resetAllNodeStatuses();
    setDebugState({
      debugQueue: [startNode.id],
      payloads: {},
      visited: new Set(),
    });
    addLog("Debug mode started. Click 'Next Step' to proceed.", 'info');
  }, [nodes, edges, addLog, resetAllNodeStatuses]);

  const handleStopDebug = useCallback(() => {
    setIsDebugMode(false);
    resetAllNodeStatuses();
    setDebugState({ debugQueue: [], payloads: {}, visited: new Set() });
    addLog("Debug mode stopped.", 'info');
  }, [resetAllNodeStatuses]);

  const handleNextStep = useCallback(async () => {
    const queue = [...debugState.debugQueue];
    const currentNodeId = queue.shift(); // Get the next node from the queue

    if (!currentNodeId) {
      addLog("Debugging finished. No more nodes to execute.", 'success');
      handleStopDebug();
      return;
    }

    const currentNode = nodes.find(n => n.id === currentNodeId);

    // This handles cycles and ensures we don't re-run nodes
    if (!currentNode || debugState.visited.has(currentNodeId)) {
      setDebugState(prev => ({ ...prev, debugQueue: queue }));
      addLog(`[Debug] Skipping already visited node: ${currentNode?.data.title || 'Unknown'}`, 'info');
      // Automatically trigger the next step if there are more items in the queue
      if (queue.length > 0) {
        handleNextStep();
      }
      return;
    }

    const incomingEdge = edges.find(e => e.target === currentNode.id);
    const sourceNodeId = incomingEdge ? incomingEdge.source : null;
    const inputPayload = sourceNodeId ? (debugState.payloads[sourceNodeId]?.output || debugState.payloads[sourceNodeId]) : null;

    setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === currentNode.id ? { ...n, data: { ...n.data, status: 'running' } } : n) }), true);
    addLog(`[Debug] Executing: ${currentNode.data.title}`);

    try {
      const logic = nodeExecutionLogic[currentNode.type] || nodeExecutionLogic.default;
      const outputPayload = await logic(currentNode, inputPayload, addLog);

      const outputToLog = (outputPayload && outputPayload.output !== undefined) ? outputPayload.output : outputPayload;
      addLog(`[Debug] Output of ${currentNode.data.title}: ${typeof outputToLog === 'string' ? `"${String(outputToLog).substring(0, 50)}..."` : JSON.stringify(outputToLog)}`, 'info');

      // Find next node(s) based on node type
      let nextNodeIds = [];
      if (currentNode.type === 'ifElseNode') {
        const branch = outputPayload.branch_taken; // 'true' or 'false'
        const nextEdge = edges.find(e => e.source === currentNode.id && e.sourceHandle === branch);
        if (nextEdge) {
          nextNodeIds.push(nextEdge.target);
        }
      } else {
        // Default behavior for all other nodes
        edges.filter(e => e.source === currentNode.id).forEach(edge => {
          nextNodeIds.push(edge.target);
        });
      }

      // Add the next nodes to the front of our processing queue
      queue.unshift(...nextNodeIds);

      setDebugState(prev => ({
        ...prev,
        debugQueue: queue,
        payloads: { ...prev.payloads, [currentNode.id]: outputPayload },
        visited: new Set(prev.visited).add(currentNodeId),
      }));

      setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === currentNode.id ? { ...n, data: { ...n.data, status: 'success' } } : n) }), true);

    } catch (error) {
      addLog(`[Debug] Error executing ${currentNode.data.title}: ${error.message}`, 'error');
      setFlowState(s => ({ ...s, nodes: s.nodes.map(n => n.id === currentNode.id ? { ...n, data: { ...n.data, status: 'error' } } : n) }), true);
      handleStopDebug();
    }
  }, [debugState, nodes, edges, setFlowState, addLog, handleStopDebug]);


  const handleKeyDown = useCallback((event) => {
    if (event.ctrlKey || event.metaKey) {
      if (event.key === 'c') {
        const selectedNodes = nodes.filter(n => n.selected);
        if (selectedNodes.length > 0) {
          // Store a clean, serializable version of the nodes
          const clipboardData = selectedNodes.map(node => ({
            type: node.type,
            position: node.position,
            data: {
              ...node.data,
              // Exclude non-serializable properties like icons and functions
              icon: null,
              onDelete: null,
              onRunNode: null
            }
          }));
          setClipboard(clipboardData);
          addLog(`Copied ${selectedNodes.length} node(s) to clipboard.`, 'info');
        }
      } else if (event.key === 'v') {
        if (!clipboard || clipboard.length === 0) {
          return;
        }
        event.preventDefault();

        const newNodes = clipboard.map((node) => {
          const newNodeId = getNewNodeId();
          const newPosition = {
            x: node.position.x + 25,
            y: node.position.y + 25,
          };

          // --- THIS IS THE CRITICAL FIX ---
          // Rebuild the data object to ensure functions and icons are correctly assigned

          let nodeInfo = null;
          let categoryName = '';

          // Find the original node's definition to get the correct icon
          for (const category of nodeCategories) {
            const foundItem = category.items.find((item) => item.id === node.type);
            if (foundItem) {
              nodeInfo = foundItem;
              categoryName = category.category;
              break;
            }
          }

          // Create a deep copy of the configurable data
          const newConfigData = JSON.parse(JSON.stringify(node.data));

          const finalNewData = {
            ...newConfigData, // Paste all the copied config, text, etc.
            onDelete: deleteNode, // Re-assign the delete function
            onRunNode: handleRunSingleNode, // Re-assign the run function
            icon: iconMap[categoryName]?.icon || iconMap['Default'].icon, // Re-assign the correct icon component
            color: iconMap[categoryName]?.color || iconMap['Default'].color, // Re-assign the correct color
          };

          return {
            ...node,
            id: newNodeId,
            position: newPosition,
            selected: true,
            data: finalNewData,
          };
        });

        setFlowState(state => ({
          ...state,
          nodes: [
            ...state.nodes.map(n => ({ ...n, selected: false })),
            ...newNodes
          ],
        }));

        addLog(`Pasted ${newNodes.length} node(s) from clipboard.`, 'info');
      }
    }
  }, [nodes, clipboard, addLog, setFlowState, deleteNode, handleRunSingleNode]);







  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('action') === 'new') {
      handleOpenNewModal();
      // Clean URL after opening modal
      navigate('.', { replace: true });
    }
    if (params.get('outlook_auth_status') === 'success') {
      const integrationId = params.get('integration_id');
      setToastInfo({
        isOpen: true,
        title: 'Outlook Connected',
        message: `Successfully connected a new Outlook account. You can now select it in the node properties.`,
        workflowId: null,
      });
      navigate('.', { replace: true });
    } else if (params.get('outlook_auth_status') === 'error') {
      const errorMessage = params.get('error_message') || 'An unknown error occurred during authentication.';
      addLog(`Outlook connection failed: ${errorMessage}`, 'error');
      navigate('.', { replace: true });
    }
  }, [location.search, handleOpenNewModal, navigate, addLog]);
  const fullSelectedNode = selectedNode ? nodes.find(n => n.id === selectedNode.id) : null;
  return (
    <ReactFlowProvider>
      <div className="workflow-page">
        <TopToolbar
          onRun={handleRunWorkflow}
          onSave={handleSaveWorkflow}
          onLoad={handleOpenLoadModal}
          onNew={handleOpenNewModal}
          onExport={handleExportWorkflow}
          isRunning={isRunning}
          progress={progress}
          onStop={handleStopWorkflow}
          onUndo={undo}
          onRedo={redo}
          canUndo={canUndo}
          canRedo={canRedo}
          workflowName={currentWorkflowName}
          onRename={handleRenameWorkflow}
          onShowOutput={() => handleShowExecutionLogs(lastExecutionInfo.workflowId, lastExecutionInfo.executionId)}
          canShowOutput={!!lastExecutionInfo.executionId}
          onExecute={handleExecuteSavedWorkflow}
          workflowId={currentWorkflowId}
          isDebugMode={isDebugMode}
          onStartDebug={handleStartDebug}
          onStopDebug={handleStopDebug}
          onNextStep={handleNextStep}
          canStartDebug={nodes.length > 0}
          nodeCount={nodes.length}
          isScheduleWorkflow={isScheduleWorkflow}
          onManageSchedules={() => setIsSchedulesModalOpen(true)}
        />
        <div className="main-content">
          <LeftPanel onNodeSelect={handleNodePreview} />
          <div className="editor-wrapper"
            onKeyDown={handleKeyDown}
            tabIndex={0}
          >
            <ReactFlow
              nodes={nodesWithDebugState}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              onEdgeClick={onEdgeClick}
              onPaneClick={onPaneClick}
              onDrop={onDrop}
              onDragOver={onDragOver}
              nodeTypes={allNodeTypes}
              edgeTypes={edgeTypes}
              onInit={setReactFlowInstance}
              minZoom={0.5}
              maxZoom={1.5}
            >
              <Controls />
              <Background />
            </ReactFlow>
            <Console
              logs={logs}
              nodeCount={nodes.length}
              connectionCount={edges.length}
              nodeOutput={lastNodeOutput}
            />
          </div>


          
          {fullSelectedNode && (
            <RightPanel
              node={fullSelectedNode} // <-- This will now work correctly
              onClose={handleClosePanel}
              onNodeDataChange={updateNodeData}
              onTestRun={executeWorkflow}
              nodes={nodes}
              edges={edges}
              onShowOutput={() => handleShowExecutionLogs(lastExecutionInfo.workflowId, lastExecutionInfo.executionId)}
              canShowOutput={!!lastExecutionInfo.executionId}
              currentWorkflowId={currentWorkflowId}
              onSetNodeOutput={handleSetNodeOutput}
            />
          )}
        </div>
        <Manage_Workflows
          isOpen={isModalOpen}
          onClose={handleCloseLoadModal}
          workflows={savedWorkflows}
          templates={templateWorkflows}
          onLoad={handleLoadWorkflow}
          onExecute={handleExecuteWorkflow}
          onDelete={handleDeleteWorkflow}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={fetchWorkflows}
          isLoading={isLoadingWorkflows}
          error={workflowError}
          searchTerm={searchTerm}
          onSearchChange={(e) => setSearchTerm(e.target.value)}
          sortOrder={sortOrder}
          onSortChange={(e) => setSortOrder(e.target.value)}
        />
        <ManageScheduledWorkflows
          isOpen={isSchedulesModalOpen}
          onClose={() => setIsSchedulesModalOpen(false)}
          user={user} 
        />
        <NewWorkflowModal
          isOpen={isNewWorkflowModalOpen}
          onClose={() => setIsNewWorkflowModalOpen(false)}
          templates={templateWorkflows}
          history={savedWorkflows}
          onStartBlank={handleStartBlankWorkflow}
          onLoadWorkflow={handleLoadWorkflow}
        />
        <SaveConfirmationModal
          isOpen={isSaveModalOpen}
          onClose={() => setIsSaveModalOpen(false)}
          onOverwrite={handleOverwrite}
          onSaveAsNew={handleSaveAsNew}
          workflowName={currentWorkflowName}
        />

        <ValidationWarningModal
          isOpen={isValidationWarningOpen}
          onClose={() => setIsValidationWarningOpen(false)}
        />

        <SuccessToast
          isOpen={toastInfo.isOpen}
          onClose={handleCloseToast}
          title={toastInfo.title}
          message={toastInfo.message}
          workflowId={toastInfo.workflowId}
          onShowOutput={toastInfo.onShowOutput}
        />
      </div>
    </ReactFlowProvider>
  );
};

export default WorkflowEditor;
