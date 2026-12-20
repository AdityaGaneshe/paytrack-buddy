# PayTrack

PayTrack helps freelancers and small businesses track invoices, spot overdue payments, and recover money with ready-made reminder messages.

**Demo video:** <your link>

## The problem

Small businesses and freelancers often track invoices in notebooks, spreadsheets or chats. They forget who has paid, miss due dates, and feel awkward chasing money. Late payments hurt cash flow.

## The solution

PayTrack keeps clients and invoices in one place. It flags an invoice as overdue once its due date has passed, shows totals for pending, overdue and collected money, and generates a polite or firm reminder message for each overdue invoice, ready to copy and send.

## Features

- Client management: add, edit, delete (blocked while the client has invoices)
- Invoice management: add, edit, delete, mark as paid
- Overdue detection calculated on the server, so it is never out of date
- Dashboard with pending, overdue and collected totals (MongoDB aggregation)
- Filter invoices by status and client; filters live in the URL, so dashboard cards link to the filtered list
- Reminder generator with friendly and firm tones, with a copy button
- Validation on both client and server, with clear error messages
- Responsive layout

## Screenshots

| Dashboard | Invoices with filter |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Invoices](docs/screenshots/invoices.png) |

| Validation error | Reminder |
|---|---|
| ![Validation](docs/screenshots/validation.png) | ![Reminder](docs/screenshots/reminder.png) |

| Clients | Tests passing |
|---|---|
| ![Clients](docs/screenshots/clients.png) | ![Tests](docs/screenshots/tests.png) |

## Technologies

- **MongoDB** with Mongoose
- **Express.js** and **Node.js**
- **React** (Vite), React Router, Axios
- **Jest** and **Supertest** for API tests
- **ESLint** for linting
- **Code0** (VS Code extension) as the AI development tool

## Architecture

```
React (Vite)  --HTTP/JSON-->  Express API  --Mongoose-->  MongoDB
```

```
paytrack-buddy/
├── client/
│   └── src/
│       ├── components/   Navbar, ClientForm, InvoiceForm, ReminderModal
│       ├── pages/        Dashboard, Clients, Invoices
│       ├── services/     axios instance and one file per API area
│       └── utils/        date and money formatting
├── server/
│   ├── config/           database connection
│   ├── models/           Client, Invoice
│   ├── controllers/      client, invoice, dashboard logic
│   ├── routes/           URL to controller mapping
│   ├── middleware/       asyncHandler, error handling
│   ├── utils/            AppError, date helper, reminder text
│   ├── tests/            Jest and Supertest suites
│   ├── app.js            Express app (no server start, so tests can import it)
│   └── server.js         connects to the database and starts listening
└── docs/                 screenshots, known limitations
```

**Design decisions**

- **Overdue is calculated, not stored.** A stored "overdue" value would go stale as time passes. The model computes it from the due date, and list filters and the dashboard use the same rule (`dueDate` before the start of today, UTC).
- **Updates use `findById` then `save()`.** Query updates skip validators and hooks by default, and `save()` always runs them.
- **One error handler.** Mongoose validation errors, bad IDs and duplicate keys all become consistent JSON responses with the right status codes (400, 404, 409).
- **`app.js` and `server.js` are separate**, so tests can call the app without opening a port.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET, POST | `/api/clients` | List, create |
| GET, PUT, DELETE | `/api/clients/:id` | Read, update, delete |
| GET | `/api/invoices?status=&client=` | List with optional filters (`pending`, `paid`, `overdue`) |
| POST | `/api/invoices` | Create |
| GET, PUT, DELETE | `/api/invoices/:id` | Read, update, delete |
| PATCH | `/api/invoices/:id/pay` | Mark as paid |
| GET | `/api/invoices/:id/reminder?tone=friendly\|firm` | Reminder text (overdue invoices only) |
| GET | `/api/dashboard` | Pending, overdue and collected totals |

## Setup

**Requirements:** Node.js 18 or later, and MongoDB (local, or a free MongoDB Atlas cluster).

```bash
git clone https://github.com/AdityaGaneshe/paytrack-buddy.git
cd paytrack-buddy
```

**Backend**

