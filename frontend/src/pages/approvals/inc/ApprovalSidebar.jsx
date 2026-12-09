
import { NavLink } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";

function ApprovalSidebar() {
    const { role } = useAuth();

    return (
        <aside className="sidebar">
            <p className="sidebar-title">
                {role?.replaceAll("_", " ")} Panel
            </p>

            <nav className="sidebar-nav">
                <NavLink
                    to="/approvals"
                    className={({ isActive }) =>
                        isActive
                            ? "sidebar-link sidebar-link-active"
                            : "sidebar-link"
                    }
                >
                    <i className="bi bi-check-circle"></i>
                    Approvals
                </NavLink>
            </nav>
        </aside>
    );
}

export default ApprovalSidebar;
