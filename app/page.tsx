import { AnalyzerDashboard } from "@/components/analyzer-dashboard";
import { getHistory } from "@/lib/history-store";

export default async function HomePage() {
  const history = await getHistory();

  return <AnalyzerDashboard initialHistory={history} />;
}
