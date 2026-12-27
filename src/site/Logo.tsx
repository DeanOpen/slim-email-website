/** The Slim Email mark: the app's icon, light or dark with the system theme (which the whole site follows). */
export function Logo({ className, size = 26 }: { className?: string; size?: number }) {
  return (
    <picture style={{ display: "contents" }}>
      <source srcSet="/logo-dark.png" media="(prefers-color-scheme: dark)" />
      <img className={className} src="/logo-light.png" width={size} height={size} alt="" />
    </picture>
  );
}
