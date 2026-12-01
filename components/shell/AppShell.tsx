import type { ReactNode } from "react";
import { BottomNav } from "@/components/nav/BottomNav";
import { SideNav } from "@/components/nav/SideNav";
import { ReminderWatcher } from "@/components/pwa/ReminderWatcher";
import { PwaStatus } from "@/components/pwa/PwaStatus";
import { SyncScheduler } from "@/components/sync/SyncScheduler";

// Responsive frame: sidebar on tablet and desktop, bottom bar on phones.
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <SideNav />
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-28 pt-8 md:px-10 md:pb-16 md:pt-12">
          {children}
        </main>
      </div>
      <BottomNav />
      <PwaStatus />
      <ReminderWatcher />
      <SyncScheduler />
    </div>
  );
}
