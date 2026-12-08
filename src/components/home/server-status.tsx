import { HomeActions } from "@/components/home/home-actions";
import { waitForGameServer } from "@/lib/server/health";

/**
 * Server component: waits for the game server's health check, then renders
 * the enabled buttons. Wrapped in <Suspense> on the page, so the page shows
 * the "waking up" state straight away and this part streams in when ready.
 */
export async function ServerStatus() {
  const online = await waitForGameServer();
  return <HomeActions state={online ? "online" : "offline"} />;
}
