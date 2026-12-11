export function isMaintenanceMode(
  configuredMode = process.env.MAINTENANCE_MODE,
  nodeEnvironment = process.env.NODE_ENV,
) {
  if (configuredMode === 'true') return true;
  if (configuredMode === 'false') return false;
  return nodeEnvironment === 'production';
}
