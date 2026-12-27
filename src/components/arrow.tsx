/**
 * The arrow beside links and buttons. It is drawn, because the web fonts have
 * no arrow characters. The shape and size follow the DM Sans arrow, in
 * thousandths of the text size, so it scales with the words next to it.
 */
export function Arrow({ back = false, label }: { back?: boolean; label?: string }) {
  return (
    <svg
      className="arrow"
      viewBox="0 0 780 740"
      fill="none"
      stroke="currentColor"
      strokeWidth="108"
      strokeLinejoin="bevel"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path
        d="M40 372H700M347 38L700 372L347 702"
        transform={back ? "matrix(-1 0 0 1 780 0)" : undefined}
      />
    </svg>
  );
}
