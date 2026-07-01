import OperationsShell from "@/components/operations/OperationsShell";
import { NewProjectPage } from "@/components/operations/OperationsPages";

export default function NewProjectRoute() {
  return (
    <OperationsShell>
      <NewProjectPage />
    </OperationsShell>
  );
}

