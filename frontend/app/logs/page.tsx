import OperationsShell from "@/components/operations/OperationsShell";
import { LogsPage } from "@/components/operations/OperationsPages";

export default function LogsRoute() {
  return (
    <OperationsShell>
      <LogsPage />
    </OperationsShell>
  );
}

