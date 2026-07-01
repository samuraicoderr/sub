import OperationsShell from "@/components/operations/OperationsShell";
import { ProjectsPage } from "@/components/operations/OperationsPages";

export default function ProjectsRoute() {
  return (
    <OperationsShell>
      <ProjectsPage />
    </OperationsShell>
  );
}

