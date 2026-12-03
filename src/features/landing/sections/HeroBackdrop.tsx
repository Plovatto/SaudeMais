const BLOBS = ['halo', 'tide'] as const;

export function HeroBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div data-lp-aurora>
        {BLOBS.map((blob) => (
          <span key={blob} data-lp-blob={blob} />
        ))}
      </div>
      <span data-lp-grain className="absolute inset-0" />
    </div>
  );
}