```bash
cd server
npm install
cp .env.example .env     # on Windows PowerShell: copy .env.example .env
```

Edit `server/.env` and set `MONGO_URI`:

- Local MongoDB: `mongodb://127.0.0.1:27017/paytrack`
- Atlas: your connection string with `/paytrack` before the `?`. Add your IP address under **Network Access** in Atlas.

**Frontend**

```bash
cd ../client
npm install
cp .env.example .env     # on Windows PowerShell: copy .env.example .env
```

## Running the app

Use two terminals.

```bash
# Terminal 1 (from server/)
npm run dev        # http://localhost:5000

# Terminal 2 (from client/)
npm run dev        # http://localhost:5173
```

Open http://localhost:5173.

## Running the tests

```bash
cd server
npm test
```

<number> tests across <number> suites cover clients, invoices (validation, overdue logic, filters, mark-as-paid), the dashboard, reminders, date boundaries and error handling. Tests run against a separate `paytrack_test` database and refuse to run on any other, so real data is never touched.

## Testing and debugging

- Automated: Jest and Supertest, as above.
- Manual: the full workflow (add client, add invoices, overdue flag, reminder, mark paid, dashboard totals) was tested in the browser from an empty database, and again from a fresh clone of this repository.
- Bugs found and fixed: <list 2-3 real ones, for example "the due-date check was skipped when only the issue date changed on update, fixed by moving it into the pre-validate hook">.
- I confirmed the tests can fail by temporarily removing the date check from the model; the two related tests failed, then passed again once it was restored.

## AI development experience (Code0)

I used the Code0 VS Code extension as a reviewer and assistant, not as the author of the app. I planned the idea, data model and structure first. I then wrote the code, and used Code0 to review it, explain it and find gaps. For every suggestion I tested the behaviour myself and decided whether to accept or reject it, and I recorded why.

### Code0 tasks

<Use 3 to 5 entries. Write each in your own words and keep only what you actually did.>

**1. Reviewing the Mongoose models**
- **Asked:** to review the Client and Invoice schemas for missing validations and edge cases.
- **How it helped:** it listed about <number> issues, such as missing paid-date rules, weak amount validation, orphaned invoices and missing indexes.
- **What I verified:** I sorted the issues by whether they apply to this app. I checked the accepted fixes against the Mongoose docs and tested them, for example by creating an invoice with an amount of `12.3456` and confirming it was stored as `12.35`.
- **Outcome:** I applied about <number> changes: invoice-number normalisation, amount rounding and a maximum, indexes, a unique email, and an end-of-day overdue rule. I rejected multi-tenancy, status transitions and strict email and phone rules as out of scope. A second review mostly repeated the first; I applied only two fixes (a safer amount setter, and UTC for the overdue check).

**2. <Second task, for example: reviewing the error handling and controllers>**
- **Asked:** <...>
- **How it helped:** <...>
- **What I verified:** <...>
- **Outcome:** <...>

**3. Finding gaps in the test suite**
- **Asked:** what important cases the tests do not cover.
- **How it helped:** it listed about <number> candidate cases.
- **What I verified:** I checked each against how the app works. Many cannot happen through the API (clients cannot send `status` or `paidDate`) or do not apply (all updates use `save()`, all dates are UTC).
- **Outcome:** I added <number> tests for date boundaries, input validation, partial updates and error handling. <say whether any failed and what you fixed>.

**4. <Optional: reviewing React components>**
- ...

**5. <Optional>**
- ...

## Known limitations

- No authentication: one shared workspace, and invoice numbers are unique globally.
- Reminders are generated for copying; no emails are sent.
- No payment processing: "Mark paid" is a manual record.
- Single currency, no currency symbol.
- No pagination on the invoice list.
- Invoice amounts above 10,000,000 are rejected (an arbitrary safety cap).
- Overdue is evaluated in UTC, so the exact switch time depends on the viewer's time zone.
- Update endpoints expect all editable fields.
- A paid invoice cannot be set back to pending.
- The frontend has no automated tests; the API does.
- With MongoDB Atlas, your IP address must be on the cluster's Network Access list.

## Author

Aditya Ganeshe