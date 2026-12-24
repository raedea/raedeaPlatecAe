import { useEffect, useRef, useState } from "react";
import { GRID, Option, PdfShell, Thumb, usePdfFile, usePdfText, useTask } from "@/components/pdf/PdfShell";
import { baseName, extractPages, loadPdf, moveItem } from "@/components/pdf/utils";

export default function PdfOrganize() {
  const t = usePdfText();
  const task = useTask();
  const { file, thumbs, open } = usePdfFile(task, true);
  const [order, setOrder] = useState<number[]>([]);
  const from = useRef<number | null>(null);
  const reset = () => setOrder(thumbs.map((_, i) => i));

  useEffect(reset, [thumbs]);

  return (
    <PdfShell
      task={task}
      hasFiles={!!file}
      canRun={order.length > 0}
      onFiles={open}
      resetKey={`${file?.name}${file?.size}${order.join()}`}
      settings={
        <div className="flex flex-wrap gap-2">
          <Option onClick={() => setOrder((o) => [...o].reverse())}>{t("reverse")}</Option>
          <Option onClick={reset}>{t("reset")}</Option>
        </div>
      }
      onRun={async () => ({ blob: await extractPages(await loadPdf(file!), order), name: `${baseName(file!)}-organized.pdf` })}
    >
      <div className={GRID}>
        {order.map((page, i) => (
          <div
            key={page}
            draggable
            onDragStart={() => (from.current = i)}
            onDragEnd={() => (from.current = null)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => from.current !== null && setOrder(moveItem(order, from.current, i))}
            className="cursor-grab"
          >
            <Thumb src={thumbs[page]} label={`${t("page")} ${page + 1}`}>
              <div className="flex justify-center gap-1">
                <Option onClick={() => setOrder(moveItem(order, i, i - 1))} disabled={i === 0}><span aria-label={t("up")}>↑</span></Option>
                <Option onClick={() => setOrder(moveItem(order, i, i + 1))} disabled={i === order.length - 1}><span aria-label={t("down")}>↓</span></Option>
                <Option onClick={() => setOrder(order.filter((p) => p !== page))}><span aria-label={t("remove")}>✕</span></Option>
              </div>
            </Thumb>
          </div>
        ))}
      </div>
    </PdfShell>
  );
}