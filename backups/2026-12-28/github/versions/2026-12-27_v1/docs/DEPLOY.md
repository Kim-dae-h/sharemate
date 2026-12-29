# 배포 방법

1. GitHub 저장소 sharemate에 코드 보관, versions/날짜_버전 순으로 기록
2. Cloudflare Pages/Workers를 GitHub 저장소와 연결해 자동 배포
3. DB는 Supabase 또는 Neon PostgreSQL 무료 플랜 연결 (DATABASE_URL 환경변수)
4. 로컬 개발은 docker compose up 으로 PostgreSQL 실행
5. Stripe 테스트 모드 키를 환경변수로 등록해 결제 검증 후 라이브 전환
6. 도메인을 Cloudflare DNS에 연결
