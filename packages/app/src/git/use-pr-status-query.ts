import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { usePullRequestConnection } from "@/git/pull-request-connection";
import { useForgeIntegrationEnabled } from "@/git/use-forge-integration";
import { checkoutPrStatusQueryKey } from "@/git/query-keys";
import { normalizeForge } from "@/git/forge";
import { selectPrHintFromStatus, type PrHint } from "@/git/pr-hint";
import { type CheckoutPrStatusPayload, normalizeCheckoutPrStatusPayload } from "@/git/pr-status";

interface UseCheckoutPrStatusQueryOptions {
  serverId: string;
  cwd: string;
  enabled?: boolean;
}

export type { CheckoutPrStatusPayload } from "@/git/pr-status";
export { selectPrHintFromStatus, type PrHint } from "@/git/pr-hint";

function selectWorkspacePrHint(payload: CheckoutPrStatusPayload): PrHint | null {
  return selectPrHintFromStatus(payload.status, payload.forge);
}

export function useCheckoutPrStatusQuery({
  serverId,
  cwd,
  enabled = true,
}: UseCheckoutPrStatusQueryOptions) {
  const { t } = useTranslation();
  const { client, isConnected } = usePullRequestConnection(serverId);
  const forgeIntegrationEnabled = useForgeIntegrationEnabled(serverId);

  const query = useQuery({
    queryKey: checkoutPrStatusQueryKey(serverId, cwd),
    queryFn: async () => {
      if (!client) {
        throw new Error(t("common.errors.daemonClientUnavailable"));
      }
      return normalizeCheckoutPrStatusPayload(await client.checkoutPrStatus(cwd));
    },
    enabled: !!client && isConnected && !!cwd && enabled && forgeIntegrationEnabled,
    staleTime: Infinity,
    // Refetch on mount only after explicit invalidation (e.g. reconnect) — see
    // useCheckoutStatusQuery for the rationale.
    refetchOnMount: true,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });

  // A cached payload from before the integration was turned off must not show.
  const data = forgeIntegrationEnabled ? query.data : undefined;

  return {
    status: data?.status ?? null,
    githubFeaturesEnabled: forgeIntegrationEnabled && (data?.githubFeaturesEnabled ?? true),
    authState: data?.authState,
    forge: normalizeForge(data?.forge),
    // Null until a response arrives, so callers that can infer the forge from
    // the remote URL (e.g. web-URL grammar) don't act on the github default.
    resolvedForge: data === undefined ? null : normalizeForge(data.forge),
    payloadError: data?.error ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
  };
}

export function useWorkspacePrHint({
  serverId,
  cwd,
  enabled = true,
}: UseCheckoutPrStatusQueryOptions): PrHint | null {
  const { t } = useTranslation();
  const { client, isConnected } = usePullRequestConnection(serverId);
  const forgeIntegrationEnabled = useForgeIntegrationEnabled(serverId);

  const query = useQuery<CheckoutPrStatusPayload, Error, PrHint | null>({
    queryKey: checkoutPrStatusQueryKey(serverId, cwd),
    queryFn: async () => {
      if (!client) {
        throw new Error(t("common.errors.daemonClientUnavailable"));
      }
      return normalizeCheckoutPrStatusPayload(await client.checkoutPrStatus(cwd));
    },
    enabled: !!client && isConnected && !!cwd && enabled && forgeIntegrationEnabled,
    staleTime: Infinity,
    // Refetch on mount only after explicit invalidation (e.g. reconnect) — see
    // useCheckoutStatusQuery for the rationale.
    refetchOnMount: true,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    select: selectWorkspacePrHint,
  });

  return forgeIntegrationEnabled ? (query.data ?? null) : null;
}
