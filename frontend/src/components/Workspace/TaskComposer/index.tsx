import type { FormEvent } from "react";
import { X as XIcon } from "lucide-react";

type TaskComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
};

export function TaskComposer({
  value,
  onChange,
  onSubmit,
  onClose,
}: TaskComposerProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }
  return (
    <form
      className="mb-4 flex gap-2 rounded-xl border border-white/10 bg-asphalt p-3"
      onSubmit={handleSubmit}
    >
      <input
        autoFocus
        className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
        onChange={(event) => onChange(event.target.value)}
        placeholder="What needs to get done?"
        value={value}
      />
      <button
        className="rounded-lg bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-bright"
        type="submit"
      >
        Add task
      </button>
      <button
        aria-label="Close task form"
        className="rounded p-2 text-zinc-400 hover:bg-white/5"
        onClick={onClose}
        type="button"
      >
        <XIcon size={16} />
      </button>
    </form>
  );
}
