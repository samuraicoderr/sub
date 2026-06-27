import OperationsShell from "@/components/operations/OperationsShell";
import { PaymentDetailPage } from "@/components/operations/OperationsPages";

export default function PaymentDetailRoute() {
  return (
    <OperationsShell>
      <PaymentDetailPage />
    </OperationsShell>
  );
}

