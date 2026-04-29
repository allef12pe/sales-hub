"use client";

/**
 * NavigationProgress — barra de progresso no topo da tela durante transições.
 *
 * Estratégia:
 *   1. Patcha window.history.pushState/replaceState para detectar início da nav
 *   2. usePathname() → quando pathname muda, navegação completou → oculta barra
 *
 * Sem dependências externas. Usa a cor --primary do tema (amarelo 12P).
 */

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export function NavigationProgress() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [width, setWidth] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevPathname = useRef(pathname);

  // ── Funções de controle da barra ─────────────────────────────────────────

  const start = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (animRef.current) clearInterval(animRef.current);

    setVisible(true);
    setWidth(10);

    // Avança de forma assintótica até ~85% enquanto aguarda
    let current = 10;
    animRef.current = setInterval(() => {
      current += (85 - current) * 0.08;
      setWidth(Math.min(current, 85));
    }, 100);
  };

  const complete = () => {
    if (animRef.current) clearInterval(animRef.current);
    setWidth(100);
    timerRef.current = setTimeout(() => {
      setVisible(false);
      setWidth(0);
    }, 300);
  };

  // ── Detecta início de navegação via patch no history ─────────────────────

  useEffect(() => {
    const originalPush = window.history.pushState.bind(window.history);
    const originalReplace = window.history.replaceState.bind(window.history);

    window.history.pushState = (...args) => {
      start();
      return originalPush(...args);
    };
    window.history.replaceState = (...args) => {
      start();
      return originalReplace(...args);
    };

    return () => {
      window.history.pushState = originalPush;
      window.history.replaceState = originalReplace;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Pathname mudou = navegação concluída ─────────────────────────────────

  useEffect(() => {
    if (pathname !== prevPathname.current) {
      prevPathname.current = pathname;
      complete();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // ── Cleanup ───────────────────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (animRef.current) clearInterval(animRef.current);
    };
  }, []);

  if (!visible && width === 0) return null;

  return (
    <div
      role="progressbar"
      aria-hidden="true"
      className="fixed top-0 left-0 z-[9999] h-[2px] pointer-events-none"
      style={{
        width: `${width}%`,
        background: "hsl(45 100% 50%)",
        boxShadow: "0 0 8px hsl(45 100% 50% / 0.6)",
        transition: width === 100
          ? "width 150ms ease-out"
          : "width 100ms linear",
        opacity: visible ? 1 : 0,
        transitionProperty: width === 100 ? "width, opacity" : "width",
        ...(width === 100 && { transition: "width 150ms ease-out, opacity 300ms ease 150ms" }),
      }}
    />
  );
}
