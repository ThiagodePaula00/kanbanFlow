"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ChevronDown, LogOut, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/src/components/ui/ConfirmDialog";
import { useAuth } from "@/src/context/AuthContext";
import { usersApi } from "@/src/lib/api";
import { initials } from "@/src/lib/utils";

/** Signed-in user chip in the top-right header, with the account menu. */
export function ProfileMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  async function deleteAccount() {
    setDeleting(true);
    try {
      await usersApi.deleteAccount();
      toast.success("Your account and data were deleted");
      setConfirmingDelete(false);
      logout();
      router.push("/");
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Could not delete the account",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-full border border-white/10 bg-zinc-900/70 py-1 pl-1 pr-2.5 text-xs text-zinc-300 transition hover:bg-white/5"
      >
        <span className="grid size-7 place-items-center rounded-full bg-emerald-900 text-[9px] font-bold text-emerald-100">
          {initials(user?.name ?? "Account")}
        </span>
        <span className="hidden max-w-28 truncate sm:block">
          {user?.name ?? "Account"}
        </span>
        <ChevronDown size={12} />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-56 rounded-xl border border-white/10 bg-zinc-900 p-2 shadow-2xl shadow-black/50">
          <div className="border-b border-white/10 px-2 pb-2">
            <p className="truncate text-xs font-semibold text-white">
              {user?.name ?? "Account"}
            </p>
            <p className="truncate text-[10px] text-zinc-500">{user?.email}</p>
          </div>
          <button
            onClick={() => {
              setOpen(false);
              logout();
              router.push("/login");
            }}
            className="mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs text-zinc-300 transition hover:bg-rose-950/40 hover:text-rose-300"
          >
            <LogOut size={14} /> Log out
          </button>
          <button
            onClick={() => {
              setOpen(false);
              setConfirmingDelete(true);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs text-zinc-400 transition hover:bg-rose-950/40 hover:text-rose-300"
          >
            <Trash2 size={14} /> Delete account
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
        onConfirm={() => void deleteAccount()}
        loading={deleting}
        danger
        title="Delete your account?"
        description="This permanently removes your account, the boards you own and all of their tasks. This cannot be undone."
        confirmLabel="Delete account"
      />
    </div>
  );
}
