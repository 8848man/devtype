# 개발자상 테스트

`개발자상 테스트 | 나는 어떤 개발자 캐릭터일까?` 정적 웹 앱입니다.

## 로컬 실행

의존성 설치:

```bash
npm install
```

개발 서버 실행:

```bash
npm run dev
```

프로덕션 빌드 확인:

```bash
npm run build
npm run preview
```

## 환경 변수

루트 `.env` 또는 Vercel 프로젝트 환경 변수에 다음 값을 설정합니다.

```text
SUPABASE_URL=
SUPABASE_ANON_KEY=
KAKAO_JAVASCRIPT_KEY=
```

Vite 표준 접두사를 쓰고 싶다면 아래 이름도 지원합니다.

```text
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_KAKAO_JAVASCRIPT_KEY=
```

클라이언트에는 Supabase anon key만 사용합니다. Service Role Key는 절대 사용하지 않습니다.

이 프로젝트는 `vite.config.js`에서 루트 `.env`와 Vercel 환경 변수를 읽어 빌드 시점에 클라이언트 설정으로 주입합니다. `/api/config`는 사용하지 않습니다.

## Supabase 설정

Supabase SQL Editor에서 `supabase-schema.sql`을 실행합니다.

생성되는 테이블:

```text
public.analytics_events
```

기록 이벤트:

- `web_entered`
- `result_viewed`
- `kakao_share_clicked`
- `friend_match_clicked`
- `course_recommendation_clicked`

RLS 정책:

- 익명 사용자는 허용된 이벤트에 대해 `INSERT`만 가능
- 익명 사용자의 `SELECT`, `UPDATE`, `DELETE`는 차단

## Kakao 설정

Kakao Developers에서 JavaScript 키를 발급받아 `KAKAO_JAVASCRIPT_KEY`에 설정합니다.

공유 기능이 정상 동작하려면 Kakao Developers 앱 설정에 배포 도메인을 등록해야 합니다.

## 배포

Vercel에 프로젝트를 연결하고 위 환경 변수를 설정하면 됩니다.

Vercel은 `npm run build`를 실행하고 `dist` 폴더를 배포합니다.
