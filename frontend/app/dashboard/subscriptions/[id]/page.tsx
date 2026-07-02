import { SubscriptionDetail } from "@/components/dashboard/SubscriptionDetail";

interface SubscriptionDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function SubscriptionDetailPage({
  params,
}: SubscriptionDetailPageProps) {
  const { id } = await params;
  return <SubscriptionDetail subscriptionId={id} />;
}
