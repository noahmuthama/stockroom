
import AccessLayout from "../../components/AccessLayout";
import RoleAccessForm from "../../components/RoleAccessForm";

export default function StorekeeperAccess() {
  return (
    <AccessLayout>
      <RoleAccessForm
        role="storekeeper"
        title="Storekeeper Access"
        allowRegistration={false}
      />
    </AccessLayout>
  );
}
