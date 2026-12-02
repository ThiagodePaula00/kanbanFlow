type BoardPresenceUser = {
  userId: string;
  name: string;
  initials: string;
};

export function BoardPresence({ users }: { users: BoardPresenceUser[] }) {
  return (
    <section
      aria-label="People currently on this board"
      className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2"
    >
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="size-2 rounded-full bg-emerald-400"
        />
        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="text-xs font-medium text-zinc-300"
        >
          {users.length} {users.length === 1 ? "person" : "people"} on this
          board
        </p>
      </div>
      {users.length > 0 ? (
        <ul aria-label="Present board users" className="flex flex-wrap gap-2">
          {users.map((user) => (
            <li
              key={user.userId}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-2.5 text-xs text-zinc-300"
            >
              <span
                aria-hidden="true"
                className="flex size-5 items-center justify-center rounded-full bg-emerald-500/15 text-[9px] font-semibold text-emerald-200"
              >
                {user.initials}
              </span>
              {user.name}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-zinc-500">No one is currently present.</p>
      )}
    </section>
  );
}
