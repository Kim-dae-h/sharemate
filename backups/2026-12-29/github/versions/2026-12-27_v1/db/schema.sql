-- ShareMate PostgreSQL schema v1 (2026-12-27)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  role TEXT NOT NULL DEFAULT 'participant', -- host | participant | admin
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE services (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  seat_price_aud NUMERIC(10,2),
  discount_rate INT,
  max_seats INT NOT NULL,
  invite_method TEXT NOT NULL, -- link | email | same_household
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE host_seats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES users(id),
  service_id TEXT NOT NULL REFERENCES services(id),
  plan_total_aud NUMERIC(10,2),
  seat_price_aud NUMERIC(10,2) NOT NULL,
  seats_total INT NOT NULL,
  seats_remaining INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft', -- draft | open | paused | sold_out
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE seat_invite_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_seat_id UUID NOT NULL REFERENCES host_seats(id),
  invite_link TEXT NOT NULL,
  expires_at TIMESTAMPTZ,
  assigned_order_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES users(id),
  host_seat_id UUID NOT NULL REFERENCES host_seats(id),
  amount_aud NUMERIC(10,2) NOT NULL,
  platform_fee_aud NUMERIC(10,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'paid', -- paid | access_confirmed | refunded | cancelled
  stripe_payment_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  order_id UUID REFERENCES orders(id),
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
