"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export default function SitePreloader() {
  const [visible, setVisible] = useState(true);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const startedAt = Date.now();
    let hideTimeout: number | undefined;
    const hide = () => {
      const remainingTime = Math.max(0, 1350 - (Date.now() - startedAt));
      hideTimeout = window.setTimeout(() => setVisible(false), remainingTime);
    };

    if (document.readyState === "complete") {
      hide();
    } else {
      window.addEventListener("load", hide, { once: true });
    }

    const fallbackTimeout = window.setTimeout(() => setVisible(false), 4500);
    return () => {
      window.removeEventListener("load", hide);
      window.clearTimeout(fallbackTimeout);
      if (hideTimeout !== undefined) window.clearTimeout(hideTimeout);
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#f3f7fc] text-slate-900"
          style={{
            backgroundImage:
              "radial-gradient(ellipse at 50% 44%, rgba(56, 145, 220, 0.12), transparent 46%), linear-gradient(145deg, #ffffff 0%, #f4f8fd 58%, #edf4fb 100%)",
          }}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -8 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.32, ease: "easeOut" }}
          aria-hidden="true"
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(76, 115, 160, 0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(76, 115, 160, 0.18) 1px, transparent 1px)",
              backgroundSize: "64px 64px",
              maskImage: "radial-gradient(ellipse at center, #000 0%, transparent 68%)",
            }}
          />
          <div className="pointer-events-none absolute inset-x-0 top-[16%] h-px bg-gradient-to-r from-transparent via-sky-500/20 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-[16%] h-px bg-gradient-to-r from-transparent via-sky-500/15 to-transparent" />

          <motion.div
            className="relative flex w-full flex-col items-center px-6 text-center"
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="relative mb-8 grid h-[min(42svh,285px)] w-[min(74vw,300px)] place-items-center">
              <motion.div
                className="absolute inset-[18%] rounded-full bg-sky-400/12 blur-[70px]"
                animate={shouldReduceMotion ? undefined : { opacity: [0.35, 0.7, 0.35], scale: [0.9, 1.08, 0.9] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
              />
              <motion.img
                src="/images/logo-mark.png"
                alt=""
                className="relative h-auto max-h-full w-full object-contain drop-shadow-[0_8px_20px_rgba(31,66,119,0.12)]"
                initial={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.9, y: shouldReduceMotion ? 0 : 8 }}
                animate={shouldReduceMotion
                  ? { opacity: 1, scale: 1, y: 0 }
                  : { opacity: 1, scale: [1, 1.025, 1], y: [0, -4, 0] }}
                transition={shouldReduceMotion
                  ? { duration: 0.45 }
                  : {
                      opacity: { duration: 0.6 },
                      scale: { duration: 3.2, repeat: Infinity, ease: "easeInOut", delay: 0.45 },
                      y: { duration: 3.2, repeat: Infinity, ease: "easeInOut", delay: 0.45 },
                    }}
              />
            </div>

            <motion.p
              className="font-display text-xs font-bold uppercase text-slate-900 sm:text-sm"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.2 }}
            >
              Kohinoor City Office Towers
            </motion.p>
            <motion.p
              className="mt-2 text-[9px] font-medium uppercase text-slate-500"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.35 }}
            >
              Industrial Estate &amp; Premises Co-op Society Ltd
            </motion.p>

            <div className="mt-8 w-[min(64vw,280px)]">
              <div className="h-[3px] w-full overflow-hidden rounded-full bg-slate-300/70">
                <motion.div
                  className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#3568c1] via-sky-500 to-[#8bbcf2]"
                  initial={{ scaleX: 0 }}
                  animate={shouldReduceMotion ? { scaleX: 1 } : { scaleX: [0.08, 1, 0.08] }}
                  transition={shouldReduceMotion
                    ? { duration: 0.5, delay: 0.4 }
                    : { duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: 0.25 }}
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}