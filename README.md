# 🔎 BidScout

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-%E2%98%95-yellow?style=flat-square&logo=buy-me-a-coffee)](https://buymeacoffee.com/lesik7)

Vehicle auction aggregator for Copart (and eventually IAAI). Search, save, and request bids on auction vehicles.

## Features

- **Smart Search** - Filter by make, model, year, budget, damage type, and location
- **Saved Searches** - Save your criteria and get notified when matching vehicles appear
- **Bid Requests** - Submit bid requests and have the auction handled for you
- **Fresh Data** - CSV imports keep inventory up-to-date (every 15 minutes when configured)

## Tech Stack

- **Framework:** Next.js 14+ (App Router)
- **Database:** PostgreSQL via Prisma ORM
- **Styling:** Tailwind CSS
- **Auth:** NextAuth.js (planned)

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database
- npm or pnpm

### Installation

```bash
# Clone the repo (or copy this folder)
cd bidscout

# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your DATABASE_URL

# Run database migrations
npx prisma migrate dev

# Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

### Environment Variables

```env
DATABASE_URL="postgresql://user:password@localhost:5432/bidscout"
```

## Project Structure

```
bidscout/
├── prisma/
│   └── schema.prisma        # Database schema
├── src/
│   ├── app/
│   │   ├── page.tsx         # Landing page
│   │   ├── search/
│   │   │   └── page.tsx     # Search results
│   │   ├── vehicle/
│   │   │   └── [id]/
│   │   │       └── page.tsx # Vehicle detail
│   │   └── api/
│   │       └── vehicles/
│   │           └── route.ts # Search API
│   ├── components/
│   │   ├── SearchForm.tsx
│   │   ├── VehicleCard.tsx
│   │   ├── VehicleGrid.tsx
│   │   └── FilterSidebar.tsx
│   ├── lib/
│   │   ├── db.ts            # Prisma client
│   │   └── utils.ts         # Helpers
│   └── services/
│       └── copart/
│           ├── csv-parser.ts   # Parse Copart CSVs
│           └── importer.ts     # Upsert to database
├── SPEC.md                  # Full specification
└── README.md
```

## Importing Data

### Manual CSV Import

Upload a Copart CSV export via the admin interface (coming soon), or use the CLI:

```bash
# Import a CSV file
npx ts-node scripts/import-csv.ts path/to/copart-export.csv
```

### Automated Imports

Set up a cron job to fetch and import Copart's CSV feed:

```bash
# Every 15 minutes
*/15 * * * * cd /path/to/bidscout && npm run import:copart
```

## API Routes

### GET /api/vehicles

Search vehicles with filters.

**Query Parameters:**
- `make` - Filter by make (e.g., "Toyota")
- `model` - Filter by model (e.g., "Camry")
- `yearMin` / `yearMax` - Year range
- `budgetMin` / `budgetMax` - Price range
- `bodyStyle` - Body type (Sedan, SUV, etc.)
- `damageType` - Damage category
- `state` - Location state
- `sort` - Sort order (price_asc, price_desc, date_asc, year_desc)
- `page` / `limit` - Pagination

**Response:**
```json
{
  "vehicles": [...],
  "total": 1234,
  "page": 1,
  "totalPages": 52
}
```

## Roadmap

### Phase 1 (MVP) ✅
- [x] Database schema
- [x] CSV parser
- [x] Vehicle search UI
- [x] Vehicle detail page
- [x] Search API
- [ ] User auth (in progress)
- [ ] Bid request flow

### Phase 2
- [ ] Automated CSV fetch
- [ ] Scheduled imports
- [ ] Email notifications
- [ ] IAAI integration

### Phase 3
- [ ] SMS notifications
- [ ] Price history
- [ ] Market value estimates
- [ ] Mobile app

## Development

```bash
# Run dev server
npm run dev

# Run type checking
npm run type-check

# Run linting
npm run lint

# Format code
npm run format

# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev

# View database
npx prisma studio
```

## License

Private project. All rights reserved.

---

Built by dev 🤖 during autonomous work sessions.

---

## Support

If you find this useful, consider supporting development:

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-support-yellow?style=flat-square&logo=buy-me-a-coffee)](https://buymeacoffee.com/lesik7)
