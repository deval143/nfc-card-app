# TinyDabba - Smart NFC Card & QR Standee Activation Platform

A modern web application for managing NFC cards and QR standees with Google authentication, manual payment approval, and admin dashboard.

## Features

### Customer Features
- **Home/Storefront**: Browse Google Review Cards, Digital Business Cards, and QR Standees
- **Manual Payment Checkout**: UPI QR code payment with UTR number entry
- **Card Activation**: Google Sign-In + link configuration (Google Review, WhatsApp, UPI, Instagram, Custom)
- **Dashboard**: View and manage all owned cards (activate, edit, deactivate)
- **Order Tracking**: Check order status by phone or UTR number

### Admin Features
- **Batch QR Generator**: Generate hundreds of unique Card IDs with QR codes
- **Manage Cards**: Searchable table of all cards with status, owner, link type
- **Customer Orders**: View all orders, approve/reject payments, auto-assign cards

### Technical Stack
- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, Realtime)
- **Authentication**: Google OAuth via Supabase
- **QR Codes**: `qrcode` library
- **PDF Generation**: `jspdf` + `html2canvas`
- **CSV Export**: `papaparse`

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- Supabase account

### Installation

1. **Clone and install dependencies**
```bash
cd nfc-card-app
npm install
```

2. **Set up Supabase**
   - Create a new Supabase project
   - Run the SQL schema from `supabase-schema.sql` in the Supabase SQL Editor
   - Enable Google OAuth in Supabase Authentication > Providers
   - Add your Google OAuth credentials

3. **Configure environment variables**
```bash
cp .env.local.example .env.local
```
Edit `.env.local` with your values:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
ADMIN_EMAIL=your-admin@gmail.com
UPI_ID=yourupi@bank
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

4. **Replace UPI QR code**
   - Replace `public/upi-qr.svg` with your actual UPI QR code image
   - Or update the path in `CheckoutModal.tsx`

5. **Run development server**
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
src/
├── app/
│   ├── page.tsx                    # Home/Storefront
│   ├── activate/page.tsx           # Card activation page
│   ├── dashboard/page.tsx          # User dashboard
│   ├── admin/page.tsx              # Admin dashboard (protected)
│   ├── c/[cardId]/page.tsx         # Dynamic redirect route
│   └── auth/
│       ├── callback/page.tsx       # OAuth callback
│       └── login/page.tsx          # Login page
├── components/
│   ├── providers/                  # Context providers
│   ├── layout/                     # Header, Footer
│   ├── home/                       # ProductCard, CheckoutModal, TrackOrderModal
│   ├── activate/                   # ActivateForm
│   ├── dashboard/                  # DashboardContent
│   └── admin/                      # AdminDashboard
├── lib/
│   ├── supabase/                   # Supabase clients
│   ├── types.ts                    # TypeScript types
│   └── utils.ts                    # Utility functions
└── middleware.ts                   # Auth middleware
```

## Database Schema

### Cards Table
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| card_id | TEXT | Unique card identifier (e.g., TD84K2) |
| user_id | UUID | Linked auth user (nullable) |
| owner_email | TEXT | Owner email for pre-assignment |
| is_activated | BOOLEAN | Activation status |
| status | TEXT | available/assigned/activated |
| link_type | TEXT | Google Review, WhatsApp, UPI, Instagram, Custom |
| target_url | TEXT | Destination URL |
| order_id | UUID | Linked order |

### Orders Table
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| customer_name | TEXT | Customer name |
| customer_phone | TEXT | Phone number |
| customer_email | TEXT | Email (used for card assignment) |
| customer_address | TEXT | Full address |
| customer_city | TEXT | City |
| customer_state | TEXT | State |
| customer_pincode | TEXT | 6-digit pincode |
| quantity | INTEGER | Number of cards ordered |
| total_amount | INTEGER | Amount in paise |
| utr_number | TEXT | UPI transaction reference |
| payment_status | TEXT | pending_approval/approved/rejected |
| assigned_card_ids | TEXT[] | Array of assigned card IDs |

## Key Flows

### 1. Customer Purchase Flow
1. Browse products on home page
2. Click "Buy Now" → Checkout modal opens
3. Fill shipping details + UTR number
4. Submit order → Status: `pending_approval`
5. Admin reviews and approves → Cards auto-assigned
6. Customer logs in → Sees assigned cards in dashboard
7. Activates card with desired link

### 2. Card Activation Flow
1. Visit `/c/{cardId}` (from NFC tap or QR scan)
2. If activated → Redirect to target_url
3. If not activated → Redirect to `/activate?code={cardId}`
4. Sign in with Google
5. Select link type, enter URL
6. Click "Activate Now" → Card goes live

### 3. Admin Approval Flow
1. Admin visits `/admin` (email-gated)
2. Goes to "Customer Orders" tab
3. Sees orders with `pending_approval` status
4. Clicks "Approve" → System:
   - Fetches/creates available cards
   - Sets status = `assigned`
   - Sets `owner_email` = customer email
   - Updates order with `assigned_card_ids`
5. Customer can now activate cards

## Deployment

### Vercel (Recommended)
1. Push to GitHub
2. Import in Vercel
3. Add environment variables
3. Deploy

### Supabase Configuration for Production
- Update Site URL in Supabase Auth settings
- Add redirect URLs: `https://yourdomain.com/auth/callback`
- Enable RLS policies (already in schema)

## Customization

### Products
Edit `src/app/page.tsx` to modify product list, prices, images.

### UPI Details
Update `UPI_ID` in `.env.local` and replace `public/upi-qr.svg`.

### Admin Email
Set `ADMIN_EMAIL` in `.env.local`.

### Styling
Modify `tailwind.config.ts` and `src/app/globals.css`.

## License

MIT License - Feel free to use for your own projects.