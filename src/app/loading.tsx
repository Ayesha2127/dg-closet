export default function Loading() {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-[1400px] items-center justify-center px-5 py-20">
      <div className="text-center">
        <p className="font-serif text-3xl tracking-[0.2em] text-ink">DG CLOSET</p>
        <div
          role="status"
          aria-label="Loading page"
          className="mx-auto mt-5 h-1 w-28 overflow-hidden rounded-full bg-mauve/30"
        >
          <span className="block h-full w-1/2 animate-pulse rounded-full bg-mauve-deep" />
        </div>
      </div>
    </div>
  );
}
