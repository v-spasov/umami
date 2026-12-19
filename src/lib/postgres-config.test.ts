import { afterEach, describe, expect, test, vi } from 'vitest';
import { postgresConfig } from './postgres-config';

const url = 'postgres://user:pass@localhost:5432/umami?sslmode=require&schema=public';

describe('postgresConfig', () => {
  afterEach(() => vi.unstubAllEnvs());

  test('leaves the connection unchanged by default', () => {
    expect(postgresConfig(url)).toEqual({ connectionString: url });
  });

  test('caps connections per instance', () => {
    vi.stubEnv('DATABASE_POOL_MAX', '2');
    expect(postgresConfig(url)).toEqual({ connectionString: url, max: 2, idleTimeoutMillis: 2000 });
  });

  test('verifies the host against the given certificate authority', () => {
    vi.stubEnv('DATABASE_CA_CERT', 'line one\\nline two');
    expect(postgresConfig(url)).toEqual({
      connectionString: 'postgres://user:pass@localhost:5432/umami?schema=public',
      ssl: { ca: 'line one\nline two', rejectUnauthorized: true },
    });
  });
});
