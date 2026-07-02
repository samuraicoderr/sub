import { CustomerDetail } from "@/components/dashboard/CustomerDetail";

interface CustomerDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function CustomerDetailPage({ params }: CustomerDetailPageProps) {
  const { id } = await params;
  return <CustomerDetail customerId={id} />;
}
