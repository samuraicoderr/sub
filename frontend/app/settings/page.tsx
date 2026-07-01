import OperationsShell from "@/components/operations/OperationsShell";
import { SettingsPage } from "@/components/operations/OperationsPages";

export default function SettingsRoute() {
  return (
    <OperationsShell>
      <SettingsPage />
    </OperationsShell>
  );
}

