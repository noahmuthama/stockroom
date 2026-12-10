
import { logoutUser } from "../firebase/auth";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function PendingApproval() {
  const navigate = useNavigate();
  const { profile } = useAuth();

  async function handleLogout() {
    await logoutUser();
    navigate("/");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-5 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl dark:bg-slate-900">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-3xl dark:bg-amber-950">
          ⏳
        </div>

        <h1 className="mt-5 text-2xl font-bold">Approval Pending</h1>

        <p className="mt-3 text-sm text-slate-500">
          Your StockRoom account has been created, but your access has not
          yet been approved by the Manager.
        </p>

        <p className="mt-4 text-sm font-medium">
          Account: {profile?.email}
        </p>

        <p className="mt-1 text-sm text-slate-500">
          Role: {profile?.role}
        </p>

        <button
          onClick={handleLogout}
          className="mt-7 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
