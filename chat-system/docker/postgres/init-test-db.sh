#!/bin/sh
set -eu

psql \
  --username "$POSTGRES_USER" \
  --dbname "$POSTGRES_DB" \
  --set ON_ERROR_STOP=1 \
  --set test_database="$POSTGRES_TEST_DB" \
  --set app_user="$POSTGRES_USER" \
  --command 'CREATE DATABASE :"test_database" OWNER :"app_user";'
