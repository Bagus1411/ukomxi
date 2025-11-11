"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// Simple top progress bar shown briefly on route changes
function TopProgress({ visible }: { visible: boolean }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!visible) return;
    setWidth(0);
    const id = setInterval(() => {
      setWidth((w) => Math.min(98, w + Math.random() * 12));
    }, 150);
    return () => clearInterval(id);
  }, [visible]);
  return (
    <div className="pointer-events-none fixed left-0 right-0 top-0 z-[60] h-0.5">
      <div
        className={`transition-opacity duration-200 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      >
        <div
          className="h-0.5 bg-red-600 shadow-[0_0_8px_rgba(220,38,38,.6)]"
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

export default function RouteTransitions({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const search = useSearchParams();
  const key = useMemo(
    () => `${pathname}?${search?.toString() ?? ""}`,
    [pathname, search]
  );

  const [progressVisible, setProgressVisible] = useState(false);

  // Show progress shortly on every route change; combined with loading.tsx this eliminates black flashes
  useEffect(() => {
    setProgressVisible(true);
    const t1 = setTimeout(() => setProgressVisible(false), 1200);
    return () => clearTimeout(t1);
  }, [key]);

  return (
    <>
      <TopProgress visible={progressVisible} />
      {/* Keep TopProgress state co-located */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={key}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
