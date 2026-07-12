"use client";

import { SessionProvider } from "next-auth/react";
import { MotionConfig } from "framer-motion";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      {/* reducedMotion="user" makes every Framer Motion animation in the
          app respect the OS-level prefers-reduced-motion setting. Native
          CSS animations (Tailwind's animate-ping/pulse/spin) are handled
          separately in globals.css. */}
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </SessionProvider>
  );
}
