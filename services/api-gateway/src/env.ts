export function validateEnv(config: Record<string, unknown>) {
  const required = [
    'JWT_SECRET',
    'AUTH_SERVICE_URL',
    'PROJECT_SERVICE_URL',
    'TICKET_SERVICE_URL',
    'COMMENT_SERVICE_URL'
  ];
  for (const key of required) {
    if (!config[key]) {
      throw new Error(`Missing required environment variable ${key}`);
    }
  }
  return config;
}
