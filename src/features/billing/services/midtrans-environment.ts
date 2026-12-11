export type MidtransEnvironment = 'sandbox' | 'production';

export function getMidtransEnvironment(
  configured: string | undefined = process.env.MIDTRANS_ENVIRONMENT,
  deploymentEnvironment: string | undefined = process.env.VERCEL_ENV,
  nodeEnvironment: string | undefined = process.env.NODE_ENV,
): MidtransEnvironment | null {
  const environment = configured ?? 'sandbox';
  if (environment !== 'sandbox' && environment !== 'production') return null;

  const isProductionDeployment =
    nodeEnvironment === 'production' ||
    deploymentEnvironment === 'production' ||
    deploymentEnvironment === 'preview';
  if (isProductionDeployment && environment !== 'production') return null;

  return environment;
}
