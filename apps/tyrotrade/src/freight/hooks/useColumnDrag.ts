import * as React from "react";

export function useColumnDrag(move: (from: number, to: number) => void) {
  const [dragIndex, setDragIndex] = React.useState<number | null>(null);
  const [overIndex, setOverIndex] = React.useState<number | null>(null);
  const suppressClickRef = React.useRef(false);

  const finish = () => {
    suppressClickRef.current = true;
    setDragIndex(null);
    setOverIndex(null);
  };

  const headerProps = (index: number) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => {
      setDragIndex(index);
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", String(index));
    },
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (overIndex !== index) setOverIndex(index);
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      if (dragIndex !== null) move(dragIndex, index);
      finish();
    },
    onDragEnd: finish,
    onPointerDown: () => {
      suppressClickRef.current = false;
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (!e.altKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault();
      move(index, index + (e.key === "ArrowLeft" ? -1 : 1));
    },
  });

  const takeClick = (): boolean => {
    if (!suppressClickRef.current) return false;
    suppressClickRef.current = false;
    return true;
  };

  const dropSide = (index: number): "before" | "after" | null =>
    overIndex === index && dragIndex !== null && dragIndex !== index ? (dragIndex < index ? "after" : "before") : null;

  return { dragIndex, headerProps, takeClick, dropSide };
}
