import { cn, colorFromId, initials } from "@/src/lib/utils";

type AvatarProps = {
  name?: string;
  id?: string;
  src?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
};

const sizeMap = {
  xs: "size-6 text-[10px]",
  sm: "size-7 text-xs",
  md: "size-9 text-sm",
  lg: "size-11 text-base",
};

export function Avatar({ name, id, src, size = "md", className }: AvatarProps) {
  return (
    <div
      title={name}
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white ring-2 ring-asphalt",
        sizeMap[size],
        className,
      )}
      style={{ backgroundColor: src ? undefined : colorFromId(id || name || "") }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name ?? ""} className="size-full object-cover" />
      ) : (
        initials(name)
      )}
    </div>
  );
}

export function AvatarStack({
  users = [],
  max = 4,
  size = "sm",
}: {
  users?: Array<{ id: string; name: string; avatar_url?: string | null }>;
  max?: number;
  size?: "xs" | "sm" | "md";
}) {
  const shown = users.slice(0, max);
  const extra = users.length - shown.length;
  return (
    <div className="flex items-center -space-x-2">
      {shown.map((user) => (
        <Avatar
          key={user.id}
          id={user.id}
          name={user.name}
          src={user.avatar_url}
          size={size}
        />
      ))}
      {extra > 0 && (
        <div className="flex size-7 items-center justify-center rounded-full bg-white/10 text-xs font-medium text-zinc-300 ring-2 ring-asphalt">
          +{extra}
        </div>
      )}
    </div>
  );
}
