import { RefObject, useEffect } from "react";
import { Platform, ScrollView } from "react-native";

// Só no site: deixa arrastar uma lista horizontal com o mouse (clicar, segurar e puxar
// para o lado), como no celular. Se a pessoa arrastou, o clique que vem junto é
// ignorado, para não abrir o jogo sem querer. No app não faz nada (o toque já arrasta).
// `ready`: passe true quando a lista já está na tela (o efeito liga de novo nessa hora).
export function useWebDragScroll(ref: RefObject<ScrollView | null>, ready = true) {
  useEffect(() => {
    if (Platform.OS !== "web" || !ready) return;
    const node = (ref.current as unknown as { getScrollableNode?: () => HTMLElement } | null)?.getScrollableNode?.();
    if (!node) return;
    let startX = 0;
    let startLeft = 0;
    let down = false;
    let moved = false;

    const onDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      down = true;
      moved = false;
      startX = e.clientX;
      startLeft = node.scrollLeft;
    };
    const onMove = (e: MouseEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) < 6) return;
      moved = true;
      node.style.cursor = "grabbing";
      node.style.scrollBehavior = "auto";
      node.scrollLeft = startLeft - dx;
      e.preventDefault();
    };
    const onUp = () => {
      down = false;
      node.style.cursor = "";
      node.style.scrollBehavior = "";
    };
    // Depois de arrastar, engole o clique (fase de captura, antes do botão da capa)
    const onClick = (e: MouseEvent) => {
      if (moved) {
        e.stopPropagation();
        e.preventDefault();
        moved = false;
      }
    };
    const onDragStart = (e: DragEvent) => e.preventDefault(); // imagens não "saem" arrastadas

    node.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    node.addEventListener("click", onClick, true);
    node.addEventListener("dragstart", onDragStart);
    return () => {
      node.removeEventListener("mousedown", onDown);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      node.removeEventListener("click", onClick, true);
      node.removeEventListener("dragstart", onDragStart);
    };
  }, [ref, ready]);
}
