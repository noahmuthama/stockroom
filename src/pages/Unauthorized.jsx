
import { logoutUser } from "../firebase/auth";
import { useNavigate } from "react-router-dom";

export default function Unauthorized() {
  const navigate = useNavigate();

  async function handleLogout() {
    await logoutUser();
    navigate("/");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-5 dark:bg-slate-950">
      <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-xl dark:bg-slate-900">
        <h1 className="text-3xl font-bold text-red-600">
          Access Denied
        </h1>

        <p className="mt-4 text-sm text-slate-500">
          Your account does not have permission to access this area.
          Contact the StockRoom Manager if you believe this is an error.
        </p>

        <button
          onClick={handleLogout}
          className="mt-7 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white"
        >
          Return to access page
        </button>
      </div>
    </div>
  );
}
