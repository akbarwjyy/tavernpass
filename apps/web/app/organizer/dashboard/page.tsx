import type { Metadata } from "next";
import OrganizerDashboard from "./organizer-dashboard";
import "./dashboard.css";

export const metadata: Metadata = {
  title: "Organizer dashboard | TavernPass",
  description: "Review on-chain event and ticket statistics for your organizer wallet.",
};

export default function OrganizerDashboardPage() {
  return <OrganizerDashboard />;
}
