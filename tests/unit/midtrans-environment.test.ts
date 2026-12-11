import { describe, expect, it } from 'vitest';
import { getMidtransEnvironment } from '../../src/features/billing/services/midtrans-environment';

describe('Midtrans environment configuration', () => {
  it('defaults to Sandbox outside production deployments', () => {
    expect(getMidtransEnvironment(undefined, undefined, 'development')).toBe('sandbox');
  });

  it('rejects Sandbox or missing mode in production and Preview deployments', () => {
    expect(getMidtransEnvironment('sandbox', 'production', 'production')).toBeNull();
    expect(getMidtransEnvironment(undefined, 'production', 'production')).toBeNull();
    expect(getMidtransEnvironment('sandbox', 'preview', 'production')).toBeNull();
  });

  it('requires explicit Production mode for production deployments', () => {
    expect(getMidtransEnvironment('production', 'production', 'production')).toBe('production');
  });

  it('rejects Sandbox in any standalone production runtime', () => {
    expect(getMidtransEnvironment('sandbox', undefined, 'production')).toBeNull();
  });
});
