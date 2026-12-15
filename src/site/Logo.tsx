/** The Slim Email mark: an envelope drawn with one slim stroke. */
export function Logo({ className, size = 22 }: { className?: string; size?: number }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2.75" y="5.25" width="18.5" height="13.5" rx="3.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3.5 7.25 12 13l8.5-5.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
