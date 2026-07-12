// Runs once when the Next.js server starts (nodejs runtime only).
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startWatchdog } = await import("./lib/watchdog");
    startWatchdog();
  }
}
