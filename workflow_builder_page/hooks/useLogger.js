// src/hooks/useLogger.js

import { useState, useCallback } from 'react';

const getFormattedTimestamp = () => {
  return new Date().toLocaleTimeString('en-US', {
    hour12: true,
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });
};

export const useLogger = () => {
  const [logs, setLogs] = useState([]);

  const addLog = useCallback((message, type = 'info') => {
    const newLog = {
      id: Date.now() + Math.random(), // Simple unique ID
      timestamp: getFormattedTimestamp(),
      type,
      message,
    };
    setLogs(prevLogs => [...prevLogs, newLog]);
  }, []);

  return { logs, addLog };
};