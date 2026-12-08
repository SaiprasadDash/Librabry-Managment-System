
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

                <h2 className="admin-panel-title">
                    {editingRole ? "Edit Role" : "Create New Role"}
                </h2>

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

                <h2 className="admin-panel-title">
                    All Roles ({roles.length})
                </h2>

                <div className="admin-table-wrapper">

                    <table className="admin-table">

                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Role Name</th>
                                <th>Description</th>
                                <th>Status</th>
                                <th>Created At</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>

                            {roles.length === 0 ? (
                                <tr>
                                    <td colSpan="6" style={{ textAlign: "center" }}>
                                        No roles found
                                    </td>
                                </tr>
                            ) : (
                                roles.map((role) => (
                                    <tr key={role.id}>

                                        <td>#{role.id}</td>

                                        <td className="admin-book-title">
                                            {role.name}
                                        </td>

                                        <td>
                                            {role.description || "-"}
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
                                                    >
                                                        Edit
                                                    </button>
                                                )}

                                                {!isSystemRole(role.name) && (
                                                    role.active ? (
                                                        <button
                                                            className="admin-btn-icon admin-btn-delete"
                                                            onClick={() => handleDeactivate(role.id)}
                                                        >
                                                            Deactivate
                                                        </button>
                                                    ) : (
                                                        <button
                                                            className="admin-btn-icon"
                                                            onClick={() => handleActivate(role.id)}
                                                        >
                                                            Activate
                                                        </button>
                                                    )
                                                )}

                                                {isSystemRole(role.name) && (
                                                    <span>System role</span>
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
