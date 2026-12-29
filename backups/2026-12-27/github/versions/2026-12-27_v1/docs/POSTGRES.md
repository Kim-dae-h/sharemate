# PostgreSQL 개발/운영 환경

## 개발환경 (Shin님 PC Docker)
1. 저장소 받기: git clone https://github.com/Kim-dae-h/sharemate.git
2. cd sharemate/versions/2026-12-27_v1
3. docker compose -f docker-compose.dev.yml up -d
4. 확인: docker exec -it sharemate-db-dev psql -U sharemate -d sharemate_dev -c "SELECT name FROM services;"
- 처음 실행 때 db/schema.sql과 db/seed.sql이 자동 적용됨
- 데이터 초기화: docker compose -f docker-compose.dev.yml down -v 후 다시 up

## 운영환경 (무료 PostgreSQL)
- Supabase 또는 Neon 무료 플랜에서 프로젝트 생성 (리전: Sydney 가까운 곳)
- SQL Editor에서 db/schema.sql, db/seed.sql 순서대로 실행
- 연결 문자열(DATABASE_URL)은 GitHub에 올리지 말고 Cloudflare Worker 비밀 변수로 등록
- 현재 배포 사이트는 Cloudflare D1 사용 중. PostgreSQL 전환 시 Worker에서 DATABASE_URL로 연결

## 환경 구분
- 개발: PC Docker, 테스트 데이터, 마음껏 초기화 가능
- 운영: 클라우드 PostgreSQL, 실제 데이터, 백업/접근 제한 필요
