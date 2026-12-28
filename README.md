# S&S Marketplace

S&S Marketplace is a furniture marketplace MVP with separate customer, vendor, and admin portals, a NestJS API, and a PostgreSQL schema managed by Prisma.

## Run the local demo

On Windows with Node.js 22.16 or later, run these commands from the project directory.

```powershell
npm.cmd ci
npm.cmd run demo
```

Open the [customer storefront](http://localhost:3000/) or [vendor portal](http://localhost:3000/vendor). Choose **Use demo customer** or **Use demo vendor** from the sign-in dialog.

| Account | Email | Demo password |
| --- | --- | --- |
| Customer | `customer@grain.demo` | `GrainDemo2026!` |
| Vendor | `vendor@grain.demo` | `GrainDemo2026!` |
| Second vendor | `studio@grain.demo` | `GrainDemo2026!` |

The demo runs embedded PostgreSQL via PGlite and stores local state under `.demo/`. It seeds 100 products across 10 categories with three images per product and example order histories. Demo checkout records a simulated payment and moves the order into the vendor queue. Keep the terminal running while using the demo. Use sample data and documents.

## Run against a PostgreSQL server

Copy `.env.example` to `.env`. Use Docker Compose for a local database or set `DATABASE_URL` to an existing development database. Generate a base64-encoded key for `KYC_ENCRYPTION_KEY` and keep it private.

```powershell
Copy-Item .env.example .env
docker compose up -d
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
npm.cmd run db:migrate
npm.cmd run dev
```

For optional seed data on a disposable development database, set `ALLOW_DEMO_SEED=1` and run `npm.cmd run db:seed`. The seeded accounts use publicly documented test passwords. Use `npm.cmd run build` for a release build and `npm.cmd start` with an HTTPS `APP_ORIGIN` behind a reverse proxy.

### Portable PostgreSQL on Windows

If Docker is unavailable, a Windows x64 development machine can run a standalone PostgreSQL 17 server from this project folder. Install the binaries once.

```powershell
npm.cmd install --prefix .local-postgres --save-exact --no-audit --no-fund @embedded-postgres/windows-x64@17.12.0-beta.19
npm.cmd run db:local -- start
npm.cmd run db:migrate
npm.cmd run dev
```

The bootstrap command binds PostgreSQL to `127.0.0.1:5432`, creates the `marketplace` database and app role, and writes generated credentials when `.env` is empty or absent. Keep `.local-postgres/` and `.env` private. Stop the database with `npm.cmd run db:local -- stop`. Database files persist between restarts. [Portable PostgreSQL binaries](https://github.com/leinelissen/embedded-postgres)

For Razorpay sandbox checkout, use `PAYMENT_MODE=razorpay` with `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Turn on automatic capture and configure a signed `payment.captured` webhook at `/api/payments/webhook` with `RAZORPAY_WEBHOOK_SECRET`. Configure the webhook only on an HTTPS test deployment the provider can reach. Checkout calculates amounts on the server and verifies captured payments before confirming orders. Live keys are disabled in this MVP. [Razorpay integration guide](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/)

## Workflows

- Customers can browse, search, and filter by category, view studio ratings and product specs, check out one studio at a time, track orders, rate delivered orders, and file return or refund requests.
- Vendors can register a studio, submit an encrypted verification document, and create or edit listings for review. The system adds a 20% markup to the base price. Listing photo URLs can be provided in viewing order for a multi-angle gallery. Archiving removes the listing from the storefront and preserves order history.
- Vendors can record paid walk-in orders, share the private booking code with the buyer, view order metrics, and record build, completion, dispatch readiness, and dispatch. The buyer can link their booking from **My orders** using the code and matching profile phone number.

## Operations

Open the [admin panel](http://localhost:3000/admin) to review vendor and delivery-partner KYC, approve listings, block or unblock accounts, manage the catalogue, assign deliveries, update delivery milestones, and handle support requests. The overview reports database-backed marketplace activity.

Apply migrations and provision a first administrator with `npm.cmd run admin:create`. The command generates a private password and saves sign-in details under `.local-admin/`, which Git ignores. It preserves existing accounts. Keep these credentials private. Delivery updates are operated from the admin panel.

The command-line tools use database credentials and are intended for a trusted local operator. For a PostgreSQL server use `npm.cmd run ops --` in place of `npm.cmd run demo:ops --`. Run demo commands from a second terminal while the demo is running.

```powershell
npm.cmd run demo:ops -- pending
npm.cmd run demo:ops -- review-kyc <vendor-id> <new-private-file.pdf>
npm.cmd run demo:ops -- approve-vendor <vendor-id>
npm.cmd run demo:ops -- approve-product <product-id>
npm.cmd run demo:ops -- deliveries
npm.cmd run demo:ops -- delivery <order-id> OUT_FOR_DELIVERY
npm.cmd run demo:ops -- delivery <order-id> DELIVERED
npm.cmd run demo:ops -- support
npm.cmd run demo:ops -- support-status <request-id> IN_REVIEW
```

Replace placeholders with IDs shown in the command output. The review command exports to a new file and refuses to overwrite existing files. Treat any exported document as sensitive. The command line also supports `reject-vendor`, `reject-product`, and closing reviewed support requests.

## Security and scope

The API uses password hashing, hashed database sessions in HttpOnly cookies, same-origin mutation checks, rate limits, strict input schemas, and role and ownership checks. PostgreSQL transactions protect order creation and build transitions. Payment verification checks the signature, provider order, currency, amount, and capture status. Order items retain the original price and product details.

This release is for local and sandbox use. A delivery-partner portal, automated refunds, vendor settlements, tax and shipping calculations, cloud app hosting, and native apps remain outside this MVP. The implementation keeps encrypted KYC files in PostgreSQL and uses in-process rate limits. A production deployment should move document handling to private scanned storage, introduce verified contact details and staff MFA, and use shared rate limiting.

Run `npm.cmd run check` for TypeScript validation. To run the workflow smoke check against an isolated demo, set `DEMO_INSTANCE=qa` before running the demo. In a second terminal set `CHECK_QA=1` and run `node scripts/smoke.mjs`. The check creates synthetic accounts, test listings, and test orders.

The sample product and interior photography is sourced from Unsplash and included locally for demo use. [Unsplash license](https://unsplash.com/license)
