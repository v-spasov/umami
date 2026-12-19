import { attachDatabasePool } from '@vercel/functions';
import { Pool, type PoolClient } from 'pg';
import { postgresConfig } from './postgres-config';

const TOO_MANY_CONNECTIONS = '53300';
const RETRY_FOR_MS = 8000;

type ConnectCallback = (error: Error | undefined, client?: PoolClient, done?: () => void) => void;

/** Waits for a free connection instead of failing when the database allows no more. */
class PatientPool extends Pool {
  private async connectWhenFree(): Promise<PoolClient> {
    const deadline = Date.now() + RETRY_FOR_MS;

    for (let delay = 50; ; delay = Math.min(delay * 2, 800)) {
      try {
        return await super.connect();
      } catch (e: any) {
        if (e?.code !== TOO_MANY_CONNECTIONS || Date.now() + delay > deadline) {
          throw e;
        }
        await new Promise(resolve => setTimeout(resolve, delay * (0.5 + Math.random())));
      }
    }
  }

  connect(): Promise<PoolClient>;
  connect(callback: ConnectCallback): void;
  connect(callback?: ConnectCallback): Promise<PoolClient> | void {
    const client = this.connectWhenFree();

    if (!callback) {
      return client;
    }

    client.then(
      c => callback(undefined, c, () => c.release()),
      e => callback(e, undefined, () => {}),
    );
  }
}

/**
 * With DATABASE_POOL_MAX the database allows few connections, so Vercel functions close theirs
 * before they are paused rather than holding them while idle.
 */
export function postgresPool(connectionString: string) {
  const config = postgresConfig(connectionString);

  if (!config.max) {
    return config;
  }

  const pool = new PatientPool(config);
  attachDatabasePool(pool);

  return pool;
}
