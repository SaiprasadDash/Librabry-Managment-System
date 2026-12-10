
import { useEffect, useMemo, useState } from "react";
import apiconnect from "../../servises/ApiConnect";
import WorkflowCanvas from "./WorkflowCanvas";

function WorkflowManagement() {
    const [workflows, setWorkflows] = useState([]);
    const [roles, setRoles] = useState([]);
    const [versions, setVersions] = useState([]);

    const [selectedWorkflowId, setSelectedWorkflowId] = useState("");
    const [selectedVersionId, setSelectedVersionId] = useState("");

    const [steps, setSteps] = useState([]);

    const [workflowForm, setWorkflowForm] = useState({
        workflowKey: "BOOK_DELETION",
        name: ""
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const getWorkflowIcon = (workflowKey) => {
        const icons = {
            BOOK_DELETION: "bi-trash",
            BOOK_ADDITION: "bi-book-plus",
            BORROW_REQUEST: "bi-book",
            FINE_PAYMENT: "bi-currency-dollar",
            DEFAULT: "bi-diagram-3"
        };

        return icons[workflowKey] || "bi-diagram-3";
    };

    const eligibleRoles = useMemo(
        () => roles.filter(
            (role) => role.active && role.name !== "MEMBER"
        ),
        [roles]
    );

    const selectedWorkflow = workflows.find(
        (workflow) => String(workflow.id) === String(selectedWorkflowId)
    );

    const selectedVersion = versions.find(
        (version) => String(version.id) === String(selectedVersionId)
    );

    const isDraft = selectedVersion?.status === "DRAFT";

    useEffect(() => {
        loadInitialData();
    }, []);

    const getErrorMessage = (err, fallback) =>
        err.response?.data?.message ||
        err.response?.data?.error ||
        fallback;

    const loadInitialData = async () => {
        try {
            setLoading(true);
            setError("");

            const [workflowData, roleData] = await Promise.all([
                apiconnect.getData("/api/admin/workflows"),
                apiconnect.getData("/api/admin/roles")
            ]);

            setWorkflows(workflowData || []);
            setRoles(roleData || []);
        } catch (err) {
            console.error(err);
            setError(
                getErrorMessage(err, "Failed to load workflows and roles.")
            );
        } finally {
            setLoading(false);
        }
    };

    const loadVersions = async (workflowId) => {
        try {
            const data = await apiconnect.getData(
                `/api/admin/workflows/${workflowId}/versions`
            );

            setVersions(data || []);
            setSelectedVersionId("");
            setSteps([]);

            return data || [];
        } catch (err) {
            console.error(err);
            setError("Failed to load workflow versions.");
            return [];
        }
    };

    const loadSteps = async (versionId) => {
        try {
            const data = await apiconnect.getData(
                `/api/admin/workflows/versions/${versionId}/steps`
            );

            const formattedSteps = (data || []).map((step) => ({
                approverRoleId:
                    step.approverRole?.id ??
                    step.approverRoleId ??
                    "",
                stepName: step.stepName || ""
            }));

            setSteps(formattedSteps);
        } catch (err) {
            console.error(err);
            setError("Failed to load approval steps.");
        }
    };

    const refreshWorkflows = async () => {
        const data = await apiconnect.getData("/api/admin/workflows");
        setWorkflows(data || []);
    };

    // CREATE WORKFLOW
    const handleWorkflowSubmit = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const payload = {
                workflowKey: "BOOK_DELETION",
                name: workflowForm.name.trim()
            };

            const created = await apiconnect.postData(
                "/api/admin/workflows",
                payload
            );

            setWorkflowForm({
                workflowKey: "BOOK_DELETION",
                name: ""
            });

            await refreshWorkflows();

            if (created?.id) {
                setSelectedWorkflowId(String(created.id));
                await loadVersions(created.id);
            }

            setSuccess("Workflow created successfully.");
        } catch (err) {
            console.error(err);
            setError(
                getErrorMessage(
                    err,
                    "Failed to create workflow. Check whether the workflow key already exists."
                )
            );
        } finally {
            setSaving(false);
        }
    };

    // SELECT WORKFLOW
    const handleWorkflowChange = async (e) => {
        const workflowId = e.target.value;

        setSelectedWorkflowId(workflowId);
        setSelectedVersionId("");
        setVersions([]);
        setSteps([]);
        setError("");
        setSuccess("");

        if (workflowId) {
            await loadVersions(workflowId);
        }
    };

    // SELECT VERSION
    const handleVersionChange = async (e) => {
        const versionId = e.target.value;

        setSelectedVersionId(versionId);
        setSteps([]);
        setError("");
        setSuccess("");

        if (versionId) {
            await loadSteps(versionId);
        }
    };

    // CREATE NEW DRAFT VERSION
    const handleCreateDraft = async () => {
        if (!selectedWorkflowId) {
            setError("Please select a workflow first.");
            return;
        }

        if (!selectedWorkflow?.active) {
            setError("Reactivate this workflow before creating a new draft.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const createdVersion = await apiconnect.postData(
                `/api/admin/workflows/${selectedWorkflowId}/versions`,
                {}
            );

            await loadVersions(selectedWorkflowId);

            if (createdVersion?.id) {
                setSelectedVersionId(String(createdVersion.id));
                setSteps([]);
            }

            setSuccess("New draft version created successfully.");
        } catch (err) {
            console.error(err);
            setError(
                getErrorMessage(err, "Failed to create draft version.")
            );
        } finally {
            setSaving(false);
        }
    };

    // DELETE DRAFT VERSION
    const handleDeleteDraft = async () => {
        if (!selectedVersionId || !isDraft) {
            setError("Select an unpublished draft before deleting.");
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to permanently delete version v${selectedVersion.versionNumber}? This action cannot be undone.`
        );

        if (!confirmed) {
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            await apiconnect.deleteData(
                `/api/admin/workflows/versions/${selectedVersionId}`
            );

            await loadVersions(selectedWorkflowId);

            setSuccess("Draft version deleted successfully.");
        } catch (err) {
            console.error(err);
            setError(
                getErrorMessage(
                    err,
                    "Failed to delete draft version."
                )
            );
        } finally {
            setSaving(false);
        }
    };

    // DEACTIVATE / REACTIVATE WORKFLOW
    const handleToggleWorkflowStatus = async () => {
        if (!selectedWorkflow) {
            setError("Please select a workflow first.");
            return;
        }

        const currentlyActive = selectedWorkflow.active;

        const action = currentlyActive ? "deactivate" : "activate";

        const confirmed = window.confirm(
            currentlyActive
                ? "Deactivate this workflow? New requests will no longer use it. Existing requests will continue."
                : "Reactivate this workflow? New requests will be allowed to use it again."
        );

        if (!confirmed) {
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            await apiconnect.patchData(
                `/api/admin/workflows/${selectedWorkflowId}/${action}`,
                {}
            );

            await refreshWorkflows();

            setSuccess(
                currentlyActive
                    ? "Workflow deactivated successfully."
                    : "Workflow reactivated successfully."
            );
        } catch (err) {
            console.error(err);
            setError(
                getErrorMessage(
                    err,
                    `Failed to ${action} workflow.`
                )
            );
        } finally {
            setSaving(false);
        }
    };

    // SAVE APPROVAL STEPS
    const handleSaveDraft = async () => {
        if (!selectedVersionId || !isDraft) {
            setError("Please select a draft version first.");
            return;
        }

        if (steps.length === 0) {
            setError("Add at least one approval step.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const payload = {
                steps: steps.map((step) => ({
                    approverRoleId: Number(step.approverRoleId),
                    stepName: step.stepName.trim()
                }))
            };

            await apiconnect.putData(
                `/api/admin/workflows/versions/${selectedVersionId}/steps`,
                payload
            );

            await loadSteps(selectedVersionId);

            setSuccess("Workflow approval steps saved successfully.");
        } catch (err) {
            console.error(err);
            setError(
                getErrorMessage(err, "Failed to save workflow steps.")
            );
        } finally {
            setSaving(false);
        }
    };

    // PUBLISH WORKFLOW VERSION
    const handlePublish = async () => {
        if (!selectedVersionId || !isDraft) {
            setError("Select a draft version before publishing.");
            return;
        }

        if (!selectedWorkflow?.active) {
            setError("Reactivate this workflow before publishing.");
            return;
        }

        if (steps.length === 0) {
            setError("Add and save approval steps before publishing.");
            return;
        }

        const confirmed = window.confirm(
            "Publish this workflow version? Published versions cannot be edited. Existing requests will continue using their original version."
        );

        if (!confirmed) {
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const publishedVersionId = selectedVersionId;

            await apiconnect.postData(
                `/api/admin/workflows/versions/${publishedVersionId}/publish`,
                {}
            );

            await loadVersions(selectedWorkflowId);

            setSelectedVersionId(String(publishedVersionId));
            await loadSteps(publishedVersionId);

            setSuccess(
                "Workflow published successfully. New requests will use this version."
            );
        } catch (err) {
            console.error(err);
            setError(
                getErrorMessage(
                    err,
                    "Failed to publish workflow. Make sure all approval steps are valid and saved."
                )
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="admin-dashboard">
                Loading workflow management...
            </div>
        );
    }

    return (
        <div className="admin-dashboard">

            {/* HEADER */}
            <div className="admin-dashboard-header">
                <h1>
                    <i className="bi bi-diagram-3"></i>
                    Workflow Management
                </h1>
                <p>
                    Create, configure, publish and manage approval workflows
                    for library operations.
                </p>
            </div>

            {error && (
                <div className="admin-error">
                    <i className="bi bi-exclamation-circle"></i>
                    {error}
                    <button onClick={() => setError("")}>
                        <i className="bi bi-x"></i>
                    </button>
                </div>
            )}

            {success && (
                <div className="admin-success">
                    <i className="bi bi-check-circle"></i>
                    {success}
                    <button onClick={() => setSuccess("")}>
                        <i className="bi bi-x"></i>
                    </button>
                </div>
            )}

            <div className="admin-workflow-grid">

                {/* LEFT COLUMN */}
                <div className="admin-workflow-left">

                    {/* CREATE WORKFLOW */}
                    <section className="admin-panel admin-panel-compact">
                        <div className="admin-panel-header">
                            <h2 className="admin-panel-title">
                                <i className="bi bi-plus-circle"></i>
                                Create New Workflow
                            </h2>
                        </div>

                        <form
                            onSubmit={handleWorkflowSubmit}
                            className="admin-modal-form admin-modal-form-compact"
                        >
                            <div className="admin-form-group">
                                <label>Workflow Key *</label>
                                <input
                                    type="text"
                                    value="BOOK_DELETION"
                                    className="form-control"
                                    readOnly
                                />
                            </div>

                            <div className="admin-form-group">
                                <label>Workflow Name *</label>
                                <input
                                    type="text"
                                    value={workflowForm.name}
                                    onChange={(e) =>
                                        setWorkflowForm({
                                            ...workflowForm,
                                            name: e.target.value
                                        })
                                    }
                                    placeholder="Book Deletion Approval"
                                    maxLength="150"
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                className="admin-btn admin-btn-primary admin-btn-full"
                                disabled={saving}
                            >
                                <i className="bi bi-plus-lg"></i>
                                {saving ? "Creating..." : "Create Workflow"}
                            </button>
                        </form>
                    </section>

                    {/* ALL WORKFLOWS */}
                    <section className="admin-panel">
                        <div className="admin-panel-header">
                            <h2 className="admin-panel-title">
                                <i className="bi bi-list-check"></i>
                                All Workflows ({workflows.length})
                            </h2>
                        </div>

                        <div className="admin-table-wrapper">
                            <table className="admin-table admin-table-hover admin-table-compact">
                                <thead>
                                    <tr>
                                        <th>Workflow</th>
                                        <th>Key</th>
                                        <th>Versions</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {workflows.length === 0 ? (
                                        <tr>
                                            <td colSpan="4" className="admin-table-empty">
                                                <div className="admin-empty-state admin-empty-state-compact">
                                                    <i className="bi bi-diagram-3 admin-empty-icon"></i>
                                                    <p>No workflows</p>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        workflows.map((workflow) => (
                                            <tr
                                                key={workflow.id}
                                                onClick={() => {
                                                    setSelectedWorkflowId(String(workflow.id));
                                                    setSelectedVersionId("");
                                                    setSteps([]);
                                                    setError("");
                                                    setSuccess("");
                                                    loadVersions(workflow.id);
                                                }}
                                                style={{ cursor: "pointer" }}
                                            >
                                                <td>
                                                    <div className="admin-workflow-cell">
                                                        <div className="admin-workflow-icon">
                                                            <i className={`bi ${getWorkflowIcon(workflow.workflowKey)}`}></i>
                                                        </div>
                                                        <div className="admin-workflow-name">
                                                            {workflow.name}
                                                        </div>
                                                    </div>
                                                </td>

                                                <td>
                                                    <code className="admin-workflow-key admin-workflow-key-compact">
                                                        {workflow.workflowKey}
                                                    </code>
                                                </td>

                                                <td>
                                                    <span className="admin-workflow-versions">
                                                        {workflow.versionCount || 0}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span
                                                        className={`admin-badge admin-badge-${workflow.active ? "active" : "inactive"}`}
                                                    >
                                                        {workflow.active ? "ACTIVE" : "INACTIVE"}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>

                {/* RIGHT COLUMN */}
                <div className="admin-workflow-right">

                    <section className="admin-panel">
                        <div className="admin-panel-header">
                            <h2 className="admin-panel-title">
                                <i className="bi bi-gear"></i>
                                Configure Workflow
                            </h2>
                        </div>

                        <div className="admin-form-group">
                            <label>Select Workflow</label>

                            <select
                                value={selectedWorkflowId}
                                onChange={handleWorkflowChange}
                            >
                                <option value="">-- Select Workflow --</option>

                                {workflows.map((workflow) => (
                                    <option key={workflow.id} value={workflow.id}>
                                        {workflow.name} ({workflow.workflowKey})
                                    </option>
                                ))}
                            </select>
                        </div>

                        {selectedWorkflow && (
                            <>
                                <div className="admin-form-group">
                                    <label>Workflow Key</label>
                                    <input
                                        type="text"
                                        value={selectedWorkflow.workflowKey || ""}
                                        disabled
                                    />
                                </div>

                                <div className="admin-form-group">
                                    <label>Workflow Status</label>
                                    <div>
                                        <span
                                            className={`admin-badge admin-badge-${selectedWorkflow.active ? "active" : "inactive"}`}
                                        >
                                            {selectedWorkflow.active ? "ACTIVE" : "INACTIVE"}
                                        </span>
                                    </div>
                                </div>

                                {/* DEACTIVATE / REACTIVATE */}
                                <button
                                    type="button"
                                    className={`admin-btn ${selectedWorkflow.active ? "admin-btn-secondary" : "admin-btn-primary"} admin-btn-full`}
                                    onClick={handleToggleWorkflowStatus}
                                    disabled={saving}
                                >
                                    <i className={`bi ${selectedWorkflow.active ? "bi-pause-circle" : "bi-play-circle"}`}></i>
                                    {saving
                                        ? "Please wait..."
                                        : selectedWorkflow.active
                                            ? "Deactivate Workflow"
                                            : "Reactivate Workflow"}
                                </button>

                                <div className="admin-form-group" style={{ marginTop: "20px" }}>
                                    <label>Select Version</label>

                                    <select
                                        value={selectedVersionId}
                                        onChange={handleVersionChange}
                                    >
                                        <option value="">-- Select Version --</option>

                                        {versions.map((version) => (
                                            <option key={version.id} value={version.id}>
                                                v{version.versionNumber} - {version.status}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* CREATE NEW DRAFT */}
                                <button
                                    type="button"
                                    className="admin-btn admin-btn-primary admin-btn-full"
                                    onClick={handleCreateDraft}
                                    disabled={saving || !selectedWorkflow.active}
                                >
                                    <i className="bi bi-file-earmark-plus"></i>
                                    {saving ? "Please wait..." : "Create New Draft"}
                                </button>

                                {!selectedWorkflow.active && (
                                    <p style={{ marginTop: "10px", color: "#dc3545" }}>
                                        Reactivate this workflow to create or publish new versions.
                                    </p>
                                )}
                            </>
                        )}
                    </section>
                </div>

                {/* APPROVAL STEPS - FULL WIDTH */}
                {selectedVersion && (
                    <section className="admin-panel admin-panel-full-width">
                        <div className="admin-panel-header">
                            <h2 className="admin-panel-title">
                                <i className="bi bi-diagram-3"></i>
                                Approval Steps
                            </h2>

                            <div className="admin-workflow-meta">
                                <span className="admin-workflow-version">
                                    <i className="bi bi-hash"></i>
                                    v{selectedVersion.versionNumber}
                                </span>

                                <span
                                    className={`admin-badge admin-badge-${isDraft ? "active" : "inactive"}`}
                                >
                                    {selectedVersion.status}
                                </span>
                            </div>
                        </div>

                        {isDraft ? (
                            <>
                                <WorkflowCanvas
                                    roles={roles}
                                    steps={steps}
                                    onStepsChange={setSteps}
                                />

                                <div className="admin-modal-footer">

                                    <button
                                        type="button"
                                        className="admin-btn admin-btn-secondary"
                                        onClick={handleSaveDraft}
                                        disabled={saving || steps.length === 0}
                                    >
                                        <i className="bi bi-save"></i>
                                        {saving ? "Saving..." : "Save Draft"}
                                    </button>

                                    <button
                                        type="button"
                                        className="admin-btn admin-btn-primary"
                                        onClick={handlePublish}
                                        disabled={
                                            saving ||
                                            steps.length === 0 ||
                                            !selectedWorkflow?.active
                                        }
                                    >
                                        <i className="bi bi-rocket"></i>
                                        {saving ? "Please wait..." : "Publish"}
                                    </button>

                                    {/* DELETE DRAFT */}
                                    <button
                                        type="button"
                                        className="admin-btn admin-btn-danger"
                                        onClick={handleDeleteDraft}
                                        disabled={saving}
                                    >
                                        <i className="bi bi-trash"></i>
                                        {saving ? "Please wait..." : "Delete Draft"}
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="admin-workflow-readonly">
                                    <i className="bi bi-lock-fill"></i>
                                    <span>
                                        This version is published and cannot be edited or deleted.
                                    </span>
                                </div>

                                <WorkflowCanvas
                                    roles={roles}
                                    steps={steps}
                                    readOnly={true}
                                />
                            </>
                        )}
                    </section>
                )}
            </div>
        </div>
    );
}

export default WorkflowManagement;
