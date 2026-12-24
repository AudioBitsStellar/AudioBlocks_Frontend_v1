import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  EnvConfigErrorBoundary,
  getEnvConfig,
  validateEnv,
} from '@/lib/env.validation';

function setValidEnvironment() {
  vi.stubEnv('NEXT_PUBLIC_CHAIN_ID', '11155111');
  vi.stubEnv('NEXT_PUBLIC_RPC_URL', 'https://rpc.example.test');
  vi.stubEnv('NEXT_PUBLIC_CONTRACT_ADDRESS', '0x1234567890123456789012345678901234567890');
  vi.stubEnv('NEXT_PUBLIC_USDC_ADDRESS', '0x1234567890123456789012345678901234567890');
  vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'https://api.example.test');
  vi.stubEnv('NEXT_PUBLIC_DYNAMIC_ENVIRONMENT_ID', 'test-environment');
  vi.stubEnv('NEXT_PUBLIC_API_TIMEOUT', '');
  vi.stubEnv('NEXT_PUBLIC_SEGMENT_WRITE_KEY', '');
  vi.stubEnv('NEXT_PUBLIC_LOG_LEVEL', '');
  vi.stubEnv('NEXT_PUBLIC_ENABLE_DEVTOOLS', '');
  vi.stubEnv('NEXT_PUBLIC_CACHE_TTL', '');
  vi.stubEnv('NEXT_PUBLIC_ANALYTICS_ENABLED', '');
}

describe('environment configuration validation', () => {
  beforeEach(setValidEnvironment);
  afterEach(() => vi.unstubAllEnvs());

  it('accepts a complete environment and applies configuration defaults', () => {
    expect(validateEnv()).toEqual({ isValid: true, errors: [] });
    expect(getEnvConfig()).toMatchObject({
      chainId: 11155111,
      rpcUrl: 'https://rpc.example.test',
      apiBaseUrl: 'https://api.example.test',
      apiTimeout: 30000,
      dynamicEnvId: 'test-environment',
      logLevel: 'info',
      enableDevtools: false,
      cacheTtl: 300000,
      analyticsEnabled: true,
    });
  });

  it('aggregates missing and malformed required variables', () => {
    vi.stubEnv('NEXT_PUBLIC_CHAIN_ID', 'not-a-number');
    vi.stubEnv('NEXT_PUBLIC_RPC_URL', 'not a URL');
    vi.stubEnv('NEXT_PUBLIC_CONTRACT_ADDRESS', '0x123');
    vi.stubEnv('NEXT_PUBLIC_USDC_ADDRESS', '');
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'not a URL');
    vi.stubEnv('NEXT_PUBLIC_DYNAMIC_ENVIRONMENT_ID', '');

    const validation = validateEnv();

    expect(validation.isValid).toBe(false);
    expect(validation.errors.map(({ variable }) => variable)).toEqual([
      'NEXT_PUBLIC_CHAIN_ID',
      'NEXT_PUBLIC_RPC_URL',
      'NEXT_PUBLIC_CONTRACT_ADDRESS',
      'NEXT_PUBLIC_USDC_ADDRESS',
      'NEXT_PUBLIC_API_BASE_URL',
      'NEXT_PUBLIC_DYNAMIC_ENVIRONMENT_ID',
    ]);
    expect(validation.errors[0]).toMatchObject({
      message: 'Invalid value - must be a number',
      solution: expect.stringContaining('valid chain ID'),
    });
  });

  it('throws an actionable error when configuration is invalid', () => {
    vi.stubEnv('NEXT_PUBLIC_CHAIN_ID', '');

    expect(() => getEnvConfig()).toThrow(
      'Environment configuration is invalid:\n- NEXT_PUBLIC_CHAIN_ID: Missing required environment variable'
    );
  });

  it('renders children for valid config and the error panel for invalid config', () => {
    const valid = render(
      <EnvConfigErrorBoundary>
        <span>Application ready</span>
      </EnvConfigErrorBoundary>
    );
    expect(screen.getByText('Application ready')).toBeInTheDocument();

    valid.unmount();
    vi.stubEnv('NEXT_PUBLIC_CHAIN_ID', '');

    render(
      <EnvConfigErrorBoundary>
        <span>Application ready</span>
      </EnvConfigErrorBoundary>
    );
    expect(screen.getByRole('heading', { name: /Configuration Error/ })).toBeInTheDocument();
    expect(screen.getByText(/NEXT_PUBLIC_CHAIN_ID/)).toBeInTheDocument();
  });
});
