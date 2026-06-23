import Sidebar from "@/components/Sidebar";
import { DonorsProvider } from "@/hooks/useDonors";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <DonorsProvider>
      <div className="min-h-screen bg-gray-50">
        <Sidebar />
        <main className="ml-64 min-h-screen p-8">{children}</main>
      </div>
    </DonorsProvider>
  );
}
