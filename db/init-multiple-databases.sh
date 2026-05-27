#!/bin/sh
set -eu

for database in "${AUTH_DB_NAME:-auth_db}" "${PROJECT_DB_NAME:-project_db}" "${TICKET_DB_NAME:-ticket_db}" "${COMMENT_DB_NAME:-comment_db}"; do
  echo "Creating database ${database} if it does not exist"
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres <<-EOSQL
    SELECT 'CREATE DATABASE ${database}'
    WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '${database}')\gexec
EOSQL
done
