
import { useEffect, useState } from "react";
import apiconnect from "../../servises/ApiConnect";

function AdminDeletionApprovals() {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingTask, setProcessingTask] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadTasks = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await apiconnect.getData(
                "/api/workflow-tasks/my-tasks"
            );

            setTasks(data || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load deletion approval tasks."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTasks();
    }, []);

    const handleDecision = async (task, decision) => {
        if (processingTask !== null) return;

        const comments = window.prompt(
            decision === "approve"
                ? "Enter optional approval comments:"
                : "Enter the reason for rejecting this request:"
        );

        if (comments === null) return;

        if (decision === "reject" && !comments.trim()) {
            setError("A rejection reason is required.");
            return;
        }

        const confirmed = window.confirm(
            decision === "approve"
                ? `Approve deletion of "${task.bookTitle}"? This may permanently delete the book after the final workflow step.`
                : `Reject deletion request for "${task.bookTitle}"?`
        );

        if (!confirmed) return;

        try {
            setProcessingTask(task.taskId);
            setError("");
            setSuccess("");

            const endpoint =
                `/api/workflow-tasks/${task.taskId}/${decision}`;

            await apiconnect.postData(endpoint, {
                comments: comments.trim() || null
            });

            setSuccess(
                decision === "approve"
                    ? "Deletion approval submitted successfully."
                    : "Deletion request rejected. It will return to the previous approval step if one exists."
            );

            await loadTasks();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                `Failed to ${decision} deletion request.`
            );
        } finally {
            setProcessingTask(null);
        }
    };

    if (loading) {
        return (
            <div className="admin-dashboard">
                Loading deletion approvals...
            </div>
        );
    }

    return (
        <div className="admin-dashboard">

            <div className="admin-panel">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h2 className="admin-panel-title">
                        Book Deletion Approvals
                    </h2>

                    <button
                        className="admin-btn admin-btn-secondary"
                        onClick={loadTasks}
                        disabled={processingTask !== null}
                    >
                        Refresh
                    </button>
                </div>

                {error && (
                    <div className="alert alert-danger">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="alert alert-success">
                        {success}
                    </div>
                )}

                <div className="admin-table-wrapper">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Book</th>
                                <th>ISBN</th>
                                <th>Requested By</th>
                                <th>Reason</th>
                                <th>Requested At</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {tasks.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="6"
                                        style={{
                                            textAlign: "center",
                                            padding: "25px"
                                        }}
                                    >
                                        No deletion approvals assigned to you.
                                    </td>
                                </tr>
                            ) : (
                                tasks.map((task) => (
                                    <tr key={task.taskId}>
                                        <td>
                                            <strong>{task.bookTitle}</strong>
                                            <div className="text-muted small">
                                                {task.taskName}
                                            </div>
                                        </td>

                                        <td>{task.isbn}</td>

                                        <td>{task.requestedBy}</td>

                                        <td>{task.reason}</td>

                                        <td>
                                            {task.requestedAt
                                                ? new Date(
                                                    task.requestedAt
                                                ).toLocaleString()
                                                : "-"}
                                        </td>

                                        <td>
                                            <div className="admin-action-buttons">
                                                <button
                                                    className="admin-btn admin-btn-pay"
                                                    disabled={processingTask !== null}
                                                    onClick={() =>
                                                        handleDecision(
                                                            task,
                                                            "approve"
                                                        )
                                                    }
                                                >
                                                    {processingTask === task.taskId
                                                        ? "Processing..."
                                                        : "Approve"}
                                                </button>

                                                <button
                                                    className="admin-btn admin-btn-delete"
                                                    disabled={processingTask !== null}
                                                    onClick={() =>
                                                        handleDecision(
                                                            task,
                                                            "reject"
                                                        )
                                                    }
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default AdminDeletionApprovals;
