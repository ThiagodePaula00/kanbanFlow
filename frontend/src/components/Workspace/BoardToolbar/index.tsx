import {
  ChevronDown as ChevronDownIcon,
  Filter as FilterIcon,
  Search as SearchIcon,
} from "lucide-react";

type BoardToolbarProps = {
  query: string;
  onQueryChange: (query: string) => void;
  filter: string;
  onFilterChange: (filter: string) => void;
};

export function BoardToolbar({
  query,
  onQueryChange,
  filter,
  onFilterChange,
}: BoardToolbarProps) {
  return (
    <div className="flex h-14 items-center gap-2 overflow-x-auto">
      <label className="flex h-9 min-w-40 items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/70 px-3 text-zinc-500">
        <SearchIcon size={14} />
        <input
          className="w-full bg-transparent text-xs text-white outline-none placeholder:text-zinc-500"
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search tasks..."
          value={query}
        />
      </label>
      <label className="flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/70 px-3 text-xs text-zinc-300">
        <FilterIcon size={13} />
        <select
          className="appearance-none bg-transparent outline-none"
          onChange={(event) => onFilterChange(event.target.value)}
          value={filter}
        >
          <option>All tasks</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>
        <ChevronDownIcon size={12} />
      </label>
    </div>
  );
}
