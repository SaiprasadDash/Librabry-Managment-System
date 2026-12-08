
import { useCallback, useEffect, useState } from "react";
import apiconnect from "../../servises/ApiConnect";

function PendingApprovals() {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingTask, setProcessingTask] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchTasks = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data = await apiconnect.getData(
                "/api/workflow-tasks/my-tasks"
            );

            setTasks(data || []);
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                "Failed to load pending approval tasks."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    const handleApprove = async (task) => {
        const confirmed = window.confirm(
            `Are you sure you want to approve the deletion request for "${task.bookTitle}"?`
        );

        if (!confirmed) return;

        try {
            setProcessingTask(task.taskId);
            setError("");
            setSuccess("");

            const response = await apiconnect.postData(
                `/api/workflow-tasks/${task.taskId}/approve`,
                {}
            );

            setSuccess(
                response?.message || "Approval submitted successfully."
            );

            await fetchTasks();
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                "Failed to approve this request."
            );
        } finally {
            setProcessingTask(null);
        }
    };

    const handleReject = async (task) => {
        const confirmed = window.confirm(
            `Are you sure you want to reject the deletion request for "${task.bookTitle}"? This action cannot be undone.`
        );

        if (!confirmed) return;

        try {
            setProcessingTask(task.taskId);
            setError("");
            setSuccess("");

            const response = await apiconnect.postData(
                `/api/workflow-tasks/${task.taskId}/reject`,
                {}
            );

            setSuccess(
                response?.message || "Request rejected successfully."
            );

            await fetchTasks();
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                "Failed to reject this request."
            );
        } finally {
            setProcessingTask(null);
        }
    };

    const formatDate = (date) => {
        if (!date) return "-";

        return new Date(date).toLocaleString();
    };

    if (loading) {
        return (
            <div className="admin-dashboard">
                Loading pending approvals...
            </div>
        );
    }

    return (
        <div className="admin-dashboard">

            <section className="admin-panel">

                <div className="workflow-page-header">
                    <div>
                        <h2 className="admin-panel-title">
                            Pending Approvals
                        </h2>

                        <p>
                            Review and process approval tasks assigned
                            to your role.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="admin-btn admin-btn-primary"
                        onClick={fetchTasks}
                        disabled={processingTask !== null}
                    >
                        Refresh
                    </button>
                </div>

                {error && (
                    <div className="admin-error">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="admin-success">
                        {success}
                    </div>
                )}

                <div className="workflow-summary">
                    <div className="workflow-summary-item">
                        <span>Pending Tasks</span>
                        <strong>{tasks.length}</strong>
                    </div>
                </div>

                {tasks.length === 0 ? (
                    <div className="workflow-empty">
                        <h3>No Pending Approvals</h3>
                        <p>
                            You currently have no approval tasks assigned
                            to your role.
                        </p>
                    </div>
                ) : (
                    <div className="workflow-approval-list">

                        {tasks.map((task) => (
                            <div
                                className="workflow-approval-card"
                                key={task.taskId}
                            >
                                <div className="workflow-approval-header">
                                    <div>
                                        <h3>{task.bookTitle || "Unknown Book"}</h3>

                                        <span className="admin-badge admin-badge-active">
                                            Pending Approval
                                        </span>
                                    </div>

                                    <span>
                                        Request #{task.requestId}
                                    </span>
                                </div>

                                <div className="workflow-approval-details">

                                    <div>
                                        <strong>Approval Step</strong>
                                        <span>{task.taskName || "-"}</span>
                                    </div>

                                    <div>
                                        <strong>ISBN</strong>
                                        <span>{task.isbn || "-"}</span>
                                    </div>

                                    <div>
                                        <strong>Requested By</strong>
                                        <span>{task.requestedBy || "-"}</span>
                                    </div>

                                    <div>
                                        <strong>Requested At</strong>
                                        <span>{formatDate(task.requestedAt)}</span>
                                    </div>

                                </div>

                                <div className="workflow-reason">
                                    <strong>Reason for Deletion</strong>
                                    <p>{task.reason || "No reason provided."}</p>
                                </div>

                                <div className="workflow-approval-actions">

                                    <button
                                        type="button"
                                        className="admin-btn admin-btn-primary"
                                        onClick={() => handleApprove(task)}
                                        disabled={processingTask !== null}
                                    >
                                        {processingTask === task.taskId
                                            ? "Processing..."
                                            : "Approve"}
                                    </button>

                                    <button
                                        type="button"
                                        className="admin-btn admin-btn-delete"
                                        onClick={() => handleReject(task)}
                                        disabled={processingTask !== null}
                                    >
                                        {processingTask === task.taskId
                                            ? "Processing..."
                                            : "Reject"}
                                    </button>

                                </div>
                            </div>
                        ))}

                    </div>
                )}

            </section>

        </div>
    );
}

export default PendingApprovals;
