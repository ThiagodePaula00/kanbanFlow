"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Mail as MailIcon, Send as SendIcon } from "lucide-react";
import { Modal } from "@/src/components/ui/Modal";
import { FilterSelect } from "@/src/components/ui/Select";
import { invitationsApi } from "@/src/lib/api";

/** Sends a board invitation; the recipient accepts or declines in the bell. */
export function InviteModal({
  open,
  onClose,
  boardId,
  boardTitle,
}: {
  open: boolean;
  onClose: () => void;
  boardId?: string;
  boardTitle?: string;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "admin">("member");
  const [sending, setSending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!boardId) {
      toast.error("Create a board before inviting people");
      return;
    }

    setSending(true);
    try {
      await invitationsApi.create(boardId, { email: email.trim(), role });
      toast.success(`Invitation sent to ${email.trim()}`);
      setEmail("");
      setRole("member");
      onClose();
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : "Could not send the invitation",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Invite to board"
      description={
        boardTitle
          ? `Send an invitation to collaborate on “${boardTitle}”.`
          : "Send an invitation to collaborate on this board."
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-[10px] font-semibold tracking-wider text-zinc-500">
            EMAIL
          </span>
          <span className="flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/70 px-3 text-zinc-500 focus-within:border-emerald-700/60">
            <MailIcon size={14} />
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="teammate@company.com"
              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-zinc-500"
            />
          </span>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[10px] font-semibold tracking-wider text-zinc-500">
            ROLE
          </span>
          <FilterSelect
            ariaLabel="Invitation role"
            value={role}
            onChange={(value) => setRole(value as "member" | "admin")}
            className="w-full justify-between rounded-lg border border-white/10 bg-zinc-900/70 px-3"
          >
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </FilterSelect>
        </label>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-white/10 px-3 text-xs text-zinc-300 transition hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={sending || !email.trim()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-60"
          >
            <SendIcon size={13} /> {sending ? "Sending…" : "Send invitation"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
