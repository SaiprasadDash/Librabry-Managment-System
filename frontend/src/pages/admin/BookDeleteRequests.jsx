
import { useState, useEffect } from "react";
import apiconnect from "../../servises/ApiConnect";

function BookDeleteRequests() {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [filter, setFilter] = useState("pending");
    const [viewingRequest, setViewingRequest] = useState(null);

    const [approvalHistory, setApprovalHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState("");

    useEffect(() => {
        fetchRequests();
    }, [filter]);

    const fetchRequests = async () => {
        try {
            setLoading(true);

            const endpoint =
                filter === "all"
                    ? "/api/admin/book-delete-requests/all"
                    : "/api/admin/book-delete-requests";

            const data = await apiconnect.getData(endpoint);

            setRequests(data);
            setError(null);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to fetch deletion requests"
            );
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchApprovalHistory = async (requestId) => {
        try {
            setHistoryLoading(true);
            setHistoryError("");
            setApprovalHistory([]);

            const data = await apiconnect.getData(
                `/api/admin/book-delete-requests/${requestId}/history`
            );

            setApprovalHistory(data || []);
        } catch (err) {
            setHistoryError(
                err.response?.data?.message ||
                "Failed to load approval history."
            );
        } finally {
            setHistoryLoading(false);
        }
    };

    const openRequestDetails = (request) => {
        setViewingRequest(request);
        fetchApprovalHistory(request.id);
    };

    const closeRequestDetails = () => {
        setViewingRequest(null);
        setApprovalHistory([]);
        setHistoryError("");
    };

    const getStatusClass = (status) => {
        switch (status) {
            case "APPROVED":
                return "paid";
            case "REJECTED":
                return "unavailable";
            case "PENDING":
                return "borrowed";
            default:
                return "inactive";
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        return new Date(dateString).toLocaleString();
    };

    if (loading) {
        return <div className="admin-dashboard">Loading...</div>;
    }

    if (error) {
        return (
            <div className="admin-dashboard">
                <div className="alert alert-danger">{error}</div>
                <button
                    className="admin-btn admin-btn-secondary"
                    onClick={fetchRequests}
                >
                    Retry
                </button>
            </div>
        );
    }

    return (
        <div className="admin-dashboard">

            <div className="admin-filters">
                <div className="admin-filter-options">
                    <select
                        className="admin-filter-select"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    >
                        <option value="pending">Pending Requests</option>
                        <option value="all">All Requests</option>
                    </select>
                </div>

                <button
                    className="admin-btn admin-btn-secondary"
                    onClick={fetchRequests}
                >
                    Refresh
                </button>
            </div>

            <section className="admin-panel">
                <h2 className="admin-panel-title">
                    {filter === "all"
                        ? "All Book Deletion Requests"
                        : "Pending Deletion Requests"}
                </h2>

                <div className="admin-table-wrapper">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Book Title</th>
                                <th>ISBN</th>
                                <th>Librarian</th>
                                <th>Librarian Email</th>
                                <th>Reason</th>
                                <th>Status</th>
                                <th>Requested At</th>
                                <th>Reviewed By</th>
                                <th>Reviewed At</th>
                                <th>Details</th>
                            </tr>
                        </thead>

                        <tbody>
                            {requests.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="11"
                                        style={{
                                            textAlign: "center",
                                            padding: "20px"
                                        }}
                                    >
                                        No deletion requests found
                                    </td>
                                </tr>
                            ) : (
                                requests.map((request) => (
                                    <tr key={request.id}>
                                        <td>#{request.id}</td>

                                        <td className="admin-book-title">
                                            {request.bookTitle}
                                        </td>

                                        <td className="admin-isbn">
                                            {request.isbn}
                                        </td>

                                        <td>{request.librarianName}</td>
                                        <td>{request.librarianEmail}</td>

                                        <td
                                            style={{
                                                maxWidth: "200px",
                                                overflow: "hidden",
                                                textOverflow: "ellipsis",
                                                whiteSpace: "nowrap"
                                            }}
                                        >
                                            {request.reason}
                                        </td>

                                        <td>
                                            <span
                                                className={`admin-badge admin-badge-${getStatusClass(request.status)}`}
                                            >
                                                {request.status}
                                            </span>
                                        </td>

                                        <td>
                                            {formatDate(request.requestedAt)}
                                        </td>

                                        <td>{request.reviewedBy || "-"}</td>

                                        <td>
                                            {formatDate(request.reviewedAt)}
                                        </td>

                                        <td>
                                            <button
                                                className="admin-btn admin-btn-secondary"
                                                onClick={() =>
                                                    openRequestDetails(request)
                                                }
                                                style={{
                                                    padding: "6px 12px",
                                                    fontSize: "12px"
                                                }}
                                            >
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="admin-pagination">
                    <span className="admin-pagination-info">
                        Showing {requests.length} requests
                    </span>
                </div>
            </section>

            {viewingRequest && (
                <div
                    className="admin-modal-overlay"
                    onClick={closeRequestDetails}
                >
                    <div
                        className="admin-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="admin-modal-header">
                            <h2>Request Details</h2>

                            <button
                                className="admin-modal-close"
                                onClick={closeRequestDetails}
                            >
                                ×
                            </button>
                        </div>

                        <div className="admin-modal-content">

                            <div className="admin-detail-row">
                                <span className="admin-detail-label">
                                    Book Title:
                                </span>
                                <span className="admin-detail-value">
                                    {viewingRequest.bookTitle}
                                </span>
                            </div>

                            <div className="admin-detail-row">
                                <span className="admin-detail-label">
                                    ISBN:
                                </span>
                                <span className="admin-detail-value">
                                    {viewingRequest.isbn}
                                </span>
                            </div>

                            <div className="admin-detail-row">
                                <span className="admin-detail-label">
                                    Librarian:
                                </span>
                                <span className="admin-detail-value">
                                    {viewingRequest.librarianName}
                                </span>
                            </div>

                            <div className="admin-detail-row">
                                <span className="admin-detail-label">
                                    Librarian Email:
                                </span>
                                <span className="admin-detail-value">
                                    {viewingRequest.librarianEmail}
                                </span>
                            </div>

                            <div className="admin-detail-row">
                                <span className="admin-detail-label">
                                    Reason:
                                </span>
                                <span className="admin-detail-value">
                                    {viewingRequest.reason}
                                </span>
                            </div>

                            <div className="admin-detail-row">
                                <span className="admin-detail-label">
                                    Status:
                                </span>
                                <span
                                    className={`admin-badge admin-badge-${getStatusClass(viewingRequest.status)}`}
                                >
                                    {viewingRequest.status}
                                </span>
                            </div>

                            <div className="admin-detail-row">
                                <span className="admin-detail-label">
                                    Requested At:
                                </span>
                                <span className="admin-detail-value">
                                    {formatDate(viewingRequest.requestedAt)}
                                </span>
                            </div>

                            <div className="admin-detail-row">
                                <span className="admin-detail-label">
                                    Reviewed By:
                                </span>
                                <span className="admin-detail-value">
                                    {viewingRequest.reviewedBy || "-"}
                                </span>
                            </div>

                            <div className="admin-detail-row">
                                <span className="admin-detail-label">
                                    Reviewed At:
                                </span>
                                <span className="admin-detail-value">
                                    {formatDate(viewingRequest.reviewedAt)}
                                </span>
                            </div>

                            <hr />

                            <h3 className="mb-3">
                                Approval History
                            </h3>

                            {historyLoading ? (
                                <p>Loading approval history...</p>
                            ) : historyError ? (
                                <div className="alert alert-danger">
                                    {historyError}
                                </div>
                            ) : approvalHistory.length === 0 ? (
                                <p className="text-muted">
                                    No approval decisions recorded yet.
                                </p>
                            ) : (
                                <div className="approval-history">
                                    {approvalHistory.map((record, index) => (
                                        <div
                                            key={`${record.stepOrder}-${index}`}
                                            className="approval-history-item"
                                            style={{
                                                borderLeft: "3px solid #adb5bd",
                                                paddingLeft: "15px",
                                                marginBottom: "20px"
                                            }}
                                        >
                                            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                                                <strong>
                                                    Step {record.stepOrder}: {record.roleName}
                                                </strong>

                                                <span
                                                    className={`admin-badge admin-badge-${getStatusClass(record.decision)}`}
                                                >
                                                    {record.decision}
                                                </span>
                                            </div>

                                            <p className="mb-1 mt-2">
                                                <strong>Reviewed By:</strong>{" "}
                                                {record.reviewedBy}
                                            </p>

                                            <p className="mb-1">
                                                <strong>Date:</strong>{" "}
                                                {formatDate(record.reviewedAt)}
                                            </p>

                                            <p className="mb-0">
                                                <strong>Comments:</strong>{" "}
                                                {record.comments || "No comments"}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="admin-modal-footer">
                            <button
                                className="admin-btn admin-btn-secondary"
                                onClick={closeRequestDetails}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default BookDeleteRequests;
