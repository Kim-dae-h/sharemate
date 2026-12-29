-- 실제 사이트 DB 구조만 저장 (고객 데이터 없음)
CREATE TABLE host_seats (id TEXT PRIMARY KEY, host_id TEXT NOT NULL, service_id TEXT NOT NULL, seat_price_aud REAL NOT NULL, seats_total INTEGER NOT NULL, seats_remaining INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'draft', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, host_name TEXT, host_email TEXT, visibility TEXT, country TEXT);
CREATE TABLE orders (id TEXT PRIMARY KEY, participant_id TEXT NOT NULL, host_seat_id TEXT NOT NULL, amount_aud REAL NOT NULL, status TEXT NOT NULL DEFAULT 'paid', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, participant_email TEXT, participant_name TEXT, service_id TEXT, stripe_session_id TEXT);
CREATE TABLE seat_invite_links (id TEXT PRIMARY KEY, host_seat_id TEXT NOT NULL, invite_link TEXT NOT NULL, assigned_order_id TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE services (id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, seat_price TEXT NOT NULL, discount_rate TEXT);
CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT, role TEXT NOT NULL DEFAULT 'participant', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
