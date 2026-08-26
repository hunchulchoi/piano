import { avatarTone } from "@/lib/labels";

export function StudentAvatar({
  name,
  photoUrl,
  size = "md",
}: {
  name: string;
  photoUrl?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dim =
    size === "sm" ? "h-7 w-7 text-[11px]" : size === "lg" ? "h-16 w-16 text-xl" : "h-8 w-8 text-xs";
  if (photoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoUrl}
        alt={name}
        className={`shrink-0 rounded-full object-cover ${dim}`}
      />
    );
  }
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ${dim} ${avatarTone(name)}`}
    >
      {name.slice(0, 1)}
    </span>
  );
}
