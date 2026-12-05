import type { Metadata } from "next";
import { DashboardHome } from "@/app/dashboard/dashboard-home";
import { RequireAuth } from "@/components/require-auth";

export const metadata: Metadata = {
  title: "Ledgers",
};

export default function DashboardPage() {
  return (
    <RequireAuth>
      <DashboardHome />
    </RequireAuth>
  );
}
