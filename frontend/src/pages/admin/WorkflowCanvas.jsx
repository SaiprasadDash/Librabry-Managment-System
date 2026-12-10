
import { useCallback, useEffect, useMemo, useState } from "react";

import {
    ReactFlow,
    Background,
    Controls,
    MiniMap,
    Handle,
    Position,
    MarkerType,
    useNodesState,
    useEdgesState
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

// ========================================
// APPROVAL NODE
// ========================================

function ApprovalNode({ data }) {
    return (
        <div className="workflow-canvas-node">
            <Handle type="target" position={Position.Left} />

            <div className="workflow-canvas-node-header">
                <span>
                    <i className="bi bi-check-circle"></i>
                    STEP {data.order}
                </span>

                {!data.readOnly && (
                    <button
                        type="button"
                        className="workflow-node-remove"
                        onClick={() => data.onRemove(data.roleId)}
                        title="Remove step"
                    >
                        <i className="bi bi-x-lg"></i>
                    </button>
                )}
            </div>

            <strong>{data.roleName}</strong>

            <small>{data.stepName}</small>

            {!data.readOnly && (
                <div className="workflow-node-order-actions">
                    <button
                        type="button"
                        onClick={() => data.onMove(data.roleId, -1)}
                        disabled={data.order === 1}
                        title="Move left"
                    >
                        <i className="bi bi-arrow-left"></i>
                    </button>

                    <button
                        type="button"
                        onClick={() => data.onMove(data.roleId, 1)}
                        disabled={data.order === data.totalSteps}
                        title="Move right"
                    >
                        <i className="bi bi-arrow-right"></i>
                    </button>
                </div>
            )}

            <Handle type="source" position={Position.Right} />
        </div>
    );
}

// ========================================
// START NODE
// ========================================

function StartNode() {
    return (
        <div className="workflow-start-node">
            <Handle type="source" position={Position.Right} />

            <i className="bi bi-play-circle-fill"></i>
            <strong>START</strong>

            <small>Request submitted</small>
        </div>
    );
}

// ========================================
// END NODE
// ========================================

function EndNode() {
    return (
        <div className="workflow-end-node">
            <Handle type="target" position={Position.Left} />

            <i className="bi bi-flag-fill"></i>
            <strong>END</strong>

            <small>Workflow completed</small>
        </div>
    );
}

// ========================================
// NODE TYPES
// ========================================

const nodeTypes = {
    approval: ApprovalNode,
    start: StartNode,
    end: EndNode
};

// ========================================
// MAIN WORKFLOW CANVAS
// ========================================

function WorkflowCanvas({
    roles = [],
    steps = [],
    onStepsChange,
    readOnly = false
}) {
    const [selectedRoleId, setSelectedRoleId] = useState("");

    const [nodes, setNodes, onNodesChange] = useNodesState([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState([]);

    // Only active, non-MEMBER roles can approve.
    const eligibleRoles = useMemo(
        () =>
            roles.filter(
                (role) => role.active && role.name !== "MEMBER"
            ),
        [roles]
    );

    // ========================================
    // REMOVE APPROVAL STEP
    // ========================================

    const handleRemove = useCallback(
        (roleId) => {
            if (readOnly) return;

            const updatedSteps = steps.filter(
                (step) =>
                    String(step.approverRoleId) !== String(roleId)
            );

            onStepsChange(updatedSteps);
        },
        [steps, onStepsChange, readOnly]
    );

    // ========================================
    // MOVE APPROVAL STEP
    // ========================================

    const handleMove = useCallback(
        (roleId, direction) => {
            if (readOnly) return;

            const currentIndex = steps.findIndex(
                (step) =>
                    String(step.approverRoleId) === String(roleId)
            );

            const newIndex = currentIndex + direction;

            if (
                currentIndex === -1 ||
                newIndex < 0 ||
                newIndex >= steps.length
            ) {
                return;
            }

            const updatedSteps = [...steps];

            [
                updatedSteps[currentIndex],
                updatedSteps[newIndex]
            ] = [
                updatedSteps[newIndex],
                updatedSteps[currentIndex]
            ];

            onStepsChange(updatedSteps);
        },
        [steps, onStepsChange, readOnly]
    );

    // ========================================
    // BUILD VISUAL NODES AND CONNECTIONS
    // ========================================

    useEffect(() => {
        const nodeList = [
            {
                id: "start",
                type: "start",
                position: { x: 50, y: 180 },
                data: {},
                draggable: false
            }
        ];

        steps.forEach((step, index) => {
            const role = eligibleRoles.find(
                (item) =>
                    String(item.id) === String(step.approverRoleId)
            );

            nodeList.push({
                id: `approval-${step.approverRoleId}`,
                type: "approval",
                position: {
                    x: 350 + index * 280,
                    y: 180
                },
                data: {
                    order: index + 1,
                    totalSteps: steps.length,
                    roleId: step.approverRoleId,
                    roleName: role?.name || "Unknown Role",
                    stepName: step.stepName || "Approval",
                    readOnly,
                    onRemove: handleRemove,
                    onMove: handleMove
                },
                draggable: true
            });
        });

        nodeList.push({
            id: "end",
            type: "end",
            position: {
                x: 350 + steps.length * 280,
                y: 180
            },
            data: {},
            draggable: false
        });

        setNodes(nodeList);

        // Connect Start -> Approval Steps -> End.
        const edgeList = [];

        for (let i = 0; i < nodeList.length - 1; i++) {
            edgeList.push({
                id: `edge-${nodeList[i].id}-${nodeList[i + 1].id}`,
                source: nodeList[i].id,
                target: nodeList[i + 1].id,
                type: "smoothstep",
                animated: true,
                markerEnd: {
                    type: MarkerType.ArrowClosed
                }
            });
        }

        setEdges(edgeList);

    }, [
        steps,
        eligibleRoles,
        readOnly,
        handleRemove,
        handleMove,
        setNodes,
        setEdges
    ]);

    // ========================================
    // ADD APPROVAL ROLE
    // ========================================

    const handleAddRole = () => {
        if (!selectedRoleId || readOnly) return;

        const alreadyAdded = steps.some(
            (step) =>
                String(step.approverRoleId) === String(selectedRoleId)
        );

        if (alreadyAdded) return;

        const role = eligibleRoles.find(
            (item) => String(item.id) === String(selectedRoleId)
        );

        if (!role) return;

        onStepsChange([
            ...steps,
            {
                approverRoleId: role.id,
                stepName: `${role.name} Approval`
            }
        ]);

        setSelectedRoleId("");
    };

    // ========================================
    // EDIT STEP NAME
    // ========================================

    const handleStepNameChange = (roleId, value) => {
        const updatedSteps = steps.map((step) =>
            String(step.approverRoleId) === String(roleId)
                ? {
                    ...step,
                    stepName: value
                }
                : step
        );

        onStepsChange(updatedSteps);
    };

    // ========================================
    // RENDER
    // ========================================

    return (
        <div className="workflow-canvas-wrapper">

            {/* TOOLBAR */}

            {!readOnly && (
                <div className="workflow-canvas-toolbar">

                    <div>
                        <strong>
                            <i className="bi bi-plus-circle"></i>
                            Add Approval Step
                        </strong>

                        <small>
                            Select a role to add it to the workflow.
                        </small>
                    </div>

                    <div className="workflow-canvas-add">

                        <select
                            value={selectedRoleId}
                            onChange={(e) =>
                                setSelectedRoleId(e.target.value)
                            }
                        >
                            <option value="">
                                Select a role
                            </option>

                            {eligibleRoles
                                .filter(
                                    (role) =>
                                        !steps.some(
                                            (step) =>
                                                String(step.approverRoleId) ===
                                                String(role.id)
                                        )
                                )
                                .map((role) => (
                                    <option
                                        key={role.id}
                                        value={role.id}
                                    >
                                        {role.name}
                                    </option>
                                ))}
                        </select>

                        <button
                            type="button"
                            className="admin-btn admin-btn-primary"
                            onClick={handleAddRole}
                            disabled={!selectedRoleId}
                        >
                            <i className="bi bi-plus-lg"></i>
                            Add Role
                        </button>

                    </div>
                </div>
            )}

            {/* CANVAS INFORMATION */}

            <div className="workflow-canvas-instructions">

                <span>
                    <i className="bi bi-list-ol"></i>
                    <strong>{steps.length}</strong> approval step(s)
                </span>

                <span>
                    {readOnly
                        ? (
                            <>
                                <i className="bi bi-lock"></i>
                                Published workflow - read only
                            </>
                        )
                        : (
                            <>
                                <i className="bi bi-arrows-move"></i>
                                Drag nodes to arrange the canvas. Use arrow buttons to change approval order.
                            </>
                        )}
                </span>

            </div>

            {/* REACT FLOW CANVAS */}

            <div className="workflow-canvas">

                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    nodeTypes={nodeTypes}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    nodesConnectable={false}
                    nodesDraggable={!readOnly}
                    elementsSelectable={false}
                    fitView
                    fitViewOptions={{
                        padding: 0.15
                    }}
                    minZoom={0.2}
                    maxZoom={2}
                    defaultEdgeOptions={{
                        type: "smoothstep",
                        animated: true
                    }}
                >

                    <Background
                        gap={20}
                        size={1}
                        color="#E7E5E4"
                    />

                    <Controls
                        showInteractive={false}
                    />

                    <MiniMap
                        zoomable
                        pannable
                        nodeColor={(node) => {
                            if (node.type === "start") return "#16a34a";
                            if (node.type === "end") return "#d97706";
                            return "#7C3AED";
                        }}
                    />

                </ReactFlow>

            </div>

            {/* APPROVAL STEP NAME EDITOR */}

            {!readOnly && steps.length > 0 && (
                <div className="workflow-canvas-step-editor">

                    <h3>
                        <i className="bi bi-pencil-square"></i>
                        Approval Step Names
                    </h3>

                    {steps.map((step, index) => {
                        const role = eligibleRoles.find(
                            (item) =>
                                String(item.id) ===
                                String(step.approverRoleId)
                        );

                        return (
                            <div
                                className="workflow-step-name-row"
                                key={step.approverRoleId}
                            >

                                <label>
                                    <i className="bi bi-hash"></i>
                                    Step {index + 1} - {role?.name}
                                </label>

                                <input
                                    type="text"
                                    value={step.stepName}
                                    maxLength={150}
                                    onChange={(e) =>
                                        handleStepNameChange(
                                            step.approverRoleId,
                                            e.target.value
                                        )
                                    }
                                    placeholder="Enter approval step name"
                                />

                            </div>
                        );
                    })}

                </div>
            )}

        </div>
    );
}

export default WorkflowCanvas;
