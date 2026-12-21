export type FintarEnvironment = "test" | "live";

export function getFintarEnvironment(
  secretKey: string | undefined = process.env.FINTAR_SECRET_KEY,
  deploymentEnvironment: string | undefined = process.env.VERCEL_ENV,
  nodeEnvironment: string | undefined = process.env.NODE_ENV,
): FintarEnvironment | null {
  const environment = secretKey?.startsWith("ft_test_")
    ? "test"
    : secretKey?.startsWith("ft_live_")
      ? "live"
      : null;
  if (!environment) return null;

  const isProductionDeployment =
    nodeEnvironment === "production" ||
    deploymentEnvironment === "production" ||
    deploymentEnvironment === "preview";
  if (isProductionDeployment && environment !== "live") return null;

  return environment;
}
