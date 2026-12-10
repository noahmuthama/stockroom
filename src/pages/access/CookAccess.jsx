
import RoleAccessForm from "../../components/RoleAccessForm";

export default function CookAccess() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-5 dark:bg-slate-950">
      <RoleAccessForm
        role={["cook", "chiefCook"]}
        title="Cook & Chief Cook Access"
        allowRegistration={true}
      />
    </div>
  );
}
