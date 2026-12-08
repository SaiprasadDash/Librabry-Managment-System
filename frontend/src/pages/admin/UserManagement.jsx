
import { useState, useEffect } from "react";
import apiconnect from "../../servises/ApiConnect";

function UserManagement() {
    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [searchTerm, setSearchTerm] = useState("");
    const [roleFilter, setRoleFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const [editingUser, setEditingUser] = useState(null);

    const [editForm, setEditForm] = useState({
        name: "",
        email: "",
        enabled: true,
        roleId: ""
    });

    const [showAddUserModal, setShowAddUserModal] = useState(false);

    const [userForm, setUserForm] = useState({
        name: "",
        email: "",
        password: "",
        roleId: ""
    });

    useEffect(() => {
        fetchUsers();
        fetchRoles();
    }, []);

    const fetchUsers = async () => {
        try {
            setLoading(true);

            const data = await apiconnect.getData("/api/users");

            setUsers(data);
            setError(null);
        } catch (err) {
            console.error(err);
            setError("Failed to fetch users");
        } finally {
            setLoading(false);
        }
    };

    const fetchRoles = async () => {
        try {
            const data = await apiconnect.getData("/api/admin/roles");

            setRoles(
                data.filter(
                    (role) => role.active && role.name !== "ADMIN"
                )
            );
        } catch (err) {
            console.error(err);
            setError("Failed to fetch roles");
        }
    };

    const handleEdit = (user) => {
        setEditingUser(user);

        setEditForm({
            name: user.name,
            email: user.email,
            enabled: user.enabled,
            roleId: String(user.role.id)
        });
    };

    const handleUpdate = async (e) => {
        e.preventDefault();

        try {
            await apiconnect.putData(
                `/api/users/${editingUser.id}`,
                {
                    ...editForm,
                    roleId: Number(editForm.roleId)
                }
            );

            await fetchUsers();

            setEditingUser(null);
            setError(null);
        } catch (err) {
            console.error(err);
            setError("Failed to update user");
        }
    };

    const handleAddUser = async (e) => {
        e.preventDefault();

        try {
            await apiconnect.postData("/api/users", {
                ...userForm,
                roleId: Number(userForm.roleId)
            });

            await fetchUsers();

            setShowAddUserModal(false);

            setUserForm({
                name: "",
                email: "",
                password: "",
                roleId: ""
            });

            setError(null);
        } catch (err) {
            console.error(err);
            setError("Failed to create user");
        }
    };

    const handleDelete = async (userId) => {
        if (!window.confirm("Are you sure you want to disable this user?")) {
            return;
        }

        try {
            await apiconnect.deleteData(`/api/users/${userId}`);

            await fetchUsers();

            setError(null);
        } catch (err) {
            console.error(err);
            setError("Failed to disable user");
        }
    };

    const handleToggleStatus = async (user) => {
        try {
            await apiconnect.putData(`/api/users/${user.id}`, {
                name: user.name,
                email: user.email,
                enabled: !user.enabled,
                roleId: user.role.id
            });

            await fetchUsers();

            setError(null);
        } catch (err) {
            console.error(err);
            setError("Failed to update user status");
        }
    };

    const filteredUsers = users.filter((user) => {
        const matchesSearch =
            user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.email.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesRole =
            roleFilter === "" || user.role?.name === roleFilter;

        const matchesStatus =
            statusFilter === "" ||
            (statusFilter === "active" && user.enabled) ||
            (statusFilter === "inactive" && !user.enabled);

        return matchesSearch && matchesRole && matchesStatus;
    });

    const formatDate = (dateString) => {
        if (!dateString) return "-";

        const date = new Date(dateString);

        if (Number.isNaN(date.getTime())) return "-";

        return date.toLocaleDateString();
    };

    const getStatus = (enabled) => {
        return enabled ? "Active" : "Inactive";
    };

    const getStatusClass = (enabled) => {
        return enabled ? "active" : "inactive";
    };

    if (loading) {
        return <div className="admin-dashboard">Loading...</div>;
    }

    return (
        <div className="admin-dashboard">

            <div className="admin-filters">

                <div className="admin-search-box">
                    <input
                        type="text"
                        placeholder="Search by name or email..."
                        className="admin-search-input"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />

                    <button className="admin-search-btn">
                        Search
                    </button>
                </div>

                <div className="admin-filter-options">

                    <select
                        className="admin-filter-select"
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                    >
                        <option value="">All Roles</option>

                        {roles.map((role) => (
                            <option key={role.id} value={role.name}>
                                {role.name}
                            </option>
                        ))}
                    </select>

                    <select
                        className="admin-filter-select"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="">All Status</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>

                </div>

                <button
                    className="admin-btn admin-btn-primary"
                    onClick={() => setShowAddUserModal(true)}
                >
                    + Add User
                </button>

            </div>

            {error && (
                <div className="admin-error">
                    {error}
                    <button onClick={() => setError(null)}>×</button>
                </div>
            )}

            <section className="admin-panel">

                <h2 className="admin-panel-title">
                    User Management
                </h2>

                <div className="admin-table-wrapper">

                    <table className="admin-table">

                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Joined Date</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>

                            {filteredUsers.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="7"
                                        style={{
                                            textAlign: "center",
                                            padding: "20px"
                                        }}
                                    >
                                        No users found
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((user) => (
                                    <tr key={user.id}>

                                        <td>#{user.id}</td>

                                        <td className="admin-book-title">
                                            {user.name}
                                        </td>

                                        <td>{user.email}</td>

                                        <td>
                                            {user.role?.name ?? "-"}
                                        </td>

                                        <td>
                                            {formatDate(user.createdAt)}
                                        </td>

                                        <td>
                                            <span
                                                className={`admin-badge admin-badge-${getStatusClass(user.enabled)}`}
                                            >
                                                {getStatus(user.enabled)}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="admin-action-buttons">

                                                <button
                                                    className="admin-btn-icon admin-btn-edit"
                                                    title="Edit"
                                                    onClick={() => handleEdit(user)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    className="admin-btn-icon admin-btn-delete"
                                                    title="Disable user"
                                                    onClick={() => handleDelete(user.id)}
                                                    disabled={!user.enabled}
                                                >
                                                    Disable
                                                </button>

                                                <button
                                                    className="admin-btn-icon"
                                                    title={user.enabled ? "Deactivate" : "Activate"}
                                                    onClick={() => handleToggleStatus(user)}
                                                >
                                                    {user.enabled ? "Deactivate" : "Activate"}
                                                </button>

                                            </div>
                                        </td>

                                    </tr>
                                ))
                            )}

                        </tbody>

                    </table>

                </div>

                <div className="admin-pagination">
                    <span className="admin-pagination-info">
                        Showing {filteredUsers.length} of {users.length} users
                    </span>
                </div>

            </section>

            {/* Edit User Modal */}

            {editingUser && (
                <div
                    className="admin-modal-overlay"
                    onClick={() => setEditingUser(null)}
                >
                    <div
                        className="admin-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="admin-modal-header">
                            <h2>Edit User</h2>

                            <button
                                className="admin-modal-close"
                                onClick={() => setEditingUser(null)}
                            >
                                ×
                            </button>
                        </div>

                        <form
                            onSubmit={handleUpdate}
                            className="admin-modal-form"
                        >

                            <div className="admin-form-group">
                                <label>Name *</label>

                                <input
                                    type="text"
                                    value={editForm.name}
                                    onChange={(e) =>
                                        setEditForm({
                                            ...editForm,
                                            name: e.target.value
                                        })
                                    }
                                    required
                                />
                            </div>

                            <div className="admin-form-group">
                                <label>Email *</label>

                                <input
                                    type="email"
                                    value={editForm.email}
                                    onChange={(e) =>
                                        setEditForm({
                                            ...editForm,
                                            email: e.target.value
                                        })
                                    }
                                    required
                                />
                            </div>

                            <div className="admin-form-group">
                                <label>Role *</label>

                                <select
                                    value={editForm.roleId}
                                    onChange={(e) =>
                                        setEditForm({
                                            ...editForm,
                                            roleId: e.target.value
                                        })
                                    }
                                    required
                                >
                                    <option value="">Select Role</option>

                                    {roles.map((role) => (
                                        <option
                                            key={role.id}
                                            value={role.id}
                                        >
                                            {role.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="admin-form-group">
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={editForm.enabled}
                                        onChange={(e) =>
                                            setEditForm({
                                                ...editForm,
                                                enabled: e.target.checked
                                            })
                                        }
                                    />
                                    {" "}Enabled
                                </label>
                            </div>

                            <div className="admin-modal-footer">

                                <button
                                    type="button"
                                    className="admin-btn admin-btn-secondary"
                                    onClick={() => setEditingUser(null)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="admin-btn admin-btn-primary"
                                >
                                    Update
                                </button>

                            </div>

                        </form>

                    </div>
                </div>
            )}

            {/* Add User Modal */}

            {showAddUserModal && (
                <div
                    className="admin-modal-overlay"
                    onClick={() => setShowAddUserModal(false)}
                >
                    <div
                        className="admin-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="admin-modal-header">
                            <h2>Add New User</h2>

                            <button
                                className="admin-modal-close"
                                onClick={() => setShowAddUserModal(false)}
                            >
                                ×
                            </button>
                        </div>

                        <form
                            onSubmit={handleAddUser}
                            className="admin-modal-form"
                        >

                            <div className="admin-form-group">
                                <label>Name *</label>

                                <input
                                    type="text"
                                    value={userForm.name}
                                    onChange={(e) =>
                                        setUserForm({
                                            ...userForm,
                                            name: e.target.value
                                        })
                                    }
                                    required
                                />
                            </div>

                            <div className="admin-form-group">
                                <label>Email *</label>

                                <input
                                    type="email"
                                    value={userForm.email}
                                    onChange={(e) =>
                                        setUserForm({
                                            ...userForm,
                                            email: e.target.value
                                        })
                                    }
                                    required
                                />
                            </div>

                            <div className="admin-form-group">
                                <label>Password *</label>

                                <input
                                    type="password"
                                    value={userForm.password}
                                    onChange={(e) =>
                                        setUserForm({
                                            ...userForm,
                                            password: e.target.value
                                        })
                                    }
                                    minLength="8"
                                    required
                                />
                            </div>

                            <div className="admin-form-group">
                                <label>Role *</label>

                                <select
                                    value={userForm.roleId}
                                    onChange={(e) =>
                                        setUserForm({
                                            ...userForm,
                                            roleId: e.target.value
                                        })
                                    }
                                    required
                                >
                                    <option value="">Select Role</option>

                                    {roles.map((role) => (
                                        <option
                                            key={role.id}
                                            value={role.id}
                                        >
                                            {role.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="admin-modal-footer">

                                <button
                                    type="button"
                                    className="admin-btn admin-btn-secondary"
                                    onClick={() => {
                                        setShowAddUserModal(false);

                                        setUserForm({
                                            name: "",
                                            email: "",
                                            password: "",
                                            roleId: ""
                                        });
                                    }}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="admin-btn admin-btn-primary"
                                >
                                    Add User
                                </button>

                            </div>

                        </form>

                    </div>
                </div>
            )}

        </div>
    );
}

export default UserManagement;
