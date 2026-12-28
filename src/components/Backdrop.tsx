// Decorative radar rings and a slow sweep behind every page.
export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="scope">
        <div className="sweep" />
      </div>
      <div className="glow" />
    </div>
  );
}
