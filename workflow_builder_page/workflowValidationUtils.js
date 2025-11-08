// src/pages/workflowValidationUtils.js

// A comprehensive list of all node types that act as "tools" for an agent.
const TOOL_NODE_TYPES = [
  'apiCallToolNode',
  'wikipediaScraperToolNode',
  'ocrToolNode',
  'mcpToolNode',
  'universalMcpAdapterNode',
  'outlookToolNode',
  'aiAgentToolNode' // A sub-agent is also a tool for a parent agent
];

// A list of node types that are considered "agents".
const AGENT_NODE_TYPES = ['aiAgentNode', 'aiAgentToolNode'];

/**
 * Checks if a set of nodes and edges forms a single, forward-flowing, connected component.
 * This is used to validate the "main flow" of the workflow.
 * @param {Array} nodes - The array of nodes to check.
 * @param {Array} edges - The array of edges connecting the nodes.
 * @returns {{isValid: boolean, message: string, visitedNodes: Set<string>}}
 */
const isSingleConnectedComponent = (nodes, edges) => {
  if (nodes.length === 0) {
    // If there are no main flow nodes (e.g., just one tool node), it's invalid.
    return { isValid: false, message: 'Workflow must have a main execution path.', visitedNodes: new Set() };
  }

  const startNodes = nodes.filter(n => !edges.some(e => e.target === n.id));

  if (startNodes.length === 0) {
    return { isValid: false, message: 'Main workflow has no starting point or contains a cycle.', visitedNodes: new Set() };
  }
  if (startNodes.length > 1) {
    const titles = startNodes.map(n => `"${n.data.title}"`).join(', ');
    return { isValid: false, message: `Main workflow has multiple starting points: ${titles}.`, visitedNodes: new Set() };
  }

  const startNode = startNodes[0];
  const visited = new Set();
  const queue = [startNode.id];
  visited.add(startNode.id);

  // Directional traversal (following the arrows)
  while (queue.length > 0) {
    const nodeId = queue.shift();
    edges.filter(e => e.source === nodeId).forEach(edge => {
      if (!visited.has(edge.target)) {
        visited.add(edge.target);
        queue.push(edge.target);
      }
    });
  }

  if (visited.size < nodes.length) {
    const unvisited = nodes.filter(n => !visited.has(n.id));
    const titles = unvisited.map(n => `"${n.data.title}"`).join(', ');
    return { isValid: false, message: `The following main flow nodes are not connected: ${titles}.`, visitedNodes: visited };
  }

  return { isValid: true, message: 'Main flow is valid.', visitedNodes: visited };
};


/**
 * The main validation function that understands agent-tool relationships.
 * It first validates the main execution path, then validates all tool connections.
 * @param {Array} nodes - The complete list of nodes from React Flow.
 * @param {Array} edges - The complete list of edges from React Flow.
 * @returns {{isValid: boolean, message: string}}
 */
export const validateAIAgentWorkflow = (nodes, edges) => {
  if (nodes.length === 0) {
    return { isValid: false, message: 'Cannot process an empty workflow.' };
  }

  // 1. Separate nodes into "main flow" and "tools".
  const mainFlowNodes = nodes.filter(n => !TOOL_NODE_TYPES.includes(n.type));
  const toolNodes = nodes.filter(n => TOOL_NODE_TYPES.includes(n.type));

  // 2. Create a filtered list of edges that only connect main flow nodes.
  const mainFlowEdges = edges.filter(e => {
    const sourceIsMain = mainFlowNodes.some(n => n.id === e.source);
    const targetIsMain = mainFlowNodes.some(n => n.id === e.target);
    return sourceIsMain && targetIsMain;
  });

  // 3. Validate the main flow as a single, connected component.
  const mainFlowValidation = isSingleConnectedComponent(mainFlowNodes, mainFlowEdges);
  if (!mainFlowValidation.isValid) {
    return mainFlowValidation; // Return the specific error from the main flow check.
  }

  // 4. Validate that every tool node is correctly connected to an agent.
  for (const toolNode of toolNodes) {
    // Find the edge coming OUT of this tool. A tool should have exactly one.
    const outgoingEdge = edges.find(e => e.source === toolNode.id);

    if (!outgoingEdge) {
      return { isValid: false, message: `Tool node "${toolNode.data.title}" is not connected to any agent.` };
    }

    // Find the agent node this tool is connected TO.
    const targetAgentNode = nodes.find(n => n.id === outgoingEdge.target);

    if (!targetAgentNode) {
      // This should be rare but is a good safeguard.
      return { isValid: false, message: `Tool node "${toolNode.data.title}" is connected to a non-existent node.` };
    }

    // Check if the target is actually an agent node.
    if (!AGENT_NODE_TYPES.includes(targetAgentNode.type)) {
      return { isValid: false, message: `Tool node "${toolNode.data.title}" must be connected to an Agent node, but is connected to "${targetAgentNode.data.title}".` };
    }

    // Check if it's connected to the correct "tools" handle on the agent.
    if (outgoingEdge.targetHandle !== 'tools') {
      return { isValid: false, message: `Tool node "${toolNode.data.title}" must connect to the 'Tools' input of an agent.` };
    }
  }

  // 5. If all checks pass, the workflow is valid.
  return { isValid: true, message: 'Workflow is valid.' };
};