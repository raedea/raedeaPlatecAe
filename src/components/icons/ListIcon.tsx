import type { SVGProps } from "react";

export default function ListIcon({
  className =a "",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <circle cx="4" cy="5" r="2" fill="currentColor" stroke="none" />
      <line x1="10" y1="5" x2="20" y2="5" />
      <circle cx="4" cy="12" r="2" fill="currentColor" stroke="none" />
      <line x1="10" y1="12" x2="20" y2="12" />
      <circle cx="4" cy="19" r="2" fill="currentColor" stroke="none" />
      <line x1="10" y1="19" x2="20" y2="19" />
    </svg>
  );
}