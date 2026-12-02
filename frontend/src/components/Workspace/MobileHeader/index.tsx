"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogOut as LogOutIcon,
  Menu as MenuIcon,
  Shield as ShieldIcon,
  Trash2 as TrashIcon,
  X as XIcon,
} from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { ConfirmDialog } from "@/src/components/ui/ConfirmDialog";
import { useAuth } from "@/src/context/AuthContext";
import { usersApi } from "@/src/lib/api";
import { NotificationsBell } from "../NotificationsBell";

const links = [
  ["Overview", "/dashboard"],
  ["My tasks", "/my-tasks"],
  ["Calendar", "/calendar"],
];

export function MobileHeader({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState("");
  const router = useRouter();
  const { user, logout } = useAuth();

  async function signOut() {
    setOpen(false);
    await logout();
    router.push("/login");
  }

  function closeDeleteDialog() {
    if (deleting) return;
    setConfirmingDelete(false);
    setPassword("");
  }

  async function deleteAccount() {
    if (!password) {
      toast.error("Enter your current password to continue");
      return;
    }

    setDeleting(true);
    try {
      await usersApi.deleteAccount(password);
      toast.success("Your account and data were deleted");
      setPassword("");
      setConfirmingDelete(false);
      await logout();
      router.push("/");
    } catch (cause) {
      // The API re-authenticates first, so a wrong password deletes nothing.
      toast.error(
        cause instanceof Error
          ? cause.message
          : "Could not delete the account",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <header className="relative z-20 flex h-14 items-center justify-between border-b border-white/10 bg-zinc-900/90 px-4 backdrop-blur md:hidden">
      <Link
        href="/"
        className="flex items-center gap-2 font-semibold text-white"
      >
      <span className="text-lg font-bold tracking-tight">
        kanban<span className="text-emerald-300">Flow</span>
      </span>
      
      </Link>
      <span className="text-xs text-zinc-400">{title}</span>
      <div className="flex items-center gap-3">
        <NotificationsBell />
        <button
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
          className="text-zinc-300"
        >
          {open ? <XIcon size={18} /> : <MenuIcon size={18} />}
        </button>
      </div>
      {open && (
        <nav className="absolute inset-x-3 top-full mt-2 grid gap-1 rounded-xl border border-white/10 bg-zinc-900 p-2 shadow-xl">
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm text-zinc-300 hover:bg-white/5"
            >
              {label}
            </Link>
          ))}
          <div className="mt-1 border-t border-white/10 px-3 pb-1 pt-2.5">
            <p className="truncate text-sm font-semibold text-white">
              {user?.name}
            </p>
            <p className="truncate text-[11px] text-zinc-500">{user?.email}</p>
          </div>
          <button
            onClick={() => void signOut()}
            className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-zinc-300 hover:bg-rose-950/40 hover:text-rose-300"
          >
            <LogOutIcon size={15} /> Log out
          </button>
          <Link
            href="/privacy"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            <ShieldIcon size={15} /> Privacy policy
          </Link>
          <button
            onClick={() => {
              setOpen(false);
              setConfirmingDelete(true);
            }}
            className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-zinc-400 hover:bg-rose-950/40 hover:text-rose-300"
          >
            <TrashIcon size={15} /> Delete account
          </button>
        </nav>
      )}

      <ConfirmDialog
        open={confirmingDelete}
        onClose={closeDeleteDialog}
        onConfirm={() => void deleteAccount()}
        loading={deleting}
        confirmDisabled={password.length === 0}
        danger
        title="Delete your account?"
        description="This permanently removes your account, the boards you own and all of their tasks. This cannot be undone. Confirm your current password to continue."
        confirmLabel="Delete account"
      >
        <label className="block">
          <span className="mb-1.5 block text-[10px] font-semibold tracking-wider text-zinc-500">
            CURRENT PASSWORD
          </span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            disabled={deleting}
            onChange={(event) => setPassword(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && password) {
                event.preventDefault();
                void deleteAccount();
              }
            }}
            placeholder="Your current password"
            className="h-10 w-full rounded-lg border border-white/10 bg-zinc-900/70 px-3 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-700/60"
          />
        </label>
      </ConfirmDialog>
    </header>
  );
}
