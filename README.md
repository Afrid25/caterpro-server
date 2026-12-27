# CaterPro (server)

CaterPro is a catering service management platform. Customers request fixed-price catering packages, managers accept and run the events, and customers pay online after the event. This repository holds the REST API. The website is in [caterpro-client](https://github.com/Afrid25/caterpro-client).

- **Live API:** https://caterpro-server-olive.vercel.app (check: `/api/health`)
- **Live site:** https://caterpro-client-theta.vercel.app

## Key features

**Customers**
- Request a booking. The server works out the total from its own price.
- Cancel while the request is pending, report an issue, and download a booking PDF.
- Pay the full amount through Stripe after the event is completed.
- Review a paid event, and keep a wishlist.

**Managers**
- Create, edit and delete their own packages.
- Accept or reject requests, and move an event one step at a time.
- Read their own events, payments and revenue.

**Admins**
- Approve partners, activate or deactivate managers, and change customer roles.
- Manage all packages and categories, and read all bookings and transactions.
- Answer reported issues and mark fraudulent bookings.

**How it stays safe**
- Every private request needs a token from BetterAuth. The role and the active status are read from the database, not from the token.
- A user reaches only their own bookings, payments and packages. Others look like missing ones.
- Each booking and payment change also checks the expected current state, so two clicks cannot do it twice.
- A booking is marked as paid only after the server has checked the session with Stripe.
- Booking changes, payments and assistant messages are limited per user. The count is in MongoDB, so it is shared by all Vercel functions.
- The assistant uses Gemini on the server. Package cards and their prices always come from the database.

## Tech stack

Node.js, Express 5, JavaScript (ES modules), MongoDB with Mongoose, Stripe, Google Gemini, Cloudinary, Vercel.

## npm packages

| Package | Used for |
|---|---|
| `express`, `cors` | The API |
| `mongoose` | MongoDB models and queries |
| `jose` | Checking the BetterAuth tokens |
| `zod` | Checking every body, query and id |
| `stripe` | Card payments |
| `@google/genai` | CaterPro Assistant |
| `nodemailer` | Emails about bookings and payments |
| `pdfkit` | Booking confirmation PDF |
| `dotenv` | Environment variables |

## Setup

You need Node.js 22 or newer, a MongoDB replica set (MongoDB Atlas has one), and accounts for Stripe and Cloudinary.

```bash
git clone https://github.com/Afrid25/caterpro-server.git
cd caterpro-server
npm install
cp .env.example .env
npm run dev
```

Fill in `.env` before the last command. The API runs on http://localhost:5000. The [client](https://github.com/Afrid25/caterpro-client) must run too, because it signs the tokens.

For a new live database, run `node scripts/build-indexes.js` once. In development the indexes are built at the start.

To fill the site settings with the defaults of the client, run `node scripts/seed-settings.js ../caterpro-client/src/config/site.js`. It never changes saved settings.

To make the first admin, register on the site and run `node scripts/make-admin.js <email>`.

### Environment variables

Names only. `.env.example` explains each one.

Required:
- `CLIENT_URL`
- `MONGODB_URI`
- `CLOUDINARY_URL`
- `STRIPE_SECRET_KEY` (a test key: the server refuses a live one)

Optional:
- `PORT`
- `EMAIL_USER` and `EMAIL_APP_PASSWORD`: without them no email is sent
- `GEMINI_API_KEY` and `GEMINI_MODEL`: without them the assistant is off

## Main API routes

All routes start with `/api`. Every answer is `{ success, data, meta }` or `{ success, error }`.

| Method and route | Who |
|---|---|
| `GET /packages`, `/packages/featured`, `/packages/:id` | Public |
| `GET /categories`, `/reviews`, `/reviews/latest`, `/settings` | Public |
| `GET, PATCH /users/me` | Any user |
| `GET /users`, `PATCH /users/:id/role` | Admin |
| `POST /managers/apply` | Customer |
| `GET /managers`, `PATCH /managers/:userId/approve`, `/reject`, `/active` | Admin |
| `POST /packages` | Manager |
| `PATCH, DELETE /packages/:id` | The owner or an admin |
| `POST, PATCH, DELETE /categories` | Admin |
| `PATCH /settings` | Admin |
| `POST /bookings`, `GET /bookings/mine`, `PATCH /bookings/:id/cancel` | Customer |
| `GET /bookings/managed`, `PATCH /bookings/:id/accept`, `/reject`, `/progress` | Manager |
| `GET /bookings/all`, `PATCH /bookings/:id/fraud` | Admin |
| `GET /bookings/:id`, `/bookings/:id/pdf` | Its customer, its manager or an admin |
| `POST /payments/checkout`, `/payments/verify` | Customer |
| `GET /payments/mine`, `/managed`, `/all` | Customer, manager, admin |
| `GET /stats/customer`, `/manager`, `/admin` | That role |
| `POST /reviews`, `GET, PUT, DELETE /wishlist` | Customer |
| `GET /notifications`, `POST /assistant/messages` | Any user |

## Test payment

Payments run in Stripe test mode. No real money moves. On the Stripe page use:

- Card number: `4242 4242 4242 4242`
- Expiry: any future date
- CVC: any three digits
