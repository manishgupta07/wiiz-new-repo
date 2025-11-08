// src/workflow_builder_page/services/apiService.js

// 1. IMPORT the tokenManager from your AuthContext
import { tokenManager } from '../../context/AuthContext'; 
import { useAuth } from '../../context/AuthContext';

const BASE_URL = 'http://13.204.38.10/aiwf';
// const ORG_ID = 'default_org';
const TEAM_ID = 'default_team'; // --- MODIFICATION: Add a default TEAM_ID constant ---
const KNOWLEDGE_BASE_URI = "http://43.204.160.77:19530"; // Default KB URI
const CHAT_WEBHOOK_BASE_URL = 'http://13.204.38.10/aiwf/webhook/chat';
const CHAT_TRIGGER_URL = 'http://13.204.38.10/aiwf/chat_trigger';


// 2. CREATE a getHeaders function to dynamically get the token and build headers
const getHeaders = (includeContentType = true) => {
  const token = tokenManager.getToken();
  if (!token) {
    throw new Error("Authentication token not found.");
  }
  const headers = {
    'accept': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
  // For FormData requests, the browser sets the Content-Type, so we omit it.
  if (includeContentType) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
};



const handleResponse = async (response) => {
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return { success: true, message: 'Operation successful.' };
  }

  const data = await response.json().catch(() => ({ 
    // Create a fallback object if JSON parsing fails
    success: false, 
    message: `Received an invalid response from the server (Status: ${response.status})` 
  }));

  // --- THIS IS THE NEW LOGIC ---
  // Check for the specific "not found" message and return a success response with an empty array.
  if (response.status === 404 && data.message && data.message.toLowerCase().includes('no workflows found')) {
    console.log("API reported no workflows, treating as an empty list.");
    return { success: true, workflows: [] }; // Return a success object with empty data
  }

  // If the response was not okay (e.g., 401, 500) and it wasn't our special case, throw a real error.
  if (!response.ok) {
    throw new Error(`API Error (${response.status}): ${data.detail || data.message || 'Failed to fetch'}`);
  }

  // Otherwise, return the successful data.
  return data;
};


// --- GENERIC FILE UPLOAD ---
export const uploadFile = async (file, orgId) => {
  if (!orgId) throw new Error("Organization ID is required for file upload.");
  const formData = new FormData();
  formData.append('file', file);
  formData.append('org_id', orgId);
  const response = await fetch(`${BASE_URL}/upload_to_s3`, {
    method: 'POST',
    headers: getHeaders(false), // Use the new header function
    body: formData,
  });
  return handleResponse(response);
};

export const uploadUrl = async (url, orgId) => {
  if (!orgId) throw new Error("Organization ID is required for URL upload.");
  const formData = new FormData();
  formData.append('org_id', orgId);
  formData.append('web_url', url);
  const response = await fetch(`${BASE_URL}/upload_to_s3`, {
    method: 'POST',
    headers: getHeaders(false), // Use the new header function
    body: formData,
  });
  return handleResponse(response);
};

// --- WORKFLOWS & SCHEDULES ---

