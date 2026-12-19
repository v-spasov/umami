/**
 * Connection settings shared by the app and scripts/check-db.js.
 * DATABASE_POOL_MAX caps connections per server instance, for databases that allow few.
 * DATABASE_CA_CERT is the certificate authority of a database host without a publicly
 * trusted certificate.
 *
 * @param {string} connectionString
 */
export function postgresConfig(connectionString) {
  const max = Number(process.env.DATABASE_POOL_MAX) || undefined;
  const limits = max ? { max, idleTimeoutMillis: 5000 } : {};
  const ca = process.env.DATABASE_CA_CERT?.replaceAll('\\n', '\n');

  if (!ca) {
    return { connectionString, ...limits };
  }

  // An sslmode in the address would override the certificate check.
  const url = new URL(connectionString);
  url.searchParams.delete('sslmode');

  return {
    connectionString: url.toString(),
    ssl: { ca, rejectUnauthorized: true },
    ...limits,
  };
}
