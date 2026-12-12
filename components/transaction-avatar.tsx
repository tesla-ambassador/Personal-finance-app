// The round picture next to a transaction. The sample data has photos; transactions you add
// yourself don't, so those show the name's initials on a color picked from the name.
import { cn } from "@/lib/utils";
import { themeObject } from "@/lib/constants";

const colors = Object.values(themeObject);

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "?").slice(0, 2)).toUpperCase();
}

/** The same name always gets the same color. */
function colorFor(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return colors[hash % colors.length];
}

export function TransactionAvatar({
  name,
  avatar,
  className,
}: {
  name: string;
  avatar: string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-full overflow-hidden shrink-0", className)}>
      {avatar ? (
        <img
          src={avatar.replace("assets/", "")}
          alt=""
          className="h-full w-full object-cover object-center"
        />
      ) : (
        <div
          aria-hidden="true"
          className="h-full w-full flex items-center justify-center text-white text-[0.75rem] font-bold"
          style={{ backgroundColor: colorFor(name) }}
        >
          {initials(name)}
        </div>
      )}
    </div>
  );
}