// REPLACE this function
export const saveWorkflow = async (workflowName, workflowJson, orgId, teamId = null, workflowId = null) => {
  const payload = { 
    org_id: orgId, 
    workflow_name: workflowName, 
    workflow_json: workflowJson 
  };
  // Conditionally add team_id ONLY if it's provided
  if (teamId) {
    payload.team_id = teamId;
  }
  if (workflowId) {
    payload.workflow_id = workflowId;
  }
  const response = await fetch(`${BASE_URL}/save_workflow`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
};

export const scheduleWorkflow = async (workflowName, workflowJson, orgId, teamId, workflowId = null) => {
  const payload = { 
  org_id: orgId, 
  team_id: teamId, 
  workflow_name: workflowName, 
  workflow_json: workflowJson 
  };
  if (workflowId) payload.workflow_id = workflowId;
  const response = await fetch(`${BASE_URL}/workflow/schedule`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
};


export const listWorkflows = async (orgId, teamId = null, page = 1, pageSize = 20) => {
  const payload = { 
    org_id: orgId,
    page_no: page,
    page_size: pageSize // Add page_size to the payload
  };
  // Conditionally add team_id ONLY if it's provided
  if (teamId) {
    payload.team_id = teamId;
  }
  const response = await fetch(`${BASE_URL}/list_workflows`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
};

export const listSchedules = async () => {
  const response = await fetch(`${BASE_URL}/workflow/schedules`, {
    method: 'GET',
    headers: getHeaders(false),
  });
  return handleResponse(response);
};

export const toggleScheduleActive = async (workflowId, isActive) => {
  const url = `${BASE_URL}/workflow/schedule/${workflowId}/toggle?is_active=${isActive}`;
  const response = await fetch(url, {
    method: 'PUT',
    headers: getHeaders(false), // Use the new header function
  });
  return handleResponse(response);
};

// --- NEW FUNCTION START ---
export const deleteSchedule = async (workflowId) => {
  const url = `${BASE_URL}/workflow/schedule/${workflowId}`;
  const response = await fetch(url, {
    method: 'DELETE',
    headers: getHeaders(false), // No body needed, so content-type is false
  });
  return handleResponse(response);
};
// --- NEW FUNCTION END ---

export const getScheduleLogs = async (workflowId) => {
    const response = await fetch(`${BASE_URL}/workflow/schedule/${workflowId}/logs`, {
        method: 'GET',
        headers: getHeaders(false), // Use the new header function
    });
    return handleResponse(response);
};

export const getScheduleDetails = async (workflowId) => {
    const response = await fetch(`${BASE_URL}/workflow/schedule/${workflowId}`, {
        method: 'GET',
        headers: getHeaders(false), // Use the new header function
    });
    return handleResponse(response);
};

export const getWorkflowTemplates = async () => {
  const response = await fetch(`${BASE_URL}/get_template`, {
    method: 'GET',
    headers: getHeaders(false), // Use the new header function
  });
  return handleResponse(response);
};

export const getWorkflow = async (workflowId) => {
  const response = await fetch(`${BASE_URL}/get_workflow`, {
    method: 'POST',
    headers: getHeaders(), // Use the new header function
    body: JSON.stringify({ workflow_id: workflowId }),
  });
  return handleResponse(response);
};

export const deleteWorkflow = async (workflowId) => {
  const response = await fetch(`${BASE_URL}/delete_workflow`, {
    method: 'POST',
    headers: getHeaders(), // Use the new header function
    body: JSON.stringify({ workflow_id: workflowId }),
  });
  return handleResponse(response);
};

export const executeWorkflow = async (workflowId, orgId, teamId) => {
  const response = await fetch(`${BASE_URL}/execute_workflow`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ 
      workflow_id: workflowId, 
      org_id: orgId,
      team_id: teamId // Add team_id if the backend requires it for execution
    }),
  });
  return handleResponse(response);
};

