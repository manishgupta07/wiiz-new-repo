// src/components/GmailNodePanel.js

import React, { useState, useEffect } from 'react';
import { FiCpu, FiLoader, FiRefreshCw, FiSettings, FiTrash2 } from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';
import * as apiService from './services/apiService';

// This is a direct replacement for the previous placeholder component
const GmailNodePanel = ({ node, onNodeDataChange, onSetNodeOutput }) => {
  const [nodeConfig, setNodeConfig] = useState(node.data.config || {});
  const [jsonInputValues, setJsonInputValues] = useState({});
  const [connectedAccounts, setConnectedAccounts] = useState([]);
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    const fetchAccounts = async () => {
      setIsLoadingAccounts(true);
      try {
        const response = await apiService.listGmailAccounts();
        const accounts = response.accounts || [];
        setConnectedAccounts(accounts);
        // Auto-select the first account if none is selected
        if (accounts.length > 0 && !node.data.config.integration_id) {
          handleConfigChange({ target: { name: 'integration_id', value: accounts[0].integration_id } });
        }
      } catch (error) {
        console.error("Failed to fetch connected Gmail accounts:", error);
        setConnectedAccounts([]);
      } finally {
        setIsLoadingAccounts(false);
      }
    };
    fetchAccounts();
  }, [refreshTrigger, node.id]); // Re-fetch when node changes or refresh is triggered

  useEffect(() => {
    setNodeConfig(node.data.config || {});
    setJsonInputValues({}); // Clear cached JSON input values when node changes
  }, [node.data.config]);

  const handleConfigChange = (e) => {
    const { name, value } = e.target;
    let newConfig = { ...nodeConfig };

    if (name === 'operation') {
      // When changing operation, reset all other params to avoid carrying over old data
      newConfig = { integration_id: nodeConfig.integration_id, operation: value };
    } else {
      newConfig[name] = value;
    }
    
    setNodeConfig(newConfig);
    onNodeDataChange(node.id, { config: newConfig });
  };

  const handleJsonTextChange = (e) => {
    const { name, value } = e.target;
    setJsonInputValues(prev => ({ ...prev, [name]: value }));
  };

  const handleJsonTextBlur = (e) => {
    const { name, value } = e.target;
    try {
      const parsed = JSON.parse(value);
      handleConfigChange({ target: { name, value: parsed }});
    } catch (err) {
      alert(`Invalid JSON format in the '${name.replace(/_/g, ' ')}' field.`);
    }
  };

  const handleConnectNewAccount = () => {
    const authUrl = apiService.getGmailAuthorizeUrl();
    const popup = window.open(authUrl, 'GmailAuth', 'width=500,height=600');
    const interval = setInterval(() => {
      if (popup.closed) {
        clearInterval(interval);
        setRefreshTrigger(c => c + 1);
      }
    }, 500);
  };

  const handleDeleteAccount = async () => {
    const integrationId = nodeConfig.integration_id;
    if (!integrationId) return;
    const account = connectedAccounts.find(acc => acc.integration_id === integrationId);
    if (window.confirm(`Are you sure you want to disconnect the account: ${account?.username}?`)) {
      try {
        await apiService.deleteGmailAccount(integrationId);
        alert("Account disconnected successfully.");
        setRefreshTrigger(c => c + 1);
        handleConfigChange({ target: { name: 'integration_id', value: '' } });
      } catch (error) {
        alert(`Failed to disconnect account: ${error.message}`);
      }
    }
  };

  const handleTestOperation = async () => {
    if (!nodeConfig.integration_id || !nodeConfig.operation) {
      alert("Please select an account and an operation first.");
      return;
    }
    setIsTesting(true);
    try {
      const payload = { ...nodeConfig };
      const operation = payload.operation;
      delete payload.operation;
      
      const response = await apiService.executeGmailOperation(operation, payload);
      onSetNodeOutput({ node_id: node.id, node_type: 'Gmail Node', node_status: 'success', node_output: response });
      alert(`Successfully tested the '${operation}' operation! Check the "Node Output" tab for the result.`);
    } catch (error) {
      onSetNodeOutput({ node_id: node.id, node_type: 'Gmail Node', node_status: 'error', node_output: { error: error.message || 'An unknown error occurred.' } });
      alert(`Error testing operation: ${error.message}`);
    } finally {
      setIsTesting(false);
    }
  };

  const operations = [
    { label: "Email Actions", options: [
      { value: 'fetch_emails', label: 'Fetch Emails' },
      { value: 'get_email_body', label: 'Get Email Body' },
      { value: 'send_email', label: 'Send Email' },
      { value: 'mark_as_read', label: 'Mark as Read/Unread' },
      { value: 'flag_email', label: 'Star/Unstar Email' },
      { value: 'delete_email', label: 'Delete Email' },
      { value: 'move_email', label: 'Move Email' },
    ]},
    { label: "Attachment Actions", options: [
      { value: 'list_attachments', label: 'List Attachments' },
      { value: 'download_attachment', label: 'Download Attachment' },
    ]},
    { label: "Calendar Actions", options: [
      { value: 'schedule_meeting', label: 'Schedule Meeting' },
      { value: 'get_meeting_details', label: 'Get Meeting Details' },
      { value: 'update_meeting', label: 'Update Meeting' },
      { value: 'delete_meeting', label: 'Delete Meeting' },
    ]}
  ];
  
  const currentOperationLabel = operations.flatMap(g => g.options).find(op => op.value === nodeConfig.operation)?.label || '';

  const renderOperationFields = () => {
    const op = nodeConfig.operation;
    switch (op) {
      case 'fetch_emails': return (
        <>
          <div className="form-group"><label>Filters (JSON)</label><textarea name="filters" rows="5" placeholder='{ "unread": true, "label": "INBOX" }' value={jsonInputValues.filters ?? JSON.stringify(nodeConfig.filters || {}, null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div>
          <div className="form-group"><label>Limit</label><input type="number" name="limit" value={nodeConfig.limit ?? 10} onChange={handleConfigChange}/></div>
        </>
      );
      case 'get_email_body': return (
        <>
          <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange} placeholder="Enter message_id"/></div>
          <div className="form-group"><label>Include Attachments?</label><select name="include_attachments" value={nodeConfig.include_attachments ?? true} onChange={handleConfigChange}><option value={true}>Yes</option><option value={false}>No</option></select></div>
        </>
      );
      case 'send_email': return (
        <>
          <div className="form-group"><label>To (JSON Array)</label><textarea name="to" rows="2" placeholder='["recipient@example.com"]' value={jsonInputValues.to ?? JSON.stringify(nodeConfig.to || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div>
          <div className="form-group"><label>Subject</label><input type="text" name="subject" value={nodeConfig.subject || ''} onChange={handleConfigChange}/></div>
          <div className="form-group"><label>Body (HTML)</label><textarea name="body" rows="4" value={nodeConfig.body || ''} onChange={handleConfigChange}></textarea></div>
          <div className="form-group"><label>Variables (JSON)</label><textarea name="variables" rows="3" placeholder='{ "customer_name": "John" }' value={jsonInputValues.variables ?? JSON.stringify(nodeConfig.variables || {}, null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div>
        </>
      );
      case 'mark_as_read': return (
        <>
          <div className="form-group"><label>Message IDs (JSON Array)</label><textarea name="message_ids" rows="3" placeholder='["id1", "id2"]' value={jsonInputValues.message_ids ?? JSON.stringify(nodeConfig.message_ids || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div>
          <div className="form-group"><label>Mark as Read?</label><select name="is_read" value={nodeConfig.is_read ?? true} onChange={handleConfigChange}><option value={true}>Yes</option><option value={false}>No (Mark as Unread)</option></select></div>
        </>
      );
      case 'flag_email': return (
        <>
          <div className="form-group"><label>Message IDs (JSON Array)</label><textarea name="message_ids" rows="3" placeholder='["id1", "id2"]' value={jsonInputValues.message_ids ?? JSON.stringify(nodeConfig.message_ids || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div>
          <div className="form-group"><label>Star Email?</label><select name="is_starred" value={nodeConfig.is_starred ?? true} onChange={handleConfigChange}><option value={true}>Yes (Star)</option><option value={false}>No (Unstar)</option></select></div>
        </>
      );
      case 'delete_email': return (
        <>
          <div className="form-group"><label>Message IDs (JSON Array)</label><textarea name="message_ids" rows="3" placeholder='["id1", "id2"]' value={jsonInputValues.message_ids ?? JSON.stringify(nodeConfig.message_ids || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div>
          <div className="form-group"><label>Permanent Delete?</label><select name="permanent" value={nodeConfig.permanent ?? false} onChange={handleConfigChange}><option value={false}>No (Move to Trash)</option><option value={true}>Yes</option></select></div>
        </>
      );
      case 'move_email': return (
        <>
          <div className="form-group"><label>Message IDs (JSON Array)</label><textarea name="message_ids" rows="3" placeholder='["id1", "id2"]' value={jsonInputValues.message_ids ?? JSON.stringify(nodeConfig.message_ids || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div>
          <div className="form-group"><label>Destination Label</label><input type="text" name="destination_label" value={nodeConfig.destination_label || 'INBOX'} onChange={handleConfigChange} placeholder="e.g., INBOX, SPAM"/></div>
        </>
      );
      case 'list_attachments':
      case 'download_attachment': return (
        <>
          <div className="form-group"><label>Message ID</label><input type="text" name="message_id" value={nodeConfig.message_id || ''} onChange={handleConfigChange}/></div>
          {op === 'download_attachment' && <div className="form-group"><label>Attachment ID</label><input type="text" name="attachment_id" value={nodeConfig.attachment_id || ''} onChange={handleConfigChange}/></div>}
        </>
      );
      case 'schedule_meeting': return (
        <>
          <div className="form-group"><label>Title</label><input type="text" name="title" value={nodeConfig.title || ''} onChange={handleConfigChange}/></div>
          <div className="form-group"><label>Attendees (JSON Array)</label><textarea name="attendees" rows="2" placeholder='["guest@example.com"]' value={jsonInputValues.attendees ?? JSON.stringify(nodeConfig.attendees || [], null, 2)} onChange={handleJsonTextChange} onBlur={handleJsonTextBlur}></textarea></div>
          <div className="form-group"><label>Start Time</label><input type="text" name="start_time" value={nodeConfig.start_time || ''} onChange={handleConfigChange} placeholder="YYYY-MM-DDTHH:MM:SS"/></div>
          <div className="form-group"><label>End Time</label><input type="text" name="end_time" value={nodeConfig.end_time || ''} onChange={handleConfigChange} placeholder="YYYY-MM-DDTHH:MM:SS"/></div>
          <div className="form-group"><label>Timezone</label><input type="text" name="timezone" value={nodeConfig.timezone || 'Asia/Kolkata'} onChange={handleConfigChange}/></div>
        </>
      );
      case 'get_meeting_details':
      case 'update_meeting':
      case 'delete_meeting': return (
        <>
          <div className="form-group"><label>Event ID</label><input type="text" name="event_id" value={nodeConfig.event_id || ''} onChange={handleConfigChange}/></div>
          {op === 'update_meeting' && <>
            <div className="form-group"><label>Title (Optional)</label><input type="text" name="title" value={nodeConfig.title || ''} onChange={handleConfigChange}/></div>
            <div className="form-group"><label>Start Time (Optional)</label><input type="text" name="start_time" value={nodeConfig.start_time || ''} onChange={handleConfigChange} placeholder="YYYY-MM-DDTHH:MM:SS"/></div>
          </>}
        </>
      );
      default: return null;
    }
  };

  return (
    <div className="form-container">
      <div className="login-section">
        <div className="section-header-wrapper">
          <h4>Account Connection</h4>
          <button onClick={() => setRefreshTrigger(c => c + 1)} className="refresh-button" title="Refresh accounts"><FiRefreshCw size={14} /></button>
        </div>
        <div className="form-group">
          {isLoadingAccounts ? (
            <div className="kb-loading"><FiLoader className="spinner" /> Loading Accounts...</div>
          ) : connectedAccounts.length > 0 ? (
            <div className="account-display-wrapper">
              <select name="integration_id" value={nodeConfig.integration_id || ''} onChange={handleConfigChange} className="account-display-box" style={{ flexGrow: 1 }}>
                  <option value="">-- Select a Connected Account --</option>
                  {connectedAccounts.map(acc => (
                      <option key={acc.integration_id} value={acc.integration_id}>{acc.username}</option>
                  ))}
              </select>
              <button onClick={handleDeleteAccount} className="disconnect-button" title="Disconnect selected account" disabled={!nodeConfig.integration_id}><FiTrash2 size={18} /></button>
            </div>
          ) : (
            <div className="no-account-placeholder">No Gmail account connected.</div>
          )}
          <button className="login-button google" onClick={handleConnectNewAccount} style={{width: '100%', marginTop: '16px'}}>
            <FcGoogle /> Connect New Gmail Account
          </button>
        </div>
      </div>
      <hr className="agent-hr" />
      <div className="operation-header"><h4><FiSettings /> Operation</h4></div>
      <div className="form-group">
        <select name="operation" className="operation-select" value={nodeConfig.operation || ''} onChange={handleConfigChange}>
          <option value="">-- Select an Operation --</option>
          {operations.map(group => (
            <optgroup key={group.label} label={group.label}>
              {group.options.map(op => <option key={op.value} value={op.value}>{op.label}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      {nodeConfig.operation ? (
        <div className="parameters-section">
          <hr className="agent-hr" />
          <h4>Parameters for '{currentOperationLabel}'</h4>
          {renderOperationFields()}
          <button className="save-button test-operation-button" style={{width: '100%', marginTop: '20px'}} onClick={handleTestOperation} disabled={isTesting || !nodeConfig.integration_id}>
            {isTesting ? <FiLoader className="spinner" /> : <FiCpu />}
            {isTesting ? 'Testing...' : `Test '${currentOperationLabel}'`}
          </button>
        </div>
      ) : (
        <div className="parameter-placeholder"><FiSettings size={24} /><span>Select an operation to configure it.</span></div>
      )}
    </div>
  );
};

export default GmailNodePanel;