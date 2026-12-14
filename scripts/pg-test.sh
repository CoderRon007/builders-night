#!/bin/sh
# Spins up a throwaway Postgres, runs the API test against a production build using it, then cleans up.
exec > ~/bn-pgtest.log 2>&1
docker rm -f bn-pg >/dev/null 2>&1
docker run -d --name bn-pg -e POSTGRES_PASSWORD=pw -p 5433:5432 postgres:16-alpine
for i in $(seq 1 60); do docker exec bn-pg pg_isready -U postgres >/dev/null 2>&1 && break; sleep 1; done
sleep 2
cd ~/builders-night
DATABASE_URL=postgres://postgres:pw@localhost:5433/postgres ADMIN_PASSWORD=test-password-123 PORT=3003 NODE_ENV=production node dev-server.js > ~/bn-pg-server.log 2>&1 &
SRV=$!
sleep 3
BASE=http://localhost:3003 ADMIN_PASSWORD=test-password-123 node scripts/api-test.js
echo "--- deep link status:"
curl -s -o /dev/null -w "%{http_code}\n" localhost:3003/e/ABC123
kill $SRV
docker rm -f bn-pg >/dev/null 2>&1
echo DONE
