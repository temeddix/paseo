import { useDaemonConfig } from "@/hooks/use-daemon-config";

/**
 * Whether the host's "Git forge integration" setting is on. While the config
 * loads, and for daemons that predate the setting, the integration counts as on.
 */
export function useForgeIntegrationEnabled(serverId: string | null): boolean {
  const { config } = useDaemonConfig(serverId);
  return config?.forgeIntegration !== false;
}
