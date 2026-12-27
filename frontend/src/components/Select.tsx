// Native <select> (keyboard and screen readers work as usual) with our own chevron.
export function Select({ wrapperClass = "", ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { wrapperClass?: string }) {
  return (
    <span className={`select-wrap ${wrapperClass}`}>
      <select {...props} />
      <svg className="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
    </span>
  );
}
