import type { SVGProps } from "react";

export default function GridIcon({
  className = "",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <circle cx="5" cy="7" r="2.5" />
      <circle cx="12" cy="7" r="2.5" />
      <circle cx="19" cy="7" r="2.5" />
      <circle cx="5" cy="17" r="2.5" />
      <circle cx="12" cy="17" r="2.5" />
      <circle cx="19" cy="17" r="2.5" />
    </svg>
  );
}