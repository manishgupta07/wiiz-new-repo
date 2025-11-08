// src/components/CustomEdge.js
import React from 'react';
import { BaseEdge, getSmoothStepPath } from 'reactflow';
import './CustomEdge.css';

const CustomEdge = ({
  id, 
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  selected,
  data,
}) => {
  // --- MODIFIED: Capture the labelX and labelY returned from getBezierPath ---
 const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });


  const handleDelete = (evt) => {
    evt.stopPropagation();
    if (data && data.onDeleteEdge) {
      data.onDeleteEdge(id);
    }
  };

  return (
    <>
      <BaseEdge path={edgePath} markerEnd={markerEnd} style={style} />
      <foreignObject
        width={24} // A little bigger than the button for an easier click target
        height={24}
        // --- MODIFIED: Use labelX and labelY for positioning ---
        x={labelX - 12} // Center the 24x24 object
        y={labelY - 12} // Center the 24x24 object
        className="edgebutton-foreignobject"
        requiredExtensions="http://www.w3.org/1999/xhtml"
      >
        {selected && (
          <button className="edgebutton" onClick={handleDelete}>
            ×
          </button>
        )}
      </foreignObject>
    </>
  );
};

export default CustomEdge;