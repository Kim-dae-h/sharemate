-- 실제 사이트 DB 구조만 저장 (고객 데이터 없음)
CREATE TABLE host_seats (id TEXT PRIMARY KEY, host_id TEXT NOT NULL, service_id TEXT NOT NULL, seat_price_aud REAL NOT NULL, seats_total INTEGER NOT NULL, seats_remaining INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'draft', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, host_name TEXT, host_email TEXT, visibility TEXT, country TEXT, plan_id TEXT, plan_total REAL, plan_people INTEGER, host_used INTEGER, join_code TEXT, manage_key TEXT, is_test INTEGER);
CREATE TABLE orders (id TEXT PRIMARY KEY, participant_id TEXT NOT NULL, host_seat_id TEXT NOT NULL, amount_aud REAL NOT NULL, status TEXT NOT NULL DEFAULT 'paid', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, participant_email TEXT, participant_name TEXT, service_id TEXT, stripe_session_id TEXT, access_key TEXT, elig TEXT, invited_at TEXT);
CREATE TABLE pickle_orders (id TEXT PRIMARY KEY, service_id TEXT NOT NULL, name TEXT, email TEXT NOT NULL, amount REAL NOT NULL, status TEXT NOT NULL, access_key TEXT UNIQUE, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE pickle_waitlist (id TEXT PRIMARY KEY, service_id TEXT NOT NULL, name TEXT, email TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(service_id,email));
CREATE TABLE seat_invite_links (id TEXT PRIMARY KEY, host_seat_id TEXT NOT NULL, invite_link TEXT NOT NULL, assigned_order_id TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, slot_no INTEGER, reserved_until TEXT);
CREATE TABLE services (id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, seat_price TEXT NOT NULL, discount_rate TEXT);
CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT, role TEXT NOT NULL DEFAULT 'participant', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE waitlist (id TEXT PRIMARY KEY, service_id TEXT NOT NULL, name TEXT, email TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE UNIQUE INDEX host_seats_join ON host_seats(join_code);
CREATE UNIQUE INDEX host_seats_manage ON host_seats(manage_key);
CREATE UNIQUE INDEX orders_access ON orders(access_key);
CREATE UNIQUE INDEX seat_links_order ON seat_invite_links(assigned_order_id);
