import AccessLayout from "../../components/AccessLayout";
import RoleAccessForm from "../../components/RoleAccessForm";

export default function ManagerAccess() {
  return (
    <AccessLayout>
      <RoleAccessForm role="manager" title="Manager Access" />
    </AccessLayout>
  );
}