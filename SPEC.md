# BidScout - Vehicle Auction Aggregator

**Status:** Planning  
**Created:** 2026-02-03  
**Owner:** Dev (autonomous work sessions)

## Overview

Web app that aggregates vehicle auction data (Copart initially, IAAI later) and lets users search by vehicle type, location, and budget. Users can request bids on vehicles they're interested in.

## Tech Stack

- **Frontend:** Next.js 14+ (App Router)
- **Backend:** Next.js API routes
- **Database:** PostgreSQL (via Prisma ORM)
- **Styling:** Tailwind CSS
- **Deployment:** TBD (Vercel, self-hosted, etc.)

## Database Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Auction vehicles from Copart CSV
model Vehicle {
  id              String    @id @default(cuid())
  lotNumber       String    @unique  // Copart lot number
  vin             String?
  year            Int?
  make            String
  model           String
  trim            String?
  bodyStyle       String?   // Sedan, SUV, Truck, etc.
  color           String?
  engineType      String?   // Gas, Diesel, Electric, Hybrid
  transmission    String?
  driveType       String?   // FWD, RWD, AWD, 4WD
  odometer        Int?
  odometerStatus  String?   // Actual, Exempt, Not Actual
  damageType      String?   // Front End, Rear End, Side, etc.
  damageSecondary String?
  saleStatus      String?   // On Approval, Pure Sale, etc.
  currentBid      Decimal?  @db.Decimal(10, 2)
  buyNowPrice     Decimal?  @db.Decimal(10, 2)
  saleDate        DateTime?
  locationName    String?   // Auction yard name
  locationCity    String?
  locationState   String?
  locationZip     String?
  latitude        Decimal?  @db.Decimal(10, 7)
  longitude       Decimal?  @db.Decimal(10, 7)
  imageUrl        String?
  detailUrl       String?
  source          String    @default("copart") // copart, iaai
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  bidRequests     BidRequest[]
  
  @@index([make, model])
  @@index([year])
  @@index([locationState])
  @@index([currentBid])
  @@index([saleDate])
}

// User accounts
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  name          String?
  phone         String?
  passwordHash  String
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  
  savedSearches SavedSearch[]
  bidRequests   BidRequest[]
}

// Saved search criteria
model SavedSearch {
  id            String    @id @default(cuid())
  userId        String
  user          User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  name          String?   // User-friendly name for this search
  
  // Search criteria
  makes         String[]  // Can search multiple makes
  models        String[]
  yearMin       Int?
  yearMax       Int?
  budgetMin     Decimal?  @db.Decimal(10, 2)
  budgetMax     Decimal?  @db.Decimal(10, 2)
  bodyStyles    String[]
  damageTypes   String[]
  locationState String?
  locationZip   String?
  radiusMiles   Int?      // Search radius from zip
  
  // Notification settings
  notifyEmail   Boolean   @default(false)
  notifySms     Boolean   @default(false)
  
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  
  @@index([userId])
}

// Bid requests from users
model BidRequest {
  id            String    @id @default(cuid())
  userId        String
  user          User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  vehicleId     String
  vehicle       Vehicle   @relation(fields: [vehicleId], references: [id], onDelete: Cascade)
  
  maxBid        Decimal   @db.Decimal(10, 2)
  notes         String?   // Special instructions
  status        BidRequestStatus @default(PENDING)
  
  // Admin tracking
  assignedTo    String?   // Admin handling this request
  adminNotes    String?
  finalBid      Decimal?  @db.Decimal(10, 2)
  outcome       String?   // Won, Lost, Cancelled, etc.
  
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  
  @@index([userId])
  @@index([vehicleId])
  @@index([status])
}

enum BidRequestStatus {
  PENDING     // User submitted, not yet reviewed
  APPROVED    // Admin approved, will bid
  BIDDING     // Currently bidding
  WON         // Won the auction
  LOST        // Lost the auction
  CANCELLED   // User or admin cancelled
}

