import Image from "next/image";
import manifest from "@/public/art/manifest.json";

export type ArtSlot = keyof typeof manifest.slots;

type Props = {
  slot: ArtSlot;
  /** Fill the positioned parent (object-cover) instead of using the file's own size. */
  fill?: boolean;
  /** Responsive sizes hint for next/image. */
  sizes?: string;
  /** Above the fold: load eagerly with high fetch priority. Everything else is lazy. */
  eager?: boolean;
  className?: string;
  /** Override the manifest alt text. */
  alt?: string;
};

/**
 * One named art slot from public/art/manifest.json. Swap a placeholder for a final photo or
 * render by changing that slot's src in the manifest; every page using the slot updates.
 */
export function Art({ slot, fill = false, sizes, eager = false, className = "", alt }: Props) {
  const a = manifest.slots[slot];
  const text = alt ?? a.alt;
  const common = {
    src: a.src,
    sizes,
    loading: eager ? ("eager" as const) : ("lazy" as const),
    fetchPriority: eager ? ("high" as const) : undefined,
  };
  return fill ? (
    <Image {...common} alt={text} fill sizes={sizes ?? "100vw"} className={`object-cover ${className}`} />
  ) : (
    <Image {...common} alt={text} width={a.width} height={a.height} className={className} />
  );
}
