
import RoleAccessForm from "../../components/RoleAccessForm";

export default function StorekeeperAccess() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-5 dark:bg-slate-950">
      <RoleAccessForm role="storekeeper" title="Storekeeper Access" />
    </div>
  );
}
