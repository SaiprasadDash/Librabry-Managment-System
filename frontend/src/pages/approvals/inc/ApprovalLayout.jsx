
import { Outlet } from "react-router-dom";
import Header from "../../member/inc/Header";
import ApprovalSidebar from "./ApprovalSidebar";

function ApprovalLayout() {
    return (
        <div className="admin-layout">
            <Header />

            <div className="admin-body">
                <ApprovalSidebar />

                <main className="admin-main">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default ApprovalLayout;
