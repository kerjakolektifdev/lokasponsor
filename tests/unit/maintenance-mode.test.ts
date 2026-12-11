import { describe, expect, it } from 'vitest';
import { isMaintenanceMode } from '../../src/lib/maintenance-mode';

describe('maintenance mode defaults', () => {
  it('defaults to maintenance in production and open in development', () => {
    expect(isMaintenanceMode(undefined, 'production')).toBe(true);
    expect(isMaintenanceMode(undefined, 'development')).toBe(false);
  });

  it('respects an explicit mode override in either environment', () => {
    expect(isMaintenanceMode('true', 'development')).toBe(true);
    expect(isMaintenanceMode('false', 'production')).toBe(false);
  });
});
