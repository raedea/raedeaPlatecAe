// components/icons/BackArrow.tsx
import type { SVGProps } from "react";

export default function BackArrow({
  className = "",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`size-5 shrink-0 rtl:rotate-180 ${className}`}
      {...props}
    >
      <path d="M21 12H3" />
      <path d="M9 18l-6-6 6-6" />
    </svg>
  );
}