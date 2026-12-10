import AccessLayout from "../../components/AccessLayout";
import RoleAccessForm from "../../components/RoleAccessForm";

export default function CookAccess() {
  return (
    <AccessLayout>
      <RoleAccessForm
        role={["cook", "chiefCook"]}
        title="Cook & Chief Cook Access"
        allowRegistration={true}
      />
    </AccessLayout>
  );
}