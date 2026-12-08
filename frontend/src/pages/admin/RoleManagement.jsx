
import { useEffect, useState } from "react";
import apiconnect from "../../servises/ApiConnect";

function RoleManagement() {
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [editingRole, setEditingRole] = useState(null);

    const [roleForm, setRoleForm] = useState({
        name: "",
        description: ""
    });

    const getRoleIcon = (roleName) => {
        const icons = {
            ADMIN: "bi-crown",
            MANAGER: "bi-clipboard",
            LIBRARIAN: "bi-book",
            MEMBER: "bi-person"
        };
        return icons[roleName] || "bi-key";
    };

    const getRoleColor = (roleName) => {
        const colors = {
            ADMIN: "#DC2626",
            MANAGER: "#D97706",
            LIBRARIAN: "#7C3AED",
            MEMBER: "#059669"
        };
        return colors[roleName] || "#6B7280";
    };

    useEffect(() => {
        fetchRoles();
    }, []);

    const fetchRoles = async () => {
        try {
            setLoading(true);

            const data = await apiconnect.getData("/api/admin/roles");

            setRoles(data);
            setError("");
        } catch (err) {
            console.error(err);
            setError("Failed to fetch roles");
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setRoleForm({
            name: "",
            description: ""
        });

        setEditingRole(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            if (editingRole) {
                await apiconnect.putData(
                    `/api/admin/roles/${editingRole.id}`,
                    roleForm
                );

                setSuccess("Role updated successfully");
            } else {
                await apiconnect.postData(
                    "/api/admin/roles",
                    roleForm
                );

                setSuccess("Role created successfully");
            }

            resetForm();
            await fetchRoles();
        } catch (err) {
            console.error(err);
            setError(
                editingRole
                    ? "Failed to update role"
                    : "Failed to create role"
            );
        }
    };

    const handleEdit = (role) => {
        setEditingRole(role);

        setRoleForm({
            name: role.name,
            description: role.description || ""
        });

        setError("");
        setSuccess("");
    };

    const handleDeactivate = async (roleId) => {
        if (!window.confirm("Are you sure you want to deactivate this role?")) {
            return;
        }

        try {
            await apiconnect.postData(
                `/api/admin/roles/${roleId}/deactivate`,
                {}
            );

            setSuccess("Role deactivated successfully");
            setError("");

            await fetchRoles();
        } catch (err) {
            console.error(err);
            setError("Failed to deactivate role");
        }
    };

    const handleActivate = async (roleId) => {
        try {
            await apiconnect.postData(
                `/api/admin/roles/${roleId}/activate`,
                {}
            );

            setSuccess("Role activated successfully");
            setError("");

            await fetchRoles();
        } catch (err) {
            console.error(err);
            setError("Failed to activate role");
        }
    };

    const isSystemRole = (roleName) => {
        return ["ADMIN", "MANAGER", "LIBRARIAN", "MEMBER"]
            .includes(roleName);
    };

    if (loading) {
        return <div className="admin-dashboard">Loading roles...</div>;
    }

    return (
        <div className="admin-dashboard">

            <section className="admin-panel">

                <div className="admin-panel-header">
                    <h2 className="admin-panel-title">
                        {editingRole ? "Edit Role" : "Create New Role"}
                    </h2>
                    <span className="admin-panel-subtitle">
                        {editingRole ? "Update role details" : "Define user permissions"}
                    </span>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="admin-modal-form"
                >

                    <div className="admin-form-group">
                        <label>Role Name *</label>

                        <input
                            type="text"
                            value={roleForm.name}
                            onChange={(e) =>
                                setRoleForm({
                                    ...roleForm,
                                    name: e.target.value
                                })
                            }
                            placeholder="Example: ASSISTANT"
                            maxLength="100"
                            required
                        />
                    </div>

                    <div className="admin-form-group">
                        <label>Description</label>

                        <textarea
                            value={roleForm.description}
                            onChange={(e) =>
                                setRoleForm({
                                    ...roleForm,
                                    description: e.target.value
                                })
                            }
                            placeholder="Describe the responsibilities of this role"
                            maxLength="255"
                            rows="3"
                        />
                    </div>

                    <div className="admin-modal-footer">

                        {editingRole && (
                            <button
                                type="button"
                                className="admin-btn admin-btn-secondary"
                                onClick={resetForm}
                            >
                                Cancel
                            </button>
                        )}

                        <button
                            type="submit"
                            className="admin-btn admin-btn-primary"
                        >
                            {editingRole ? "Update Role" : "Create Role"}
                        </button>

                    </div>

                </form>

            </section>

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

            <section className="admin-panel">

                <div className="admin-panel-header">
                    <h2 className="admin-panel-title">
                        All Roles ({roles.length})
                    </h2>
                </div>

                <div className="admin-table-wrapper">

                    <table className="admin-table admin-table-hover">

                        <thead>
                            <tr>
                                <th>Role</th>
                                <th>Description</th>
                                <th>Status</th>
                                <th>Created At</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>

                            {roles.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="5"
                                        className="admin-table-empty"
                                    >
                                        <div className="admin-empty-state">
                                            <i className="bi bi-key admin-empty-icon"></i>
                                            <p>No roles found</p>
                                            <small>Create your first role to get started</small>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                roles.map((role) => (
                                    <tr key={role.id}>

                                        <td>
                                            <div className="admin-role-cell">
                                                <div
                                                    className="admin-role-icon"
                                                    style={{
                                                        backgroundColor: getRoleColor(role.name) + "20",
                                                        color: getRoleColor(role.name)
                                                    }}
                                                >
                                                    <i className={`bi ${getRoleIcon(role.name)}`}></i>
                                                </div>
                                                <div>
                                                    <div className="admin-role-name">
                                                        {role.name}
                                                    </div>
                                                    <div className="admin-role-id">
                                                        #{role.id}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="admin-role-description">
                                                {role.description || <span className="admin-text-muted">No description</span>}
                                            </div>
                                        </td>

                                        <td>
                                            <span
                                                className={`admin-badge admin-badge-${role.active ? "active" : "inactive"}`}
                                            >
                                                {role.active ? "Active" : "Inactive"}
                                            </span>
                                        </td>

                                        <td>
                                            {role.createdAt
                                                ? new Date(role.createdAt).toLocaleDateString()
                                                : "-"}
                                        </td>

                                        <td>
                                            <div className="admin-action-buttons admin-role-actions">

                                                {!isSystemRole(role.name) && (
                                                    <button
                                                        className="admin-btn-icon admin-btn-edit"
                                                        onClick={() => handleEdit(role)}
                                                        disabled={!role.active}
                                                        title="Edit role"
                                                    >
                                                        <i className="bi bi-pencil"></i>
                                                    </button>
                                                )}

                                                {!isSystemRole(role.name) && (
                                                    role.active ? (
                                                        <button
                                                            className="admin-btn-icon admin-btn-delete"
                                                            onClick={() => handleDeactivate(role.id)}
                                                            title="Deactivate role"
                                                        >
                                                            <i className="bi bi-lock"></i>
                                                        </button>
                                                    ) : (
                                                        <button
                                                            className="admin-btn-icon admin-btn-activate"
                                                            onClick={() => handleActivate(role.id)}
                                                            title="Activate role"
                                                        >
                                                            <i className="bi bi-unlock"></i>
                                                        </button>
                                                    )
                                                )}

                                                {isSystemRole(role.name) && (
                                                    <span className="admin-system-badge">System</span>
                                                )}

                                            </div>
                                        </td>

                                    </tr>
                                ))
                            )}

                        </tbody>

                    </table>

                </div>

            </section>

        </div>
    );
}

export default RoleManagement;