// CSV import tracking
model ImportLog {
  id            String    @id @default(cuid())
  source        String    // copart, iaai
  filename      String?
  recordCount   Int
  newRecords    Int
  updatedRecords Int
  deletedRecords Int
  status        String    // success, partial, failed
  errorMessage  String?
  startedAt     DateTime
  completedAt   DateTime?
  
  @@index([source, startedAt])
}
```

## Project Structure

```
bidscout/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx                 # Landing/search page
│   │   ├── search/
│   │   │   └── page.tsx             # Search results
│   │   ├── vehicle/
│   │   │   └── [id]/
│   │   │       └── page.tsx         # Vehicle detail
│   │   ├── dashboard/
│   │   │   ├── page.tsx             # User dashboard
│   │   │   ├── searches/
│   │   │   │   └── page.tsx         # Saved searches
│   │   │   └── bids/
│   │   │       └── page.tsx         # Bid requests
│   │   ├── admin/
│   │   │   ├── page.tsx             # Admin dashboard
│   │   │   ├── imports/
│   │   │   │   └── page.tsx         # Import status
│   │   │   └── bids/
│   │   │       └── page.tsx         # Manage bid requests
│   │   └── api/
│   │       ├── vehicles/
│   │       │   ├── route.ts         # GET: search vehicles
│   │       │   └── [id]/
│   │       │       └── route.ts     # GET: vehicle detail
│   │       ├── searches/
│   │       │   └── route.ts         # CRUD saved searches
│   │       ├── bids/
│   │       │   └── route.ts         # CRUD bid requests
│   │       ├── auth/
│   │       │   └── [...nextauth]/
│   │       │       └── route.ts     # NextAuth
│   │       └── admin/
│   │           └── import/
│   │               └── route.ts     # Trigger CSV import
│   ├── components/
│   │   ├── ui/                      # Base UI components
│   │   ├── SearchForm.tsx
│   │   ├── VehicleCard.tsx
│   │   ├── VehicleGrid.tsx
│   │   ├── FilterSidebar.tsx
│   │   └── BidRequestModal.tsx
│   ├── lib/
│   │   ├── db.ts                    # Prisma client
│   │   ├── auth.ts                  # Auth config
│   │   └── utils.ts
│   └── services/
│       ├── copart/
│       │   ├── csv-parser.ts        # Parse Copart CSV
│       │   ├── csv-fetcher.ts       # Download CSV (auth)
│       │   └── importer.ts          # Upsert to DB
│       └── search/
│           └── vehicle-search.ts    # Search logic
├── scripts/
│   └── import-csv.ts                # CLI import script
├── package.json
├── .env.example
└── README.md
```

## CSV Import Strategy

### Copart CSV Fields (expected)
Based on typical Copart exports:
- Lot Number, VIN, Year, Make, Model, Trim
- Body Style, Color, Engine, Transmission, Drive
- Odometer, Odometer Status
- Primary Damage, Secondary Damage
- Sale Status, Sale Date
- Current Bid, Buy Now Price
- Location (Name, City, State, Zip)
- Image URL, Detail URL

### Import Process
1. **Fetch:** Download CSV from Copart (requires auth cookies/session)
2. **Parse:** Stream-parse CSV (don't load all into memory)
3. **Transform:** Map CSV columns to Vehicle model
4. **Upsert:** Use `lotNumber` as unique key
   - Update if exists, insert if new
   - Track counts for logging
5. **Cleanup:** Delete vehicles not in current CSV (sold/removed)
6. **Log:** Record import stats

### Cron Schedule
```bash
# Every 15 minutes
*/15 * * * * cd /path/to/bidscout && npm run import:copart
```

Or use OpenClaw cron:
```json
{
  "schedule": { "kind": "every", "everyMs": 900000 },
  "payload": { "kind": "systemEvent", "text": "Run BidScout Copart import" },
  "sessionTarget": "main"
}
```

## Search API

### GET /api/vehicles

Query params:
```typescript
interface SearchParams {
  make?: string;          // Filter by make
  model?: string;         // Filter by model
  yearMin?: number;       // Min year
  yearMax?: number;       // Max year
  budgetMin?: number;     // Min price
  budgetMax?: number;     // Max price
  bodyStyle?: string;     // Sedan, SUV, etc.
  damageType?: string;    // Front End, etc.
  state?: string;         // Location state
  zip?: string;           // Location zip
  radius?: number;        // Miles from zip
  sort?: string;          // price_asc, price_desc, date_asc, date_desc
  page?: number;
  limit?: number;
}
```

Response:
```typescript
interface SearchResponse {
  vehicles: Vehicle[];
  total: number;
  page: number;
  totalPages: number;
  filters: {
    makes: { name: string; count: number }[];
    bodyStyles: { name: string; count: number }[];
    damageTypes: { name: string; count: number }[];
    states: { name: string; count: number }[];
  };
}
```

## MVP Features (Phase 1)

- [ ] Database schema & Prisma setup
- [ ] CSV parser for Copart format
- [ ] Manual CSV import (upload via admin)
- [ ] Vehicle search with filters
- [ ] Vehicle detail page
- [ ] User registration/login
- [ ] Save search criteria
- [ ] Submit bid request
- [ ] Admin: view/manage bid requests

## Phase 2

- [ ] Automated CSV fetch (auth handling)
- [ ] Scheduled imports (every 15 min)
- [ ] Email notifications for saved searches
- [ ] IAAI integration
- [ ] Distance-based search (zip + radius)

## Phase 3

- [ ] SMS notifications
- [ ] Price history tracking
- [ ] Market value estimates
- [ ] Automated bidding (API integration)
- [ ] Mobile app

## Getting Started

```bash
# Clone and install
cd bidscout
npm install

# Setup database
cp .env.example .env
# Edit .env with your DATABASE_URL
npx prisma migrate dev

# Run dev server
npm run dev
```

## Notes

- Copart CSV requires member login — may need to handle auth or use manual upload initially
- Consider rate limiting on search API
- Vehicle images may need proxying (CORS)
- Deletion strategy: soft delete vs hard delete during imports
