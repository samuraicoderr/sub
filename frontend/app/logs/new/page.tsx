import OperationsShell from "@/components/operations/OperationsShell";
import { NewLogPage } from "@/components/operations/OperationsPages";

export default function NewLogRoute() {
  return (
    <OperationsShell>
      <NewLogPage />
    </OperationsShell>
  );
}

