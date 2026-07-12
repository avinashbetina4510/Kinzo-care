import Link from "next/link";

export default function NotFound() {
  return (
    <div className="pt-[72px] min-h-[80vh] flex flex-col items-center justify-center text-center px-4">
      <span className="text-kinzo-teal font-semibold text-sm uppercase tracking-widest mb-4">
        404
      </span>
      <h1 className="text-4xl font-bold text-kinzo-navy mb-4">
        Page not found.
      </h1>
      <p className="text-kinzo-muted text-base mb-8 max-w-md">
        The page you are looking for does not exist or may have moved.
      </p>
      <Link href="/" className="btn-primary">
        Back to Home
      </Link>
    </div>
  );
}
