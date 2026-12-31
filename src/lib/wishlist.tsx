"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const STORAGE_KEY = "dg_wishlist";

type WishlistContextValue = {
  slugs: string[];
  has: (slug: string) => boolean;
  toggle: (slug: string) => void;
  remove: (slug: string) => void;
  ready: boolean;
};

const WishlistContext = createContext<WishlistContextValue>({
  slugs: [],
  has: () => false,
  toggle: () => {},
  remove: () => {},
  ready: false,
});

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [slugs, setSlugs] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      if (Array.isArray(parsed)) {
        setSlugs(parsed.filter((s): s is string => typeof s === "string"));
      }
    } catch {
      // corrupted storage — start fresh
    }
    setReady(true);
  }, []);

  const persist = useCallback((next: string[]) => {
    setSlugs(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // storage unavailable (private mode) — state still works in-session
    }
  }, []);

  const has = useCallback((slug: string) => slugs.includes(slug), [slugs]);

  const toggle = useCallback(
    (slug: string) => {
      persist(slugs.includes(slug) ? slugs.filter((s) => s !== slug) : [...slugs, slug]);
    },
    [slugs, persist],
  );

  const remove = useCallback(
    (slug: string) => persist(slugs.filter((s) => s !== slug)),
    [slugs, persist],
  );

  const value = useMemo(
    () => ({ slugs, has, toggle, remove, ready }),
    [slugs, has, toggle, remove, ready],
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  return useContext(WishlistContext);
}
