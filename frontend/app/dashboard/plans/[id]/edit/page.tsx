import { PlanEdit } from "@/components/dashboard/PlanEdit";

interface EditPlanPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditPlanPage({ params }: EditPlanPageProps) {
  const { id } = await params;
  return <PlanEdit planId={id} />;
}
