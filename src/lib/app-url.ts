export function resolvePublicAppUrl(env: NodeJS.ProcessEnv): string | undefined {
  const configuredUrl = env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredUrl) return configuredUrl;
  if (env.NETLIFY !== 'true') return undefined;

  const isPreview = env.CONTEXT === 'deploy-preview' || env.CONTEXT === 'branch-deploy';
  const candidates = isPreview ? [env.DEPLOY_PRIME_URL, env.URL] : [env.URL, env.DEPLOY_PRIME_URL];

  for (const candidate of candidates) {
    const url = candidate?.trim();
    if (url) return url;
  }

  return undefined;
}
