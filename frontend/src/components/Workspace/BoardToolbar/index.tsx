import {
  Filter as FilterIcon,
  Search as SearchIcon,
} from "lucide-react";
import { FilterSelect } from "@/src/components/ui/Select";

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
      <div className="flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/70 pl-3 pr-1.5 text-xs text-zinc-300">
        <FilterIcon size={13} className="shrink-0 text-zinc-500" />
        <FilterSelect
          bare
          ariaLabel="Filter by priority"
          onChange={onFilterChange}
          value={filter}
        >
          <option>All tasks</option>
          <option>Urgent</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </FilterSelect>
      </div>
    </div>
  );
}
