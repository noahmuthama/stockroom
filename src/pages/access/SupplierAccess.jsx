import AccessLayout from "../../components/AccessLayout";
import RoleAccessForm from "../../components/RoleAccessForm";

export default function SupplierAccess() {
  return (
    <AccessLayout>
      <RoleAccessForm
        role="supplier"
        title="Book Keeper"
        allowRegistration={true}
      />
    </AccessLayout>
  );
}