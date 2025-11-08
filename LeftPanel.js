// src/pages/LeftPanel.js

import React, { useState, useMemo } from 'react';
import { nodeCategories, iconMap } from './nodeData';
import './LeftPanel.css';
import { FaExpand, FaCompress, FaChevronDown, FaChevronRight } from 'react-icons/fa';

const LeftPanel = ({ onNodeSelect }) => {
  const [expandedCategories, setExpandedCategories] = useState(
    nodeCategories.reduce((acc, category) => ({
      ...acc,
      [category.category]: true,
    }), {})
  );
  
  const [searchTerm, setSearchTerm] = useState('');

  const onDragStart = (event, nodeType) => {
    event.dataTransfer.setData('application/reactflow-type', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  const toggleCategory = (category) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const expandAll = () => {
    setExpandedCategories(
      nodeCategories.reduce((acc, category) => ({
        ...acc,
        [category.category]: true,
      }), {})
    );
  };

  const collapseAll = () => {
    setExpandedCategories(
      nodeCategories.reduce((acc, category) => ({
        ...acc,
        [category.category]: false,
      }), {})
    );
  };

  const filteredCategories = useMemo(() => {
    const lowercasedSearchTerm = searchTerm.trim().toLowerCase();

    if (!lowercasedSearchTerm) {
      return nodeCategories;
    }
    
    return nodeCategories.reduce((acc, category) => {
      const categoryNameMatches = category.category.toLowerCase().includes(lowercasedSearchTerm);
      if (categoryNameMatches) {
        acc.push(category);
        return acc;
      }

      const filteredItems = category.items.filter(item =>
        item.title.toLowerCase().includes(lowercasedSearchTerm)
      );

      if (filteredItems.length > 0) {
        acc.push({ ...category, items: filteredItems });
      }

      return acc;
    }, []);
  }, [searchTerm]);


  return (
    <aside className="left-panel">
      <div className="panel-controls">
        <div className="control-buttons">
          <button className="control-button" onClick={expandAll} title="Expand All">
            <FaExpand size={16} /> Expand All
          </button>
          <button className="control-button" onClick={collapseAll} title="Collapse All">
            <FaCompress size={16} /> Collapse All
          </button>
        </div>
        
        <div className="search-container">
            <input
                type="text"
                placeholder="Search nodes..."
                className="search-input"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
        </div>
      </div>

      
      {filteredCategories.map((category) => (
        <div key={category.category} className="category-section">
          <div className="category-header" onClick={() => toggleCategory(category.category)}>
            <div className="category-title-group">
              <div className="category-icon" style={{ color: iconMap[category.category]?.color || iconMap['Default'].color }}>
                {iconMap[category.category]?.icon || iconMap['Default'].icon}
              </div>
              <span>{category.category}</span>
            </div>
            <div className="category-toggle-icon">
              {expandedCategories[category.category] ? <FaChevronDown /> : <FaChevronRight />}
            </div>
          </div>
          <div className={`category-items ${expandedCategories[category.category] ? 'expanded' : 'collapsed'}`}>
            {expandedCategories[category.category] && category.items.map((item) => (
              <div
                key={item.id}
                className="node-item"
                onDragStart={(event) => onDragStart(event, item.id)}
                onClick={() => onNodeSelect(item.id)}
                draggable
              >
                <div className="node-icon" style={{ color: iconMap[category.category]?.color || iconMap['Default'].color }}>
                  {item.icon || iconMap[category.category]?.icon || iconMap['Default'].icon}
                </div>
                <div className="node-info">
                  <div className="node-title">{item.title}</div>
                  <div className="node-subtitle">{item.subtitle}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </aside>
  );
};

export default LeftPanel;