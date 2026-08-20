/** Cloudflare Workers Builds sets CI=true and WORKERS_CI=1. */
export function useCommittedArtifacts() {
  const ci =
    process.env.CI === "true" ||
    process.env.CI === "1" ||
    process.env.WORKERS_CI === "1";
  return ci && process.env.REFRESH_SNAPSHOTS !== "1";
}
