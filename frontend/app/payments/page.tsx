import OperationsShell from "@/components/operations/OperationsShell";
import { PaymentsPage } from "@/components/operations/OperationsPages";

export default function PaymentsRoute() {
  return (
    <OperationsShell>
      <PaymentsPage />
    </OperationsShell>
  );
}

