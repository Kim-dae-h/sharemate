-- 실제 사이트(Cloudflare D1)에 추가한 열과 인덱스. 기존 데이터는 바꾸지 않습니다. 한 번만 실행합니다.
ALTER TABLE orders ADD COLUMN access_key TEXT;
ALTER TABLE orders ADD COLUMN elig TEXT;
ALTER TABLE orders ADD COLUMN invited_at TEXT;
ALTER TABLE host_seats ADD COLUMN plan_id TEXT;
ALTER TABLE host_seats ADD COLUMN plan_total REAL;
ALTER TABLE host_seats ADD COLUMN plan_people INTEGER;
ALTER TABLE host_seats ADD COLUMN host_used INTEGER;
ALTER TABLE host_seats ADD COLUMN join_code TEXT;
ALTER TABLE host_seats ADD COLUMN manage_key TEXT;
ALTER TABLE host_seats ADD COLUMN is_test INTEGER;
ALTER TABLE seat_invite_links ADD COLUMN slot_no INTEGER;
ALTER TABLE seat_invite_links ADD COLUMN reserved_until TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS seat_links_order ON seat_invite_links(assigned_order_id);
CREATE UNIQUE INDEX IF NOT EXISTS host_seats_join ON host_seats(join_code);
CREATE UNIQUE INDEX IF NOT EXISTS host_seats_manage ON host_seats(manage_key);
CREATE UNIQUE INDEX IF NOT EXISTS orders_access ON orders(access_key);
