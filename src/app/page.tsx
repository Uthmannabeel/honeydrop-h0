import { listTripwires } from "@/lib/tokens";
import { Dashboard } from "@/components/Dashboard";

export const dynamic = "force-dynamic";

export default async function Page() {
  const initial = await listTripwires(50);
  return <Dashboard initial={initial} />;
}
