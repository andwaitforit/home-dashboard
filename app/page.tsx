import Dashboard from "@/components/Dashboard";
import { ui } from "@/lib/config";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <Dashboard
      config={{
        calendarRefreshMs: ui.calendarRefreshMs,
        weatherRefreshMs: ui.weatherRefreshMs,
      }}
    />
  );
}