// --- CHAT WEBHOOK --- (No auth token needed for these)
export const chatWithWebhook = async (workflowId, chatData) => {
  const url = `${CHAT_WEBHOOK_BASE_URL}/${workflowId}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'accept': 'application/json' },
    body: JSON.stringify(chatData),
  });
  return handleResponse(response);
};

export const testChatTrigger = async (chatData) => {
  const response = await fetch(CHAT_TRIGGER_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'accept': 'application/json' },
    body: JSON.stringify(chatData),
  });
  return handleResponse(response);
};

// --- EXECUTION LOGS ---
export const getExecutionLogs = async (workflowId, executionId) => {
    const response = await fetch(`${BASE_URL}/execution_logs`, {
        method: 'POST',
        headers: getHeaders(), // Use the new header function
        body: JSON.stringify({ workflow_id: workflowId, execution_id: executionId }),
    });
    return handleResponse(response);
};

// --- METADATA ---
export const getFilesMetadata = async (orgId, fileTypes = null) => {
  if (!orgId) {
    throw new Error("Cannot fetch file metadata: Organization ID is required.");
  }
  const payload = { org_id: orgId };
  if (fileTypes && Array.isArray(fileTypes)) payload.file_type = fileTypes;
  const response = await fetch(`${BASE_URL}/files_metadata`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
};


export const getDbMetadata = async (orgId, dbType, connectionBody) => {
  const response = await fetch(`${BASE_URL}/db_metadata`, {
    method: 'POST',
    headers: getHeaders(), // Use the new header function
    body: JSON.stringify({ org_id: orgId, db_type: dbType, connection_body: connectionBody }),
  });
  return handleResponse(response);
};

// --- GUARDRAILS ---
export const getGuardrails = async (orgId) => {
  const response = await fetch(`${BASE_URL}/get_guardrails`, {
    method: 'POST',
    headers: getHeaders(), // Use the new header function
    body: JSON.stringify({ org_id: orgId }),
  });
  return handleResponse(response);
};

// --- NODE EXECUTION ---
export const executeNode = async (orgId, nodeId, nodeType, nodeParameters) => {
  // Assuming BASE_URL, getHeaders, and handleResponse are defined in your apiService file
  const response = await fetch(`${BASE_URL}/execute_node`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      org_id: orgId, 
      node_id: nodeId,
      node_type: nodeType,
      node_parameters: nodeParameters,
    }),
  });
  return handleResponse(response);
};

// --- MCP CLIENTS ---
export const listMcpClients = async (orgId) => {
  const response = await fetch(`${BASE_URL}/list_mcp_clients`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ org_id: orgId }),
  });
  return handleResponse(response);
};

// --- INTEGRATIONS (OUTLOOK) ---
const OUTLOOK_BASE_URL = `${BASE_URL}/outlook`;


export const getOutlookAuthorizeUrl = () => {
  return `${OUTLOOK_BASE_URL}/authorize`;
};

export const listOutlookAccounts = async () => {
  const response = await fetch(`${OUTLOOK_BASE_URL}/accounts`, {
    method: 'GET',
    headers: getHeaders(false), // Use the new header function
  });
  return handleResponse(response);
};

export const deleteOutlookAccount = async (integrationId) => {
  const response = await fetch(`${OUTLOOK_BASE_URL}/accounts/${integrationId}`, {
    method: 'DELETE',
    headers: getHeaders(false), // Use the new header function
  });
  return handleResponse(response);
};

export const executeOutlookOperation = async (operation, payload) => {
  const endpointMap = {
    fetch_emails: 'fetch_emails',
    get_email_body: 'get_email_body',
    list_attachments: 'list_attachments',
    download_attachment: 'download_attachment',
    send_with_attachments: 'send_with_attachments',
    mark_as_read: 'mark_as_read',
    mark_multiple_as_read: 'mark_multiple_as_read',
    flag_email: 'flag_email',
    flag_multiple_emails: 'flag_multiple_emails',
    delete_email: 'delete_email',
    delete_multiple_emails: 'delete_multiple_emails',
    move_email: 'move_email'
  };

  const endpoint = endpointMap[operation];
  if (!endpoint) throw new Error(`Unknown Outlook operation: ${operation}`);

  const response = await fetch(`${OUTLOOK_BASE_URL}/${endpoint}`, {
    method: 'POST',
    headers: getHeaders(), // Use the new header function
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
};

// --- AGENT-RELATED API FUNCTIONS ---
export const getAgents = async (orgId) => {
    const response = await fetch(`${BASE_URL}/get_agents`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ org_id: orgId }),
    });
    return handleResponse(response);
};

export const saveAgent = async (agentData, orgId) => {
    const payload = {
        org_id: orgId,
        agent_name: agentData.name,
        agent_description: agentData.description,
        agent_persona: agentData.tone,
        agent_json: { llm_model: agentData.llmModel },
    };
    const response = await fetch(`${BASE_URL}/save_agent`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
    });
    return handleResponse(response);
};

// --- INTENT-RELATED API FUNCTIONS ---
export const getIntents = async (agentId, orgId) => {
    const response = await fetch(`${BASE_URL}/get_intents`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ org_id: orgId, agent_id: agentId }),
    });
    if (response.status === 404) return { status: 'success', data: [] };
    return handleResponse(response);
};

export const saveIntent = async (agentId, intentData) => {
    const payload = {
        agent_id: agentId,
        intent_name: intentData.name,
        intent_description: intentData.description,
        workflow_id: intentData.linkedWorkflow || null,
        intent_json: { parameters: intentData.parameters || [] },
    };
    if (intentData.id) payload.intent_id = intentData.id;
    const response = await fetch(`${BASE_URL}/save_intent`, {
        method: 'POST',
        headers: getHeaders(), // Use the new header function
        body: JSON.stringify(payload),
    });
    return handleResponse(response);
};

// --- KNOWLEDGE BASE (AGENT-SPECIFIC) ---
export const checkKbConnection = async (agentId) => {
    const response = await fetch(`${BASE_URL}/check_kb_connection`, {
        method: 'POST',
        headers: getHeaders(), // Use the new header function
        body: JSON.stringify({ agent_id: agentId }),
    });
    return handleResponse(response);
};

export const saveKnowledgebaseUri = async (agentId) => {
    const response = await fetch(`${BASE_URL}/save_knowledgebase_uri`, {
        method: 'POST',
        headers: getHeaders(), // Use the new header function
        body: JSON.stringify({ agent_id: agentId, knowledgebase_uri: KNOWLEDGE_BASE_URI }),
    });
    return handleResponse(response);
};

export const getAgentKnowledgeSources = async (agentId) => {
    const formattedAgentId = agentId.replace(/-/g, '_');
    const response = await fetch(`${BASE_URL}/get_agent_kb`, {
        method: 'POST',
        headers: getHeaders(), // Use the new header function
        body: JSON.stringify({ agent_id: formattedAgentId }),
    });
    if (response.status === 404) return { status: 'success', data: [] };
    return handleResponse(response);
};

export const saveAgentKnowledgeSource = async (agentId, data, orgId) => {
    // const {user} = useAuth(); // Get orgId from AuthContext
    const formData = new FormData();
    formData.append('agent_id', agentId);
    formData.append('org_id', orgId);
    formData.append('kb_name', data.kb_name);
    formData.append('kb_description', data.kb_description);
    if (data.file) formData.append('file', data.file);
    else if (data.web_url) formData.append('web_url', data.web_url);
    else throw new Error('No file or web_url provided to saveAgentKnowledgeSource');
    const response = await fetch(`${BASE_URL}/save_agent_kb`, {
        method: 'POST',
        headers: getHeaders(false), // Use the new header function
        body: formData,
    });
    return handleResponse(response);
};

export const deleteAgentKnowledgeSource = async (agentId, kbId) => {
    const response = await fetch(`${BASE_URL}/delete_agent_kb`, {
        method: 'POST',
        headers: getHeaders(), // Use the new header function
        body: JSON.stringify({ agent_id: agentId, kb_id: kbId }),
    });
    return handleResponse(response);
};

// --- CHAT ORCHESTRATOR FUNCTIONS ---
export const queryOrchestrator = async (agentId, userQuery, sessionId = null) => {
  const payload = { agent_id: agentId, user_query: userQuery };
  if (sessionId) payload.session_id = sessionId;
  const response = await fetch(`${BASE_URL}/query_orchestrator`, {
    method: 'POST',
    headers: getHeaders(), // Use the new header function
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
};

export const getOrchestratorResponse = async (executionId) => {
  const response = await fetch(`${BASE_URL}/get_orchestrator_response`, {
    method: 'POST',
    headers: getHeaders(), // Use the new header function
    body: JSON.stringify({ execution_id: executionId }),
  });
  return handleResponse(response);
};

// --- CORRECTED uploadMultipleFiles FUNCTION ---
export const uploadMultipleFiles = async (files, orgId) => {
  // if (!orgId) {
  //   throw new Error("Cannot upload files: Organization ID is required.");
  // }
  const results = {
    success: true,
    data: {
      files: [],
      failed_uploads: 0,
    },
  };

  const uploadPromises = files.map(file => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('org_id', orgId); 

    return fetch(`${BASE_URL}/upload_to_s3`, {
      method: 'POST',
      headers: getHeaders(false),
      body: formData,
    })
    .then(handleResponse)
    .then(response => {
      if (response.status === 'success' && response.message && response.message.public_url) {
        results.data.files.push({
          file_name: file.name,
          db_saved: true,
          file_url: response.message.public_url,
          content_id: response.message.content_id,
        });
      } else {
        throw new Error(response.message || `Upload failed for ${file.name}`);
      }
    })
    .catch(error => {
      console.error(`Error uploading ${file.name}:`, error);
      results.success = false;
      results.data.failed_uploads += 1;
      results.data.files.push({
        file_name: file.name,
        db_saved: false,
        error: error.message,
      });
    });
  });

  await Promise.all(uploadPromises);

  return results;
};

export const extractFromFileUrls = async (fileType, fileUrls, orgId) => {
  const endpoint = fileType.toLowerCase(); 
  
  const payload = {
    file_urls: fileUrls,
    org_id: orgId,
  };

  const response = await fetch(`${BASE_URL}/extract/${endpoint}`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });

  return handleResponse(response);
};

export const deleteAgent = async (agentId) => {
    const response = await fetch(`${BASE_URL}/delete_agent`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
            agent_id: agentId
        })
    });

    return handleResponse(response);
};



// --- INTEGRATIONS (GMAIL) ---
const GMAIL_BASE_URL = 'http://13.204.38.10/aiwf/gmail'; // Use the sandbox URL

export const getGmailAuthorizeUrl = () => {
  return `${GMAIL_BASE_URL}/authorize`;
};

export const listGmailAccounts = async () => {
  const response = await fetch(`${GMAIL_BASE_URL}/accounts`, {
    method: 'GET',
    headers: getHeaders(false), 
  });
  return handleResponse(response);
};

export const deleteGmailAccount = async (integrationId) => {
  const response = await fetch(`${GMAIL_BASE_URL}/accounts/${integrationId}`, {
    method: 'DELETE',
    headers: getHeaders(false),
  });
  return handleResponse(response);
};

export const executeGmailOperation = async (operation, payload) => {
  // Map the operation name to its specific endpoint
  const endpointMap = {
    // Email Fetching
    fetch_emails: 'fetch_emails',
    get_email_body: 'get_email_body',
    // Attachment APIs
    list_attachments: 'list_attachments',
    download_attachment: 'download_attachment',
    // Send Email APIs
    send_email: 'send_email',
    // Email Management
    mark_as_read: 'mark_as_read',
    flag_email: 'flag_email',
    delete_email: 'delete_email',
    move_email: 'move_email',
    // Calendar/Meeting APIs
    schedule_meeting: 'schedule_meeting',
    get_meeting_details: `meeting/${payload.event_id}`, // Special case for GET
    update_meeting: `meeting/${payload.event_id}`,     // Special case for PUT
    delete_meeting: `meeting/${payload.event_id}`,     // Special case for DELETE
  };

  const endpoint = endpointMap[operation];
  if (!endpoint) throw new Error(`Unknown Gmail operation: ${operation}`);
  
  const url = `${GMAIL_BASE_URL}/${endpoint}`;
  let method = 'POST'; // Default method
  let body = JSON.stringify(payload);

  // Handle special cases for meeting details (GET, PUT, DELETE)
  if (operation === 'get_meeting_details') {
    method = 'GET';
    // Append integration_id as a query parameter for GET request
    const fullUrl = `${url}?integration_id=${payload.integration_id}`;
    return handleResponse(await fetch(fullUrl, { method, headers: getHeaders(false) }));
  }
  if (operation === 'update_meeting') {
    method = 'PUT';
  }
  if (operation === 'delete_meeting') {
    method = 'DELETE';
    // Append params to URL for DELETE
    const params = new URLSearchParams({
        integration_id: payload.integration_id,
        send_cancellations: payload.send_cancellations || true
    });
    const fullUrl = `${url}?${params.toString()}`;
    return handleResponse(await fetch(fullUrl, { method, headers: getHeaders(false) }));
  }

  // Standard POST/PUT requests
  const response = await fetch(url, {
    method,
    headers: getHeaders(),
    body,
  });
  return handleResponse(response);
};

