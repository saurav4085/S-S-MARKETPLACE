# Cloudflare Workers Free backend assessment

Checked 29 December 2026.

## Result

The current backend is not verified for Cloudflare Workers Free and should not be treated as reliable on that tier without adaptation and deployed measurements.

## Findings

- Workers Free documents a 10 ms CPU allowance per HTTP request, 128 MB memory, and a 1-second Worker startup limit.
- The backend uses NestJS and Express with a Node server entry point. It has no backend Worker entry point. The OpenNext bundle currently builds the frontend, with API requests forwarded to an external backend URL.
- Password creation and checking use Node's scrypt with default parameters.
- A local Node test ran 12 password creations and 12 password verifications using the existing compiled security functions. Only a synthetic password was used. No database records were read or modified.
- CPU time from process.cpuUsage was 31?47 ms for each operation. Median creation was 47 ms and median verification was 46 ms. All 24 samples exceeded 10 ms.
- Local Node CPU measurements include thread-pool work and are not equivalent to Cloudflare's CPU accounting or hardware. These figures identify risk and cannot establish a deployed Worker failure rate.
- Existing process-local rate limits would be distributed across Worker isolates. A shared rate limiter is needed for consistent enforcement.
- Prisma/PostgreSQL connections and NestJS startup memory still require Workers runtime validation.

## Recommendation

Use a Node hosting free tier for the existing backend for the current demo. Keep the frontend on Cloudflare and PostgreSQL on Neon. Do not reduce password-hashing strength to fit hosting limits.

For a fully Cloudflare deployment, first adapt the backend entry point, validate database and cryptographic API compatibility, then measure deployed CPU, memory, startup, and concurrent requests. Authentication CPU is the primary free-tier concern. There was no Cloudflare deployment or paid resource creation during this assessment.

## Sources

- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/workers/runtime-apis/nodejs/crypto/
