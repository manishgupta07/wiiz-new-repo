// src/components/nodeData.js

import React from 'react';
// --- MODIFIED: Icons are already available ---
import { PiTextT, PiBrain, PiFileText, PiGitBranch, PiPuzzlePiece, PiArrowsSplit, PiDatabase, PiScissors, PiFile, PiSparkle, PiWebhooksLogo, PiShieldCheck, PiTimer, PiBracketsCurly, PiMagnifyingGlass, PiSpeakerHigh, PiScan, PiShield, PiRobot, PiMicrosoftOutlookLogo, PiGoogleLogo  } from 'react-icons/pi';

// Defines the icons and brand colors for each node category.
export const iconMap = {
  'Input/Output': { icon: <PiFile size={22} style={{ color: '#10b981' }} />, color: '#10b981' },
  'Agents': { icon: <PiRobot size={22} style={{ color: '#0ea5e9' }} />, color: '#0ea5e9' },
  'LLM Models': { icon: <PiBrain size={22} style={{ color: '#a855f7' }} />, color: '#a855f7' },
  'Embeddings': { icon: <PiBracketsCurly size={22} style={{ color: '#6366f1' }} />, color: '#6366f1' },
  'AI Services': { icon: <PiSparkle size={22} style={{ color: '#f59e0b' }} />, color: '#f59e0b' },
  'VLM': { icon: <PiScan size={22} style={{ color: '#f97316' }} />, color: '#f97316' },
  'Data Processing': { icon: <PiArrowsSplit size={22} style={{ color: '#3b82f6' }} />, color: '#3b82f6' },
  'Tools': { icon: <PiPuzzlePiece size={22} style={{ color: '#64748b' }} />, color: '#64748b' },
  'Integrations': { icon: <PiPuzzlePiece size={22} style={{ color: '#0078D4' }} />, color: '#0078D4' }, // Changed to a more generic icon
  'Vector Stores': { icon: <PiDatabase size={22} style={{ color: '#ef4444' }} />, color: '#ef4444' },
  'Databases': { icon: <PiDatabase size={22} style={{ color: '#6b7280' }} />, color: '#6b7280' },
  'Conditional Logic': { icon: <PiGitBranch size={22} style={{ color: '#ec4899' }} />, color: '#ec4899' },
  'Validators': { icon: <PiShieldCheck size={22} style={{ color: '#14b8a6' }} />, color: '#14b8a6' },
  'Guardrails': { icon: <PiShield size={22} style={{ color: '#f97316' }} />, color: '#f97316' },
  'Chunking': { icon: <PiScissors size={22} style={{ color: '#0ea5e9' }} />, color: '#0ea5e9' },
  'Triggers': { icon: <PiWebhooksLogo size={22} style={{ color: '#f97316' }} />, color: '#f97316' },
  'Utilities': { icon: <PiPuzzlePiece size={22} style={{ color: '#64748b' }} />, color: '#64748b' },
  'Default': { icon: <PiPuzzlePiece size={22} style={{ color: '#64748b' }} />, color: '#64748b' }
};

