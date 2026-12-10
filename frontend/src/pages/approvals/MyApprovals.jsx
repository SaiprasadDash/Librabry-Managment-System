
import { useCallback, useEffect, useState } from "react";
import apiconnect from "../../servises/ApiConnect";
import { useAuth } from "../../context/AuthContext";

function MyApprovals() {
    const { role } = useAuth();

    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [processingTask, setProcessingTask] = useState(null);
    const [selectedTask, setSelectedTask] = useState(null);
    const [selectedDecision, setSelectedDecision] = useState("");

    // Load pending approval tasks
    const loadTasks = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await apiconnect.getData(
                "/api/workflow-tasks/my-tasks"
            );

            setTasks(Array.isArray(response) ? response : []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load approval requests."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadTasks();
    }, [loadTasks]);

    // Open confirmation modal
    const openConfirmation = (task, decision) => {
        setSelectedTask(task);
        setSelectedDecision(decision);
        setError("");
    };

    // Close confirmation modal
    const closeConfirmation = () => {
        if (processingTask !== null) return;

        setSelectedTask(null);
        setSelectedDecision("");
    };

    // Approve or reject a request

    const handleDecision = async () => {
        if (
            !selectedTask ||
            !selectedDecision ||
            processingTask !== null
        ) {
            return;
        }

        const taskId = selectedTask.taskId;
        const action = selectedDecision;

        // Get approval comments or rejection reason
        const comments = window.prompt(
            action === "approve"
                ? "Enter optional approval comments:"
                : "Enter the reason for rejecting this request:"
        );

        if (comments === null) return;

        if (action === "reject" && !comments.trim()) {
            setError("A rejection reason is required.");
            return;
        }

        try {
            setProcessingTask(taskId);
            setError("");
            setSuccess("");

            const res = await apiconnect.postData(
                `/api/workflow-tasks/${taskId}/${action}`,
                {
                    comments: comments.trim() || null
                }
            );

            console.log(res);

            setSuccess(
                action === "approve"
                    ? "Request approved successfully."
                    : "Request rejected successfully."
            );

            setSelectedTask(null);
            setSelectedDecision("");

            await loadTasks();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to process this request."
            );
        } finally {
            setProcessingTask(null);
        }
    };


    // Format request date
    const formatDate = (date) => {
        if (!date) return "N/A";

        return new Date(date).toLocaleString();
    };

    // Format dynamic role name
    const formattedRole = role
        ? role.replaceAll("_", " ")
        : "Unknown Role";

    return (
        <div className="approval-dashboard">

            {/* Dashboard Header */}
            <div className="approval-header">
                <div>
                    <h1>
                        <i className="bi bi-check-circle"></i>
                        Approval Dashboard
                    </h1>
                    <p>
                        Review and process pending workflow requests
                    </p>
                </div>

                <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={loadTasks}
                    disabled={loading || processingTask !== null}
                >
                    <i className="bi bi-arrow-clockwise"></i>
                    {loading ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {/* Error Message */}
            {error && (
                <div className="admin-error">
                    <i className="bi bi-exclamation-circle"></i>
                    {error}
                    <button onClick={() => setError(null)}><i className="bi bi-x"></i></button>
                </div>
            )}

            {/* Success Message */}
            {success && (
                <div className="admin-success">
                    <i className="bi bi-check-circle"></i>
                    {success}
                    <button onClick={() => setSuccess(null)}><i className="bi bi-x"></i></button>
                </div>
            )}

            {/* Summary Cards */}
            <div className="approval-stats-grid">

                {/* Pending Requests */}
                <div className="approval-stat-card">
                    <div className="approval-stat-icon approval-stat-pending">
                        <i className="bi bi-clipboard-data"></i>
                    </div>
                    <div className="approval-stat-content">
                        <p className="approval-stat-label">
                            Pending Requests
                        </p>
                        <h3 className="approval-stat-value">
                            {loading ? "..." : tasks.length}
                        </h3>
                    </div>
                </div>

                {/* Current Role */}
                <div className="approval-stat-card">
                    <div className="approval-stat-icon approval-stat-role">
                        <i className="bi bi-person-badge"></i>
                    </div>
                    <div className="approval-stat-content">
                        <p className="approval-stat-label">
                            Your Role
                        </p>
                        <h3 className="approval-stat-value">
                            {formattedRole}
                        </h3>
                    </div>
                </div>

                {/* Available Actions */}
                <div className="approval-stat-card">
                    <div className="approval-stat-icon approval-stat-actions">
                        <i className="bi bi-lightning"></i>
                    </div>
                    <div className="approval-stat-content">
                        <p className="approval-stat-label">
                            Available Actions
                        </p>
                        <h3 className="approval-stat-value">
                            Approve / Reject
                        </h3>
                    </div>
                </div>

            </div>

            {/* Pending Approvals */}
            <section className="admin-panel">

                <div className="admin-panel-header">
                    <h2 className="admin-panel-title">
                        <i className="bi bi-list-check"></i>
                        Pending Approvals
                    </h2>
                    <span className="admin-panel-count">
                        {tasks.length} Pending
                    </span>
                </div>

                <div className="admin-table-wrapper">

                    {/* Loading */}
                    {loading ? (
                        <div className="approval-loading">
                            <div className="approval-spinner"></div>
                            <p>Loading approval requests...</p>
                        </div>

                    ) : tasks.length === 0 ? (

                        /* Empty State */
                        <div className="admin-table-empty">
                            <div className="admin-empty-state">
                                <i className="bi bi-inbox admin-empty-icon"></i>
                                <p>No Pending Approvals</p>
                                <small>You don't have any requests waiting for your approval</small>
                            </div>
                        </div>

                    ) : (

                        /* Approval Table */
                        <table className="admin-table admin-table-hover">

                            <thead>
                                <tr>
                                    <th>Book Details</th>
                                    <th>Approval Step</th>
                                    <th>Requested By</th>
                                    <th>Reason</th>
                                    <th>Requested At</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {tasks.map((task) => (
                                    <tr key={task.taskId}>

                                        <td>
                                            <div className="approval-book-cell">
                                                <div className="approval-book-title">
                                                    {task.bookTitle || "Unknown Book"}
                                                </div>
                                                <div className="approval-book-isbn">
                                                    ISBN: {task.isbn || "N/A"}
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            <span className="admin-role-badge">
                                                {task.taskName || "Approval"}
                                            </span>
                                        </td>

                                        <td>
                                            {task.requestedBy || "N/A"}
                                        </td>

                                        <td>
                                            <div className="approval-reason">
                                                {task.reason || "No reason provided"}
                                            </div>
                                        </td>

                                        <td>
                                            {formatDate(task.requestedAt)}
                                        </td>

                                        <td>
                                            <div className="admin-action-buttons">

                                                <button
                                                    type="button"
                                                    className="admin-btn-icon admin-btn-return"
                                                    onClick={() =>
                                                        openConfirmation(task, "approve")
                                                    }
                                                    disabled={processingTask !== null}
                                                    title="Approve"
                                                >
                                                    <i className="bi bi-check-lg"></i>
                                                </button>

                                                <button
                                                    type="button"
                                                    className="admin-btn-icon admin-btn-delete"
                                                    onClick={() =>
                                                        openConfirmation(task, "reject")
                                                    }
                                                    disabled={processingTask !== null}
                                                    title="Reject"
                                                >
                                                    <i className="bi bi-x-lg"></i>
                                                </button>

                                            </div>
                                        </td>

                                    </tr>
                                ))}
                            </tbody>

                        </table>
                    )}

                </div>
            </section>

            {/* Confirmation Modal */}
            {selectedTask && (
                <div
                    className="admin-modal-overlay"
                    onClick={closeConfirmation}
                >
                    <div
                        className="admin-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="admin-modal-header">
                            <h2>
                                <i className={`bi ${selectedDecision === "approve" ? "bi-check-circle" : "bi-x-circle"}`}></i>
                                Confirm {selectedDecision === "approve" ? "Approval" : "Rejection"}
                            </h2>

                            <button
                                className="admin-modal-close"
                                onClick={closeConfirmation}
                                disabled={processingTask !== null}
                            >
                                <i className="bi bi-x"></i>
                            </button>
                        </div>

                        <div className="admin-modal-content">

                            <p className="approval-modal-question">
                                Are you sure you want to <strong>{selectedDecision}</strong> this request?
                            </p>

                            <div className="approval-modal-details">

                                <div className="admin-detail-row">
                                    <span className="admin-detail-label">Book:</span>
                                    <span className="admin-detail-value">
                                        {selectedTask.bookTitle || "Unknown Book"}
                                    </span>
                                </div>

                                <div className="admin-detail-row">
                                    <span className="admin-detail-label">ISBN:</span>
                                    <span className="admin-detail-value">
                                        {selectedTask.isbn || "N/A"}
                                    </span>
                                </div>

                                <div className="admin-detail-row">
                                    <span className="admin-detail-label">Requested By:</span>
                                    <span className="admin-detail-value">
                                        {selectedTask.requestedBy || "N/A"}
                                    </span>
                                </div>

                                <div className="admin-detail-row">
                                    <span className="admin-detail-label">Approval Step:</span>
                                    <span className="admin-detail-value">
                                        {selectedTask.taskName || "Approval"}
                                    </span>
                                </div>

                                <div className="admin-detail-row">
                                    <span className="admin-detail-label">Reason:</span>
                                    <span className="admin-detail-value">
                                        {selectedTask.reason || "No reason provided"}
                                    </span>
                                </div>

                            </div>

                        </div>

                        <div className="admin-modal-footer">

                            <button
                                type="button"
                                className="admin-btn admin-btn-secondary"
                                onClick={closeConfirmation}
                                disabled={processingTask !== null}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className={`admin-btn ${selectedDecision === "approve"
                                    ? "admin-btn-return"
                                    : "admin-btn-delete"
                                    }`}
                                onClick={handleDecision}
                                disabled={processingTask !== null}
                            >
                                {processingTask !== null
                                    ? "Processing..."
                                    : `Confirm ${selectedDecision}`}
                            </button>

                        </div>

                    </div>
                </div>
            )}

        </div>
    );
}

export default MyApprovals;
