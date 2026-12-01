"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bell as BellIcon,
  Check as CheckIcon,
  Loader2,
  X as XIcon,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/src/context/AuthContext";
import { useBoards } from "@/src/context/BoardsContext";
import { invitationsApi, type Invitation } from "@/src/lib/api";
import { connectSocket } from "@/src/lib/socket";
import { relativeTime } from "@/src/lib/utils";

/** Bell with pending board invitations, answered right from the notification. */
export function NotificationsBell() {
  const { user } = useAuth();
  const { refresh } = useBoards();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [answering, setAnswering] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;

    invitationsApi
      .list()
      .then((rows) => {
        if (active) setItems(rows);
      })
      .catch(() => {
        /* The bell stays empty when the API is unavailable. */
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const socket = connectSocket();
    const onInvitation = (invitation: Invitation) => {
      setItems((current) =>
        current.some((item) => item.id === invitation.id)
          ? current
          : [invitation, ...current],
      );
      toast(
        `${invitation.inviter?.name ?? "Someone"} invited you to “${invitation.boardTitle}”`,
      );
    };
    socket.on("invitation:created", onInvitation);
    return () => {
      socket.off("invitation:created", onInvitation);
    };
  }, [user]);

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

  async function answer(invitation: Invitation, accept: boolean) {
    setAnswering(invitation.id);
    try {
      if (accept) {
        await invitationsApi.accept(invitation.id);
        toast.success(`You joined “${invitation.boardTitle}”`);
        await refresh();
      } else {
        await invitationsApi.decline(invitation.id);
        toast("Invitation declined");
      }
      setItems((current) =>
        current.filter((item) => item.id !== invitation.id),
      );
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : "Could not answer the invitation",
      );
    } finally {
      setAnswering(null);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        aria-label="Notifications"
        onClick={() => setOpen((value) => !value)}
        className="relative grid size-8 place-items-center rounded-full text-zinc-400 transition hover:bg-white/5 hover:text-white"
      >
        <BellIcon size={16} />
        {items.length > 0 && (
          <span className="absolute right-0.5 top-0.5 grid min-w-3.5 place-items-center rounded-full bg-emerald-500 px-1 text-[8px] font-bold leading-3.5 text-emerald-950">
            {items.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-80 rounded-xl border border-white/10 bg-zinc-900 p-2 shadow-2xl shadow-black/50">
          <p className="px-2 py-1.5 text-[10px] font-semibold tracking-widest text-zinc-500">
            NOTIFICATIONS
          </p>
          {loading && (
            <span className="flex items-center gap-2 px-2 py-3 text-[11px] text-zinc-500">
              <Loader2 size={12} className="animate-spin" /> Loading…
            </span>
          )}
          {!loading && items.length === 0 && (
            <p className="px-2 py-3 text-[11px] text-zinc-500">
              No new notifications.
            </p>
          )}
          <div className="grid gap-1.5">
            {items.map((invitation) => (
              <div
                key={invitation.id}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-3"
              >
                <p className="text-[11px] leading-4 text-zinc-300">
                  <strong className="text-white">
                    {invitation.inviter?.name ?? "Someone"}
                  </strong>{" "}
                  invited you to{" "}
                  <strong className="text-white">
                    {invitation.boardTitle}
                  </strong>
                </p>
                <p className="mt-1 text-[10px] text-zinc-500">
                  {invitation.role === "admin" ? "Admin" : "Member"} ·{" "}
                  {relativeTime(invitation.createdAt)}
                </p>
                <div className="mt-2.5 flex gap-2">
                  <button
                    onClick={() => void answer(invitation, true)}
                    disabled={answering === invitation.id}
                    className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-700 px-2.5 text-[10px] font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-60"
                  >
                    <CheckIcon size={11} /> Accept
                  </button>
                  <button
                    onClick={() => void answer(invitation, false)}
                    disabled={answering === invitation.id}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/10 px-2.5 text-[10px] text-zinc-300 transition hover:bg-rose-950/40 hover:text-rose-300 disabled:opacity-60"
                  >
                    <XIcon size={11} /> Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
