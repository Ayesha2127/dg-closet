import { revalidateTag } from "next/cache";

export function safeRevalidateTag(tag: string): void {
  try {
    revalidateTag(tag);
  } catch {
    // The tag store is unavailable in isolated unit tests and non-Next runtimes.
  }
}
