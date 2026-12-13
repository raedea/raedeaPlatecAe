لاimport {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

export const MAX_SHEET_VH = 93;
export const MIN_SHEET_VH = 20;

export default function BottomSheet({
  open,
  onClose,
  title,
  closeLabel,
  vh,
  onVhChange,
  maxVh = MAX_SHEET_VH,
  defaultVh,
  header,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  vh: number;
  onVhChange: (vh: number) => void;
  /** الحد الأعلى لارتفاع الورقة عند السحب (بوحدة dvh) */
  maxVh?: number;
  /** الارتفاع الطبيعي للورقة؛ نصفه هو عتبة الإغلاق عند السحب */
  defaultVh?: number;
  /** إن وُجد يحل محل صف العنوان الافتراضي، ويكون جزءاً من الهيدر الثابت مع المقبض */
  header?: ReactNode;
  children: ReactNode;
}) {
  const dragging = useRef(false);
  // ارتفاع الورقة لحظة بدء السحب، يُستخدم عند عدم تحديد defaultVh
  const dragStartVh = useRef(vh);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const onHandleDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = true;
    dragStartVh.current = vh;
    setIsDragging(true);
  };

  const onHandleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    const pct = ((window.innerHeight - e.clientY) / window.innerHeight) * 100;
    onVhChange(Math.min(maxVh, Math.max(MIN_SHEET_VH, pct)));
  };

  const onHandleUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    setIsDragging(false);

    // عتبة الإغلاق: نصف الارتفاع الطبيعي للورقة
    const closeAt = (defaultVh ?? dragStartVh.current) / 2;
    if (vh < closeAt) {
      onVhChange(0);
      window.setTimeout(onClose, 300);
    }
  };

  return (
    <div
      role="dialog"
      aria-label={title}
      aria-modal="false"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center md:inset-x-auto md:bottom-0 md:right-0 md:top-0 md:justify-end"
    >
      <div
        className={`pointer-events-auto flex w-full max-w-md flex-col rounded-t-2xl border-2 border-b-0 border-black bg-white shadow-xl dark:border-neutral-700 dark:bg-[#1e1e1e] md:!h-full md:w-[380px] md:max-w-none md:rounded-none md:border-0 md:border-l-2 md:shadow-2xl lg:w-[440px] ${
          isDragging ? "" : "transition-[height] duration-300 ease-out"
        }`}
        style={{ height: `${vh}dvh` }}
      >
        {/* الهيدر الموحد: المقبض + الشريط في كتلة واحدة لا تتمرر */}
        <div
          className={`shrink-0 ${
            header ? "border-b border-black/10 dark:border-white/10" : ""
          }`}
        >
          <div
            onPointerDown={onHandleDown}
            onPointerMove={onHandleMove}
            onPointerUp={onHandleUp}
            onPointerCancel={onHandleUp}
            className="flex cursor-grab touch-none justify-center py-3 md:hidden"
            aria-hidden="true"
          >
            <span className="h-1.5 w-12 rounded-full bg-neutral-300 dark:bg-neutral-600" />
          </div>

          {header ?? (
            <div className="flex items-center justify-between px-4 pb-3 md:pt-4">
              <h3 className="text-sm font-semibold">{title}</h3>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-3 py-1 text-sm text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                {closeLabel}
              </button>
            </div>
          )}
        </div>

        {/* المحتوى فقط هو القابل للتمرير */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
          {children}
        </div>
      </div>
    </div>
  );
}