// Defines all available nodes, grouped by category. This is used by LeftPanel.
export const nodeCategories = [
  {
    category: 'File I/O',
    items: [
      { id: 'fileIONode', title: 'File Extract Node', subtitle: 'Extracts text from PDF, DOCX, URL etc.' },
      { id: 'upload_node', title: 'File Upload', subtitle: 'Uploads files or selects from KB' },
      // { id: 'FinancialReportNode', title: 'File Creation Node', subtitle: 'Generates a Document' },

      { id: 'ReportNode', title: 'File Creation Node', subtitle: 'Generates a PDF or DOCX document' },

      { id: 'outputNode', title: 'Output Node', subtitle: 'Marks the end of a workflow path' },
    ],
  },
  {
    category: 'Agents',
    items: [
      { id: 'aiAgentNode', title: 'AI Agent', subtitle: 'Agent with memory & tools' },
    ],
  },
  {
    category: 'Triggers',
    items: [
      { id: 'inputNode', title: 'Chat Trigger', subtitle: 'Provides initial text input' },
      { id: 'webhookTriggerNode', title: 'Webhook Trigger', subtitle: 'Starts workflow from an HTTP call' },
      { id: 'scheduleTriggerNode', title: 'Schedule Trigger', subtitle: 'Starts workflow on a schedule' },
    ],
  },
  {
    category: 'LLM Models',
    items: [
      { id: 'openAiGptNode', title: 'OpenAI GPT', subtitle: 'GPT-3.5, GPT-4' },
      { id: 'groqNode', title: 'Groq', subtitle: 'High-speed LLMs' },
      { id: 'bytePlusNode', title: 'BytePlus Skylark', subtitle: 'BytePlus MAAS models' },
    ],
  },
  {
    category: 'Embeddings',
    items: [
      { id: 'openAiEmbeddingNode', title: 'OpenAI Embedding', subtitle: 'Text embeddings from OpenAI' },
      { id: 'bytePlusEmbeddingNode', title: 'BytePlus Embedding', subtitle: 'Text embeddings from BytePlus' },
      { id: 'embeddingNode', title: 'Sentence Transformer', subtitle: 'Local text embeddings' },

    ],
  },
  {
    category: 'AI Services',
    items: [
      { id: 'itiNode', title: 'Image to Image', subtitle: 'Modify images with prompts' },
      { id: 'ocrNode', title: 'OCR', subtitle: 'Extract text from images' },
      { id: 'textToSpeechNode', title: 'Text To Speech', subtitle: 'Convert text into audio' },
      { id: 'speechToTextNode', title: 'Speech-to-Text', subtitle: 'Transcribe audio into text' },
    ],
  },
  {
    category: 'VLM',
    items: [
      { id: 'vlmNode', title: 'VLM', subtitle: 'Analyze images with text prompts' },
    ],
  },
  {
    category: 'Chunking',
    items: [
      { id: 'chunkingNode', title: 'Chunking', subtitle: 'Splits text into smaller chunks' },
    ],
  },
  {
    category: 'Data Processing',
    items: [
      { id: 'apiNode', title: 'API Call', subtitle: 'Call any external REST API' },
      { id: 'filterNode', title: 'Filter', subtitle: 'Mask or whitelist text content' },
    ],
  },
  {
    category: 'Agent Tools',
    items: [
      { id: 'apiCallToolNode', title: 'API Call Tool', subtitle: 'Agent tool for REST APIs' },
      { id: 'wikipediaScraperToolNode', title: ' Web Scrapper Tool', subtitle: 'Agent tool to scrape Wikipedia' },
      { id: 'ocrToolNode', title: 'OCR Tool', subtitle: 'Agent tool to extract text from images' },
      // { id: 'mcpToolNode', title: 'MCP Node', subtitle: 'Agent tool for custom MCPs' },
      { id: 'outlookToolNode', title: 'Outlook Tool', subtitle: 'Agent tool to send emails' },
      { id: 'universalMcpAdapterNode', title: 'MCP Tool', subtitle: 'Connect to any MCP tool' },
      { id: 'aiAgentToolNode', title: 'AI Agent Tool', subtitle: 'A sub-agent that can use other tools' },
      

    ],
  },
    {
    category: 'Integrations',
    items: [
      { id: 'outlookNode', title: 'Outlook', subtitle: 'Manage emails and calendars', icon: <PiMicrosoftOutlookLogo size={22} style={{ color: '#0078D4' }} /> },
      
      { id: 'gmailNode', title: 'Gmail', subtitle: 'Manage emails, calendar, and more', icon: <PiGoogleLogo size={22} style={{ color: '#ea4335' }} /> },
      
      { id: 'jupyterExecutorNode', title: 'Jupyter Executor', subtitle: 'Executes a Jupyter Notebook' },
    ],
  },
  {
    category: 'Vector Stores',
    items: [
      { id: 'milvusNode', title: 'Milvus', subtitle: 'Vector Database' },
      { id: 'qdrantNode', title: 'Qdrant', subtitle: 'Vector Database' },
      { id: 'pineconeNode', title: 'Pinecone', subtitle: 'Vector Database' },
      { id: 'weaviateNode', title: 'Weaviate', subtitle: 'Vector Database' },
    ],
  },
  {
    category: 'Databases',
    items: [
      { id: 'MySQLNode', title: 'MySQL', subtitle: 'MySQL database operations' },
      { id: 'pgSqlNode', title: 'PostgreSQL', subtitle: 'PostgreSQL database operations' },
      { id: 'mongoDbNode', title: 'MongoDB', subtitle: 'MongoDB database operations' },
      { id: 'supabaseNode', title: 'Supabase', subtitle: 'Supabase database operations' },
    ],
  },
  {
    category: 'Conditional Logic',
    items: [
      { id: 'IfNode', title: 'If/Else', subtitle: 'Branch on conditions' },
       { id: 'switchNode', title: 'Switch', subtitle: 'Route based on case matching' }, 
      { id: 'matchNode', title: 'Match', subtitle: 'Advanced pattern matching' },
    ],
  },
  {
    category: 'Validators',
    items: [
      { id: 'toxicityValidatorNode', title: 'Toxicity Validator', subtitle: 'Check text for harmful content' },
      { id: 'promptValidatorNode', title: 'Prompt Validator', subtitle: 'Validate LLM prompts' },
      { id: 'policyEnforcementNode', title: 'Policy Enforcement', subtitle: 'Check against required policies' },
    ],
  },
  {
    category: 'Guardrails',
    items: [
      { id: 'promptGuardrailNode', title: 'Prompt Guardrail', subtitle: 'Validates user prompts' },
      { id: 'generationGuardrailNode', title: 'Generation Guardrail', subtitle: 'Validates LLM outputs' },
      { id: 'inputGuardrailNode', title: 'Input Guardrail', subtitle: 'Applies policies to text inputs' },
      { id: 'retrievalGuardrailNode', title: 'Retrieval Guardrail', subtitle: 'Validates retrieved data' },
    ],
  },
  
  {
    category: 'Utilities',
    items: [
      { id: 'delayNode', title: 'Delay', subtitle: 'Pause workflow for a set time' },
    ],
  }
];