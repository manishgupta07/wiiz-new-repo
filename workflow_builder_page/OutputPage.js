// src/pages/OutputPage.js

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import * as apiService from './services/apiService';
import './OutputPage.css';
import { FaArrowLeft, FaCheckCircle, FaExclamationTriangle, FaInfoCircle, FaSpinner, FaChevronDown, FaChevronRight, FaExpand, FaCompress, FaDownload, FaFilePdf, FaFileWord } from 'react-icons/fa';
import { FiClock, FiRefreshCw } from 'react-icons/fi';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import { saveAs } from 'file-saver';
import { nodeCategories } from './nodeData';


// Helper: Detects if a string is a Markdown table
const isMarkdownTable = (text) => {
  if (typeof text !== 'string') return false;
  const lines = text.trim().split('\n');
  if (lines.length < 2) return false;
  const header = lines[0].trim();
  const separator = lines[1].trim();
  return (
    header.startsWith('|') &&
    header.endsWith('|') &&
    separator.startsWith('|') &&
    separator.endsWith('|') &&
    separator.includes('---')
  );
};

// --- NEW HELPER: Extracts only the table part from a larger string ---
const extractTableFromString = (text) => {
  if (typeof text !== 'string') return null;
  const lines = text.split('\n');
  const tableLines = [];
  let tableStarted = false;

  for (const line of lines) {
    const trimmedLine = line.trim();
    // A table line must start and end with a pipe
    if (trimmedLine.startsWith('|') && trimmedLine.endsWith('|')) {
      tableStarted = true;
      tableLines.push(trimmedLine);
    } else if (tableStarted) {
      // Once the table starts, we stop if we hit a line that's not part of it
      break; 
    }
  }

  if (tableLines.length < 2) return null; // Not a valid table (no header/separator)
  return tableLines.join('\n');
};

// --- NEW HELPER: Extracts the header text before the table ---
const extractHeaderTextFromString = (text) => {
  if (typeof text !== 'string') return null;
  const lines = text.split('\n');
  const headerLines = [];

  for (const line of lines) {
    const trimmedLine = line.trim();
    if (trimmedLine.startsWith('|') && trimmedLine.endsWith('|')) {
      // Stop when the table begins
      break;
    }
    // Filter out useless lines
    if (trimmedLine && !trimmedLine.startsWith('[OCR Results]')) {
      headerLines.push(trimmedLine);
    }
  }

  return headerLines.length > 0 ? headerLines.join('\n') : null;
};


