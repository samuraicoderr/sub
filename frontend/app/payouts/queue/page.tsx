import OperationsShell from "@/components/operations/OperationsShell";
import { PayoutQueuePage } from "@/components/operations/OperationsPages";

export default function PayoutQueueRoute() {
  return (
    <OperationsShell>
      <PayoutQueuePage />
    </OperationsShell>
  );
}

