import Link from "next/link";

interface EmptyExploreProps {
  message?: string;
}

export function EmptyExplore({
  message = "No data found. Add and process sources to populate this view.",
}: EmptyExploreProps) {
  return (
    <div className="text-center py-16">
      <div className="text-5xl mb-3" aria-hidden="true">⛄</div>
      <p className="font-heading font-semibold text-arctic text-lg">Nothing here yet</p>
      <p className="text-text-secondary text-sm mt-2 max-w-sm mx-auto">{message}</p>
      <Link
        href="/sources"
        className="btn-ice-pill text-sm px-5 py-2 mt-5 inline-flex"
      >
        Add Sources
      </Link>
    </div>
  );
}
