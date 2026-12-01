"use client";

import { DesktopSidebar } from "../DesktopSidebar";
import { MobileHeader } from "../MobileHeader";
import { NotificationsBell } from "../NotificationsBell";
import { ProfileMenu } from "../ProfileMenu";

export function WorkspaceShell({
  section,
  onSearch,
  children,
}: {
  section: string;
  onSearch?: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-void text-frost">
      <DesktopSidebar active={section} onSearch={onSearch} />
      <main className="min-w-0 flex-1">
        <MobileHeader title={section} />
        <div className="hidden h-14 items-center justify-between border-b border-white/10 bg-asphalt/60 px-8 md:flex">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            Workspace <span>/</span>{" "}
            <strong className="font-medium text-zinc-300">{section}</strong>
          </div>
          <div className="flex items-center gap-2">
            <NotificationsBell />
            <ProfileMenu />
          </div>
        </div>
        <div className="mx-auto max-w-375 p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