// Helper: Renders a Markdown table string as an HTML table
const MarkdownTableRenderer = ({ markdown }) => {
  const parseMarkdownTable = (md) => {
    try {
      const lines = md.trim().split('\n').filter(line => line.trim() !== '');
      if (lines.length < 2) return null;
      const parseRow = (rowString) =>
        rowString.trim().slice(1, -1).split('|').map(cell => cell.trim());
      const headers = parseRow(lines[0]);
      const rows = lines.slice(2).map(parseRow);
      if (headers.length === 0) return null;
      return { headers, rows };
    } catch (error) {
      console.error("Failed to parse markdown table:", error);
      return null;
    }
  };
  const tableData = parseMarkdownTable(markdown);
  if (!tableData) {
    return <pre><code>{markdown}</code></pre>;
  }
  return (
    <div className="table-container">
      <table className="markdown-table">
        <thead><tr>{tableData.headers.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>
          {tableData.rows.map((row, i) => (
            <tr key={i}>{row.map((cell, j) => <td key={j} dangerouslySetInnerHTML={{ __html: cell.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// --- NEW COMPONENT: A dedicated viewer for complex OCR results ---
const OcrResultViewer = ({ ocrText }) => {
  const headerText = extractHeaderTextFromString(ocrText);
  const tableMarkdown = extractTableFromString(ocrText);

  return (
    <div className="ocr-result-viewer">
      {headerText && (
        <div className="ocr-header-content">
          <h4>Extracted Document Header</h4>
          <pre>{headerText}</pre>
        </div>
      )}
      {tableMarkdown ? (
        <div className="ocr-table-content">
          <h4>Extracted Table Data</h4>
          <MarkdownTableRenderer markdown={tableMarkdown} />
        </div>
      ) : (
        // Fallback if no table could be extracted
        <pre className="json-viewer"><code>{ocrText}</code></pre>
      )}
    </div>
  );
};


// --- MODIFIED HELPER: JsonViewer now intelligently dispatches to the correct renderer ---
const JsonViewer = ({ data }) => {
  let parsedData;
  if (typeof data === 'string') {
    try {
      parsedData = JSON.parse(data);
    } catch (e) {
      if (isMarkdownTable(data)) {
        return <MarkdownTableRenderer markdown={data} />;
      }
      return <pre className="json-viewer"><code>{data}</code></pre>;
    }
  } else {
    parsedData = data;
  }

  // Check for the specific output structure of the File Creation Node
  if (
    parsedData &&
    typeof parsedData === 'object' &&
    parsedData.parameters &&
    typeof parsedData.parameters.s3_url === 'string'
  ) {
    const url = parsedData.parameters.s3_url;
    const title = parsedData.parameters.title || 'Download File';
    const filename = url.substring(url.lastIndexOf('/') + 1);

    return (
      <div className="file-download-container">
        <a href={url} target="_blank" rel="noopener noreferrer" download={filename} className="file-download-link">
          <FaDownload />
          <span>{title}</span>
        </a>
        <p className="download-url-hint">
          URL: <a href={url} target="_blank" rel="noopener noreferrer" title={url}>{url}</a>
        </p>
      </div>
    );
  }

  // --- MODIFIED: Check for complex OCR output and delegate to the new OcrResultViewer ---
  const potentialOcrKeys = ['node_output', 'text_output', 'ocr_result'];
  for (const key of potentialOcrKeys) {
    if (
      parsedData &&
      typeof parsedData === 'object' &&
      parsedData !== null &&
      parsedData[key] &&
      typeof parsedData[key] === 'string'
    ) {
      const ocrText = parsedData[key];
      // If we can find a table inside this text, use the dedicated viewer
      if (extractTableFromString(ocrText)) {
        return <OcrResultViewer ocrText={ocrText} />;
      }
      // If it's just a regular string that happens to be a markdown table
      if (isMarkdownTable(ocrText)) {
         return <MarkdownTableRenderer markdown={ocrText} />;
      }
    }
  }

  // Fallback to pretty-printing the entire JSON object
  const content = JSON.stringify(parsedData, null, 2);
  return (
    <pre className="json-viewer">
      <code>{content}</code>
    </pre>
  );
};


// Summary Card component (no changes)
const ExecutionSummaryCard = ({ status, logs, getFriendlyNodeName }) => {
  if (!status || status === 'running') {
    return null;
  }
  const isError = status === 'error';
  const firstError = logs?.find(log => log.status === 'error');
  const nodeName = getFriendlyNodeName(firstError?.node || 'unknown');
  const title = isError ? 'Execution Failed' : 'Execution Succeeded';
  const message = isError
    ? `The workflow stopped because an error occurred at the '${nodeName}' node.`
    : 'The workflow completed all steps successfully.';
  const Icon = isError ? FaExclamationTriangle : FaCheckCircle;
  return (
    <div className={`summary-card ${status}`} id="summary-card-for-export">
      <Icon className="summary-icon" />
      <div className="summary-text">
        <h4>{title}</h4>
        <p>{message}</p>
      </div>
    </div>
  );
};


const OutputPage = () => {
  const { workflowId, executionId } = useParams();
  const [searchParams] = useSearchParams();
  const [executionData, setExecutionData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [retries, setRetries] = useState(0);
  const MAX_RETRIES = 15;
  const POLLING_INTERVAL = 3000;

  const [expandedLogs, setExpandedLogs] = useState({});
  const workflowName = searchParams.get('name') || 'Workflow';
  const pollTimerRef = useRef(null);
  const [isDownloadDropdownOpen, setIsDownloadDropdownOpen] = useState(false);

  const nodeNameMap = useMemo(() => {
    const map = {};
    nodeCategories.forEach(category => {
      category.items.forEach(item => {
        const backendId = item.id.replace(/([A-Z])/g, "_$1").toLowerCase();
        map[backendId] = item.title;
        map[backendId.replace(/^_/, '')] = item.title;
      });
    });
    return map;
  }, []);

  const getFriendlyNodeName = (backendName) => {
    if (!backendName) return 'Unknown Node';
    if (nodeNameMap[backendName]) {
      return nodeNameMap[backendName];
    }
    const match = backendName.match(/^(.*?)_(\d+)$/);
    if (match && match[1] && nodeNameMap[match[1]]) {
      return nodeNameMap[match[1]];
    }
    return backendName.replace(/_/g, ' ').trim().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };


  useEffect(() => {
    if (executionData?.execution_log) {
      const initialExpandedState = executionData.execution_log.reduce((acc, _, index) => {
        acc[index] = true;
        return acc;
      }, {});
      setExpandedLogs(initialExpandedState);
    }
  }, [executionData]);

  useEffect(() => {
    document.title = `${workflowName} - Execution Output`;
        const fetchLogs = async () => {
      if (retries >= MAX_RETRIES) {
        setError('Polling timed out. The server did not return a final status for the execution.');
        setLoading(false);
        return;
      }
      try {
        const response = await apiService.getExecutionLogs(workflowId, executionId);

        // Case 1: The execution has started and logs are available.
        if (response.status === 'success' && response.data) {
          setExecutionData(response.data);
          const executionStatus = response.data.execution_status;
          // If the workflow is finished (success/error), stop polling.
          if (executionStatus === 'success' || executionStatus === 'error') {
            setLoading(false);
            if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
          } else {
            // Otherwise, it's still running, so poll again.
            setRetries(prev => prev + 1);
            pollTimerRef.current = setTimeout(fetchLogs, POLLING_INTERVAL);
          }
        } 
        // --- THIS IS THE FIX ---
        // Case 2: The execution hasn't written logs yet. This is NOT an error.
        // We check for the specific message and retry.
        else if (response.status === 'error' && response.message?.includes('No logs found')) {
            setRetries(prev => prev + 1);
            pollTimerRef.current = setTimeout(fetchLogs, POLLING_INTERVAL);
        }
        // Case 3: A different, unexpected error occurred. This IS an error.
        else {
          throw new Error(response.message || 'API returned an unexpected response.');
        }
      } catch (err) {
        // This catch block now handles network errors or the final error from Case 3.
        // We also keep the original 404 retry logic as a fallback.
        if (err.message.includes('404') && retries < MAX_RETRIES) {
          setRetries(prev => prev + 1);
          pollTimerRef.current = setTimeout(fetchLogs, POLLING_INTERVAL);
        } else {
          setError(err.message || 'An unexpected error occurred while fetching logs.');
          setLoading(false);
        }
      }
    };
    if (!workflowId || !executionId) {
      setError('Workflow ID or Execution ID is missing from the URL.');
      setLoading(false);
      return;
    }
    fetchLogs();
    return () => {
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workflowId, executionId]);

  const handleDownloadPdf = async () => {
    setIsDownloadDropdownOpen(false);
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageMargin = 15;
    const pageWidth = pdf.internal.pageSize.getWidth() - 2 * pageMargin;
    let yPosition = 20;

    pdf.setFontSize(22).setFont(undefined, 'bold');
    pdf.text(workflowName, pageMargin, yPosition);
    yPosition += 8;
    pdf.setFontSize(14).setFont(undefined, 'normal');
    pdf.text('Execution Output', pageMargin, yPosition);
    yPosition += 15;

    pdf.setFontSize(10).setFont(undefined, 'bold');
    pdf.text('Overall Status:', pageMargin, yPosition);
    pdf.setFont(undefined, 'normal');
    pdf.text(executionData.execution_status, pageMargin + 30, yPosition);
    yPosition += 6;
    pdf.text('Workflow ID:', pageMargin, yPosition, { fontStyle: 'bold' });
    pdf.text(workflowId, pageMargin + 30, yPosition);
    yPosition += 6;
    pdf.text('Execution ID:', pageMargin, yPosition, { fontStyle: 'bold' });
    pdf.text(executionId, pageMargin + 30, yPosition);
    yPosition += 6;
    pdf.text('Recorded At:', pageMargin, yPosition, { fontStyle: 'bold' });
    pdf.text(new Date(executionData.record_datetime).toLocaleString(), pageMargin + 30, yPosition);
    yPosition += 15;

    const summaryCard = document.getElementById('summary-card-for-export');
    if (summaryCard) {
      const canvas = await html2canvas(summaryCard, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const imgProps = pdf.getImageProperties(imgData);
      const imgHeight = (imgProps.height * pageWidth) / imgProps.width;
      pdf.addImage(imgData, 'PNG', pageMargin, yPosition, pageWidth, imgHeight);
      yPosition += imgHeight + 10;
    }

    pdf.setFontSize(16).setFont(undefined, 'bold');
    pdf.text('Execution Log Timeline', pageMargin, yPosition);
    yPosition += 10;

    if (executionData.execution_log?.length > 0) {
      for (const log of executionData.execution_log) {
        if (yPosition > 270) {
          pdf.addPage();
          yPosition = 20;
        }
        pdf.setFontSize(12).setFont(undefined, 'bold');
        pdf.text(`Node: ${getFriendlyNodeName(log.node)} (${log.status})`, pageMargin, yPosition);
        yPosition += 6;

        pdf.setFontSize(9).setFont(undefined, 'normal');
        pdf.text(`Timestamp: ${new Date(log.timestamp).toLocaleString()}`, pageMargin, yPosition);
        yPosition += 8;

        const outputText = JSON.stringify(log.output, null, 2);
        const splitText = pdf.splitTextToSize(outputText, pageWidth);

        pdf.setFont('Courier', 'normal').setFontSize(8);
        pdf.text(splitText, pageMargin, yPosition);
        yPosition += (splitText.length * 3.5) + 8;
      }
    }

    pdf.save(`${workflowName}_Execution_${executionId}.pdf`);
  };

  const handleDownloadDocx = async () => {
    setIsDownloadDropdownOpen(false);
    const formatJson = (data) => JSON.stringify(data, null, 2).split('\n');
    const children = [
      new Paragraph({ text: workflowName, heading: HeadingLevel.TITLE }),
      new Paragraph({ text: "Execution Output", heading: HeadingLevel.HEADING_1 }),
      new Paragraph({ text: `Overall Status: ${executionData.execution_status}`, style: "ListParagraph" }),
      new Paragraph({ text: `Workflow ID: ${workflowId}`, style: "ListParagraph" }),
      new Paragraph({ text: `Execution ID: ${executionId}`, style: "ListParagraph" }),
      new Paragraph({ text: `Recorded At: ${new Date(executionData.record_datetime).toLocaleString()}`, style: "ListParagraph" }),
      new Paragraph({ text: "" }),
      new Paragraph({ text: "Execution Log Timeline", heading: HeadingLevel.HEADING_2 }),
    ];

    if (executionData.execution_log?.length > 0) {
      executionData.execution_log.forEach(log => {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: `Node: ${getFriendlyNodeName(log.node)} (${log.status})`, bold: true })],
            heading: HeadingLevel.HEADING_3,
            spacing: { before: 200, after: 100 }
          }),
          new Paragraph({ text: `Timestamp: ${new Date(log.timestamp).toLocaleString()}` }),
          new Paragraph({ text: "Output:", alignment: AlignmentType.LEFT, spacing: { before: 100 } }),
          ...formatJson(log.output).map(line => new Paragraph({
            children: [new TextRun({ text: line, font: { name: 'Courier New' }, size: 18 })],
            indent: { left: 720 },
          }))
        );
      });
    }

    const doc = new Document({ sections: [{ children }] });
    Packer.toBlob(doc).then(blob => {
      saveAs(blob, `${workflowName}_Execution_${executionId}.docx`);
    });
  };

  const toggleLogEntry = (index) => {
    setExpandedLogs(prev => ({ ...prev, [index]: !prev[index] }));
  };

  const expandAllLogs = () => {
    if (!executionData?.execution_log) return;
    setExpandedLogs(executionData.execution_log.reduce((acc, _, i) => ({ ...acc, [i]: true }), {}));
  };

  const collapseAllLogs = () => {
    setExpandedLogs({});
  };

  const renderStatusBadge = (status) => {
    switch (status) {
      case 'success':
        return <span className="status-badge success"><FaCheckCircle /> Success</span>;
      case 'error':
        return <span className="status-badge error"><FaExclamationTriangle /> Error</span>;
      case 'running':
        return <span className="status-badge running"><FiRefreshCw className="spinner-icon" /> Running</span>;
      default:
        return <span className="status-badge unknown"><FaInfoCircle /> {status || 'Unknown'}</span>;
    }
  };

  return (
    <div className="output-page-container">
      <header className="output-header">
        <button className="back-button" onClick={() => window.close()} title="Close Tab"><FaArrowLeft /></button>
        <div className="header-title">
          <h1>{workflowName}</h1>
          <p>Execution Output</p>
          <div className="header-actions">
            <div className="download-dropdown-container">
              <button
                className="download-button"
                onClick={() => setIsDownloadDropdownOpen(!isDownloadDropdownOpen)}
                disabled={loading || error || !executionData}
              >
                <FaDownload /> Download
              </button>
              {isDownloadDropdownOpen && (
                <div className="download-dropdown-menu">
                  <button onClick={handleDownloadPdf}><FaFilePdf /> As PDF</button>
                  <button onClick={handleDownloadDocx}><FaFileWord /> As DOCX</button>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="header-meta">
          <div className="meta-item"><strong>Overall Status:</strong>{renderStatusBadge(executionData?.execution_status || 'running')}</div>
          <div className="meta-item"><strong>Workflow ID:</strong> <span>{workflowId}</span></div>
          <div className="meta-item"><strong>Execution ID:</strong> <span>{executionId}</span></div>
          <div className="meta-item"><strong><FiClock /> Recorded At:</strong><span>{executionData ? new Date(executionData.record_datetime).toLocaleString() : 'Waiting for data...'}</span></div>
        </div>
      </header>
      <main className="output-content">
        {loading ? (
          <div className="main-content-loader">
            <FaSpinner className="spinner" size={40} />
            <h4>Execution in progress...</h4>
          </div>
        ) : error ? (
          <div className="main-content-error"><FaExclamationTriangle size={40} color="#c53030" /><h3>An Error Occurred</h3><p>{error}</p></div>
        ) : (
          <>
            <ExecutionSummaryCard status={executionData.execution_status} logs={executionData.execution_log} getFriendlyNodeName={getFriendlyNodeName} />
            <div className="timeline-header">
              <h2>Execution Log Timeline</h2>
              {executionData.execution_log?.length > 0 && (
                <div className="timeline-controls"><button onClick={expandAllLogs}><FaExpand /> Expand All</button><button onClick={collapseAllLogs}><FaCompress /> Collapse All</button></div>
              )}
            </div>
            <div className="log-timeline" id="log-timeline-for-export">
              {executionData.execution_log?.length > 0 ? (
                executionData.execution_log.map((log, index) => (
                  <div key={index} className={`log-entry ${log.status}`}>
                    <div className="log-entry-header" onClick={() => toggleLogEntry(index)}>
                      <div className="log-node-title">{renderStatusBadge(log.status)}<h3>{getFriendlyNodeName(log.node)}</h3></div>
                      <div className="log-header-right"><span className="log-timestamp">{new Date(log.timestamp).toLocaleString()}</span><span className="log-toggle-icon">{expandedLogs[index] ? <FaChevronDown /> : <FaChevronRight />}</span></div>
                    </div>
                    {expandedLogs[index] && (
                      <div className="log-entry-body"><h4>Node Output:</h4><JsonViewer data={log.output} /></div>
                    )}
                  </div>
                ))
              ) : (
                <div className="no-logs-message"><p>No individual node logs were recorded for this execution.</p></div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default OutputPage;