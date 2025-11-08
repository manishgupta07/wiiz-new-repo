



// src/components/SwitchNodePanel.js
import React from 'react';
import { FiPlus, FiTrash2 } from 'react-icons/fi';

// This component can be expanded further, but for now, a simple select works.
const OperatorSelector = ({ value, onChange }) => {
    const operatorGroups = [
        { group_name: "Comparison", options: ["equals", "not_equals", "greater_than", "less_than", "greater_than_or_equal", "less_than_or_equal"] },
        { group_name: "Text", options: ["contains", "not_contains", "starts_with", "ends_with", "regex_match"] },
        { group_name: "Empty", options: ["is_empty", "is_not_empty"] },
        { group_name: "Array", options: ["in_list", "not_in_list"] }
    ];

    return (
        <select value={value} onChange={onChange}>
            {operatorGroups.map(group => (
                <optgroup label={group.group_name} key={group.group_name}>
                    {group.options.map(op => <option key={op} value={op}>{op}</option>)}
                </optgroup>
            ))}
        </select>
    );
};

const SwitchNodePanel = ({ node, onNodeDataChange }) => {
    // --- FIX: REMOVED the stale `config` and `cases` constants from here ---

    const handleConfigChange = (newConfig) => {
        onNodeDataChange(node.id, { config: newConfig });
    };

    const handleCaseChange = (index, field, value) => {
        // --- FIX: Get the most up-to-date config and cases directly from props ---
        const currentConfig = node.data.config || { cases: [] };
        const currentCases = currentConfig.cases || [];
        
        const newCases = [...currentCases];
        newCases[index] = { ...newCases[index], [field]: value };
        handleConfigChange({ ...currentConfig, cases: newCases });
    };

    const addCase = () => {
        // --- FIX: Get up-to-date data from props ---
        const currentConfig = node.data.config || { cases: [] };
        const currentCases = currentConfig.cases || [];
        
        const newCase = { value1: '', operator: 'equals', value2: '', type: 'string' };
        handleConfigChange({ ...currentConfig, cases: [...currentCases, newCase] });
    };

    const removeCase = (index) => {
        // --- FIX: Get up-to-date data from props ---
        const currentConfig = node.data.config || { cases: [] };
        const currentCases = currentConfig.cases || [];

        const newCases = currentCases.filter((_, i) => i !== index);
        handleConfigChange({ ...currentConfig, cases: newCases });
    };

    const operatorsThatNeedValue2 = ["is_empty", "is_not_empty"];

    // --- NEW: Drag handler to allow dropping ---
    const handleDragOver = (e) => {
        e.preventDefault();
    };

    // --- NEW: Drop handler to process dropped data ---
    const handleDropOnCaseInput = (event, index, field) => {
        event.preventDefault();
        let droppedData = '';
        // Check for node output path first
        droppedData = event.dataTransfer.getData('application/json-path');
        // Then check for knowledge base file data
        if (!droppedData) {
            const kbFileData = event.dataTransfer.getData('application/json');
            if (kbFileData) {
                try {
                    const fileObject = JSON.parse(kbFileData);
                    if (fileObject && fileObject.file_url) {
                        droppedData = fileObject.file_url;
                    }
                } catch (e) { console.error("Could not parse dropped file data.", e); }
            }
        }
        // Fallback to plain text
        if (!droppedData) {
            droppedData = event.dataTransfer.getData('text/plain');
        }
        // If any data was found, update the case value
        if (droppedData) {
            handleCaseChange(index, field, droppedData);
        }
    };

    // --- FIX: Derive cases directly from props inside the return statement ---
    const casesToRender = node.data.config?.cases || [];

    return (
        <div className="form-container switch-node-panel">
            {casesToRender.map((caseItem, index) => (
                <div key={index} className="case-row">
                    <div className="case-row-header">
                        <h5>Case {index + 1}</h5>
                        <button onClick={() => removeCase(index)} className="case-delete-btn" title="Remove Case">
                            <FiTrash2 size={16} />
                        </button>
                    </div>
                    
                    <div className="form-group">
                        <label>Input Value</label>
                        <input
                            type="text"
                            value={caseItem.value1 || ''}
                            placeholder="{{node.output}}"
                            onChange={(e) => handleCaseChange(index, 'value1', e.target.value)}
                            // --- NEW: Add drag and drop handlers ---
                            onDragOver={handleDragOver}
                            onDrop={(e) => handleDropOnCaseInput(e, index, 'value1')}
                        />
                    </div>

                    <div className="form-group">
                        <label>Operator</label>
                        <OperatorSelector
                            value={caseItem.operator || 'equals'}
                            onChange={(e) => handleCaseChange(index, 'operator', e.target.value)}
                        />
                    </div>
                    {!operatorsThatNeedValue2.includes(caseItem.operator) && (
                        <div className="form-group">
                            <label>Compare To Value</label>
                            <input
                                type="text"
                                value={caseItem.value2 || ''}
                                placeholder="Enter comparison value"
                                onChange={(e) => handleCaseChange(index, 'value2', e.target.value)}
                                // --- NEW: Add drag and drop handlers ---
                                onDragOver={handleDragOver}
                                onDrop={(e) => handleDropOnCaseInput(e, index, 'value2')}
                            />
                        </div>
                    )}
                     <div className="form-group">
                        <label>Data Type</label>
                        <select
                            value={caseItem.type || 'string'}
                            onChange={(e) => handleCaseChange(index, 'type', e.target.value)}
                        >
                            <option value="string">String</option>
                            <option value="number">Number</option>
                            <option value="integer">Integer</option>
                            <option value="boolean">Boolean</option>
                        </select>
                    </div>
                </div>
            ))}
            <button className="add-time-btn" onClick={addCase} style={{ width: '100%' }}>
                <FiPlus /> Add Case
            </button>
        </div>
    );
};

export default SwitchNodePanel;