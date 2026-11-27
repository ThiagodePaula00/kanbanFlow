export default function SprintSnapshot() {
  return (
    <article className="rounded-3xl border border-white/10 bg-asphalt p-5 shadow-2xl shadow-black/20 sm:col-span-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-grey-light/75">
          This sprint
        </span>
        <span className="rounded-full bg-emerald-900/50 px-2 py-0.5 text-[10px] font-semibold text-matcha">
          On track
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">
        24
      </p>
      <p className="text-xs text-zinc-500">tasks in flight</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-zinc-800 p-2.5">
          <p className="text-base font-semibold text-white">18</p>
          <p className="text-[10px] text-grey-light/75">Done</p>
        </div>
        <div className="rounded-xl bg-zinc-800 p-2.5">
          <p className="text-base font-semibold text-white">6</p>
          <p className="text-[10px] text-grey-light/75">In progress</p>
        </div>
      </div>
    </article>
  );
}
