// src/pages/workflowLoadUtils.js

import { nodeCategories, iconMap } from './nodeData';

// This counter needs to be reset for each load operation.
// We manage this by passing a reset function from the parent.
let idCounter = 1;
const getNewNodeId = () => `dndnode_${idCounter++}`;
export const resetIdCounter = () => { idCounter = 1; };

/**
 * --- SINGLE SOURCE OF TRUTH ---
 * A centralized utility to convert frontend node IDs to the PascalCase format.
 */
export const toPascalCase = (str) => {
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
    if (str === 'inputNode') return 'ChatNode';
    return str.charAt(0).toUpperCase() + str.slice(1);
};


/**
 * Creates mapping tables from backend node types to frontend definitions.
 */
export const createNodeDefinitionMaps = () => {
    const backendToFrontendMap = new Map();
    nodeCategories.forEach(category => {
        category.items.forEach(item => {
            const backendName = toPascalCase(item.id);
            backendToFrontendMap.set(backendName, { ...item, category: category.category });
        });
    });
    return { backendToFrontendMap };
};

/**
 * The main reconstruction function with the corrected ID mapping for edges.
 * @param {object} apiData - The full workflow data object from the API.
 * @param {Map} backendToFrontendMap - The map created by createNodeDefinitionMaps.
 * @param {object} nodeCallbacks - An object containing callback functions.
 * @returns {{nodes: Array, edges: Array}} - A React Flow compatible state object.
 */
export const reconstructWorkflowFromAPI = (apiData, backendToFrontendMap, nodeCallbacks) => {
    const workflowJson = apiData?.workflow_json;
    if (!workflowJson || !workflowJson.nodes || !workflowJson.connections) {
        throw new Error('Invalid workflow data received from the server.');
    }

    const reconstructedNodes = [];
    const reconstructedEdges = [];
    
    // --- THIS IS THE CRITICAL FIX ---
    // This map will store the relationship: { backend_semantic_id: new_frontend_dnd_id }
    const backendIdToFrontendIdMap = new Map();

    // --- 1. Reconstruct Nodes AND Populate the ID Map ---
    workflowJson.nodes.forEach((backendNode) => {
        let frontendNodeInfo;
        const nodeParams = backendNode.parameters || {};

        if (backendNode.type === 'ChatNode') {
            frontendNodeInfo = backendToFrontendMap.get('ChatNode');
        } else if (backendNode.type === 'GuardrailNode') {
            const subtype = nodeParams.subtype || 'input';
            const guardrailFrontendId = `${subtype}GuardrailNode`;
            for (const category of nodeCategories) {
                const foundItem = category.items.find(item => item.id === guardrailFrontendId);
                if (foundItem) {
                    frontendNodeInfo = { ...foundItem, category: category.category };
                    break;
                }
            }
        } else {
            frontendNodeInfo = backendToFrontendMap.get(backendNode.type);
        }
        
        if (!frontendNodeInfo) {
            console.warn(`[Workflow Load] Skipping unknown backend node type: "${backendNode.type}"`);
            return;
        }

        const newFrontendId = getNewNodeId();
        
        // Populate our mapping table. This is the key step.
        backendIdToFrontendIdMap.set(backendNode.id, newFrontendId);

        const iconData = iconMap[frontendNodeInfo.category] || iconMap['Default'];
        const position = backendNode.position || { x: 250, y: reconstructedNodes.length * 120 };

        const newNodeData = {
            title: frontendNodeInfo.title,
            subtitle: frontendNodeInfo.subtitle,
            icon: iconData.icon,
            color: iconData.color,
            onDelete: nodeCallbacks.deleteNode,
            onRunNode: nodeCallbacks.handleRunSingleNode,
            category: frontendNodeInfo.category,
            config: nodeParams,
        };

        // Handle parameter inconsistencies
        if (frontendNodeInfo.id === 'upload_node' && nodeParams.file_url) {
            newNodeData.config.file_paths = [nodeParams.file_url];
            delete newNodeData.config.file_url;
        }
        if (frontendNodeInfo.id === 'fileIONode' && nodeParams.file_path) {
            newNodeData.config.file_paths = Array.isArray(nodeParams.file_path) ? nodeParams.file_path : [nodeParams.file_path];
            delete newNodeData.config.file_path;
        }
        if (frontendNodeInfo.id === 'inputNode' && nodeParams.chatInput) {
            newNodeData.text = nodeParams.chatInput;
        }
        if (frontendNodeInfo.id === 'textNode' && nodeParams.text) {
          newNodeData.text = nodeParams.text;
        }
        if (frontendNodeInfo.id === 'aiAgentNode') {
            const llm_params = {};
            const topLevelParams = {};
            const llmKeys = ['llm_provider', 'model_name', 'api_key', 'max_tokens', 'temperature', 'memory_type', 'memory_category', 'semantiq_params', 'available_tools', 'session_id'];
            for (const key in nodeParams) {
                if (llmKeys.includes(key)) {
                    if (key === 'model_name') llm_params['model'] = nodeParams[key];
                    else if (key === 'semantiq_params') llm_params['params'] = nodeParams[key];
                    else llm_params[key] = nodeParams[key];
                } else {
                    topLevelParams[key] = nodeParams[key];
                }
            }
            newNodeData.config = { ...topLevelParams, llm_params: llm_params };
        }

        reconstructedNodes.push({
            id: newFrontendId, // Use the new ID
            type: frontendNodeInfo.id,
            position,
            data: newNodeData,
        });
    });

    // --- 2. Reconstruct Edges using the CORRECT ID Map ---
    Object.entries(workflowJson.connections).forEach(([sourceBackendId, targets]) => {
        // Use the map to get the NEW frontend ID for the source node
        const frontendSourceId = backendIdToFrontendIdMap.get(sourceBackendId);
        if (!frontendSourceId) return;

        targets.forEach(target => {
            // Use the map to get the NEW frontend ID for the target node
            const frontendTargetId = backendIdToFrontendIdMap.get(target.node);
            if (!frontendTargetId) return;

            const newEdge = {
                id: `reactflow__edge-${frontendSourceId}-${frontendTargetId}-${target.handle || 'default'}`,
                source: frontendSourceId, // Correct new ID
                target: frontendTargetId, // Correct new ID
                data: { onDeleteEdge: nodeCallbacks.onDeleteEdge },
                markerEnd: { type: 'arrowclosed' },
            };

            if (target.handle) {
                newEdge.sourceHandle = target.handle;
            }

            reconstructedEdges.push(newEdge);
        });
    });

    return { nodes: reconstructedNodes, edges: reconstructedEdges };
};