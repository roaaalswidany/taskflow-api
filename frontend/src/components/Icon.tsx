const paths = {
  edit: "M4 20h4L19 9l-4-4L4 16v4zm9-13 4 4",
  trash: "M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 11v5m4-5v5",
  logout: "M10 4H5v16h5m4-12 4 4-4 4m4-4H9",
};
export function Icon({ name, className = "" }: { name: keyof typeof paths; className?: string }) {
  return <svg className={`icon ${className}`} viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} /></svg>;
}
