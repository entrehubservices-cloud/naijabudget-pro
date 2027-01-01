#!/bin/sh
set -eu
if [ -n "${BOOTSTRAP_PASSWORD:-}" ]; then
  export NB_TEST_DATABASE=yes
  export MIGRATION_DB="Host=$TEST_HOST;Database=$TEST_DB;Username=$TEST_OWNER;Password=$BOOTSTRAP_PASSWORD;SSL Mode=Require"
  dotnet /migrate/NaijaBudget.Worker.dll migrate 001.sql
  unset MIGRATION_DB BOOTSTRAP_PASSWORD NB_TEST_DATABASE
fi
unset READER_PASSWORD STAFF_PASSWORD
exec dotnet NaijaBudget.AdminWeb.dll
