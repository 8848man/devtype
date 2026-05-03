/* global __APP_CONFIG__ */
const BUILD_CONFIG =
  typeof __APP_CONFIG__ !== "undefined"
    ? __APP_CONFIG__
    : {
        supabaseUrl: "",
        supabaseAnonKey: "",
        kakaoJavascriptKey: "",
      };

const imageBase = "/developer-characters/duo/";
const SERVICE_TITLE = "개발자상 테스트";
const SERVICE_SUBTITLE = "나는 어떤 개발자 캐릭터일까?";
const ANALYTICS_DEBOUNCE_MS = 1800;
const KAKAO_SDK_URLS = [
  "https://t1.kakaocdn.net/kakao_js_sdk/2.8.1/kakao.min.js",
  "https://t1.kakaocdn.net/kakao_js_sdk/2.8.0/kakao.min.js",
];
const SUPABASE_SDK_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

const appState = {
  config: null,
  supabase: null,
  kakaoReady: false,
  runtimeReady: null,
  sessionId: getSessionId(),
  lastEventAt: new Map(),
  currentResultCode: null,
};

const axes = {
  SA: { label: "실행 방식", left: "S", right: "A", leftName: "속도형", rightName: "안정형" },
  IV: { label: "판단 방식", left: "I", right: "V", leftName: "직관형", rightName: "검증형" },
  MC: { label: "작업 방식", left: "M", right: "C", leftName: "몰입형", rightName: "협업형" },
  PR: { label: "기술 접근", left: "P", right: "R", leftName: "실용형", rightName: "탐구형" },
};

const questions = [
  { axis: "SA", text: "친구들과 여행을 가기로 했다. 나는?", a: ["S", "숙소만 잡고 나머지는 가서 정한다."], b: ["A", "동선, 예산, 예약까지 어느 정도 정리한다."] },
  { axis: "SA", text: "새 취미를 시작할 때 나는?", a: ["S", "일단 장비를 사고 바로 해본다."], b: ["A", "후기와 기본기를 찾아보고 시작한다."] },
  { axis: "SA", text: "약속 장소가 갑자기 바뀌었다. 나는?", a: ["S", "괜찮다. 가면서 생각하면 된다."], b: ["A", "이동 시간과 대안을 다시 확인한다."] },
  { axis: "SA", text: "요리를 할 때 나는?", a: ["S", "레시피를 대충 보고 감으로 만든다."], b: ["A", "재료 양과 순서를 맞춰가며 만든다."] },
  { axis: "IV", text: "맛집을 고를 때 나는?", a: ["I", "사진과 분위기가 끌리면 바로 간다."], b: ["V", "리뷰, 평점, 메뉴 구성을 보고 간다."] },
  { axis: "IV", text: "옷을 살 때 나는?", a: ["I", "입어보고 느낌이 오면 산다."], b: ["V", "소재, 가격, 활용도를 비교하고 산다."] },
  { axis: "IV", text: "새로운 영화나 드라마를 볼 때 나는?", a: ["I", "포스터나 예고편 감으로 고른다."], b: ["V", "평점과 주변 반응을 확인한다."] },
  { axis: "IV", text: "문제가 생겼을 때 첫 반응은?", a: ["I", "대충 원인이 감이 온다. 바로 확인한다."], b: ["V", "원인을 나눠보고 하나씩 확인한다."] },
  { axis: "MC", text: "집중해야 할 일이 있을 때 나는?", a: ["M", "혼자 조용한 곳에서 끝내고 싶다."], b: ["C", "누군가와 이야기하며 방향을 잡고 싶다."] },
  { axis: "MC", text: "어려운 결정을 해야 할 때 나는?", a: ["M", "혼자 생각을 정리한 뒤 말한다."], b: ["C", "사람들과 이야기하며 생각을 정리한다."] },
  { axis: "MC", text: "새로운 모임에 갔을 때 나는?", a: ["M", "분위기를 보며 천천히 적응한다."], b: ["C", "먼저 말을 걸고 흐름을 만든다."] },
  { axis: "MC", text: "큰 일을 맡았을 때 나는?", a: ["M", "내 파트를 깊게 파서 완성도를 높인다."], b: ["C", "역할을 나누고 전체 흐름을 맞춘다."] },
  { axis: "PR", text: "새 물건을 샀을 때 나는?", a: ["P", "바로 써보며 익힌다."], b: ["R", "설명서나 구조를 먼저 살핀다."] },
  { axis: "PR", text: "앱을 고를 때 나는?", a: ["P", "편하고 예쁘면 바로 쓴다."], b: ["R", "어떤 원리와 정책으로 동작하는지 본다."] },
  { axis: "PR", text: "문제가 해결됐을 때 나는?", a: ["P", "됐으면 다음 일로 넘어간다."], b: ["R", "왜 해결됐는지 원인을 알고 싶다."] },
  { axis: "PR", text: "남들이 쓰는 도구가 불편할 때 나는?", a: ["P", "더 편한 도구를 찾아 바꾼다."], b: ["R", "직접 구조를 파악하거나 고쳐보고 싶다."] },
];

const typeData = {
  SIMP: {
    title: "빨리 빨리! 인스턴트 프로토타입형",
    summary: "아이디어가 떠오르면 바로 화면으로 확인해야 하는 타입",
    description: "생각보다 손이 먼저 움직이는 타입입니다. 완벽한 설계보다 빠른 피드백을 좋아해서 사이드 프로젝트, MVP, 프론트엔드 화면 구현에서 빛납니다.",
    work: "MVP 제작, 랜딩 페이지, 인터랙티브 UI, 빠른 실험",
    image: "SIMP-instant-prototype-duo.png",
    good: ["AVCR", "SVMP"],
    careful: ["AVMR", "AICR"],
    stacks: [
      ["하루 만에 데모 띄우는 세트", ["TypeScript", "Next.js", "Tailwind CSS", "Supabase"], "화면, 인증, DB를 빠르게 엮어 보여주기 좋습니다."],
      ["사이드 프로젝트 질주 세트", ["React", "Vite", "Firebase", "Vercel"], "작게 시작해서 바로 공개하기 좋습니다."],
      ["제품처럼 보이는 세트", ["Next.js", "Prisma", "PostgreSQL", "shadcn/ui"], "프로토타입을 실제 서비스처럼 키우기 좋습니다."],
    ],
  },
  SIMR: {
    title: "번뜩이는 실험실 해커형",
    summary: "새 기술과 실험을 좋아하는 탐험가 타입",
    description: "신기한 기술을 보면 손이 근질근질한 타입입니다. 새로운 API, AI 도구, 자동화 아이디어를 빠르게 실험하며 가능성을 찾습니다.",
    work: "AI 프로토타입, 자동화, 연구성 기능 실험, PoC",
    image: "SIMR-lab-hacker-duo.png",
    good: ["AVCP", "SVCR"],
    careful: ["AVMP", "AICR"],
    stacks: [
      ["AI 아이디어 실험 세트", ["Python", "FastAPI", "LangChain", "Vector DB"], "AI 기능을 빠르게 붙이고 검증하기 좋습니다."],
      ["모델 만져보는 세트", ["Python", "PyTorch", "Jupyter", "NumPy"], "아이디어를 코드와 실험으로 바로 바꿀 수 있습니다."],
      ["자동화 탐험 세트", ["Node.js", "Playwright", "OpenAI API", "GitHub Actions"], "반복 업무와 웹 작업을 실험적으로 자동화하기 좋습니다."],
    ],
  },
  SVMP: {
    title: "체크리스트 없으면 불안한 QA 탐정형",
    summary: "작은 오류도 놓치지 않는 검증 집착 타입",
    description: "대충 넘어가는 것을 잘 못 참습니다. 작은 오류, 엣지 케이스, 재현 조건을 꼼꼼하게 확인해 제품의 완성도를 끌어올립니다.",
    work: "테스트 자동화, QA, 버그 재현, 릴리즈 검증",
    image: "SVMP-qa-detective-duo.png",
    good: ["SIMP", "AICP"],
    careful: ["SIMR", "SVCR"],
    stacks: [
      ["릴리즈 전 탐정 세트", ["TypeScript", "Playwright", "Jest", "Cypress"], "기능이 진짜 괜찮은지 자동으로 확인하기 좋습니다."],
      ["컴포넌트 검증 세트", ["Storybook", "Vitest", "Testing Library", "Chromatic"], "UI의 작은 변화까지 안정적으로 잡습니다."],
      ["버그 재현 세트", ["Sentry", "LogRocket", "Postman", "GitHub Issues"], "문제를 재현하고 추적하는 흐름을 만들기 좋습니다."],
    ],
  },
  SVMR: {
    title: "버그 잡는 보안 잠입요원형",
    summary: "취약점과 원인을 빠르게 추적하는 타입",
    description: "이상한 낌새를 빠르게 포착하고 끝까지 추적합니다. 보안, 디버깅, 장애 원인 분석처럼 긴장감 있는 문제 해결에 강합니다.",
    work: "보안 점검, 장애 분석, 디버깅, 취약점 탐색",
    image: "SVMR-security-debugger-duo.png",
    good: ["AVCP", "AICR"],
    careful: ["SICP", "AIMP"],
    stacks: [
      ["취약점 추적 세트", ["Go", "OWASP", "PostgreSQL", "OpenTelemetry"], "원인과 흐름을 좁혀가며 찾기 좋습니다."],
      ["안전한 API 세트", ["Rust", "Axum", "JWT", "ZAP"], "보안과 성능을 함께 챙기기 좋습니다."],
      ["장애 분석 세트", ["Grafana", "Loki", "Prometheus", "Sentry"], "수상한 상황을 관측 데이터로 추적합니다."],
    ],
  },
  SICP: {
    title: "팀 분위기 살리는 제품 조립공형",
    summary: "사람들과 빠르게 제품을 만들어내는 타입",
    description: "혼자 잘하는 것보다 같이 빨리 만드는 데 강합니다. 사용자 흐름, 화면, API, 팀 커뮤니케이션을 자연스럽게 연결합니다.",
    work: "제품 개발, 협업형 프론트엔드, 풀스택 기능 구현",
    image: "SICP-product-builder-duo.png",
    good: ["AVCR", "SVMP"],
    careful: ["AVMR", "AIMR"],
    stacks: [
      ["팀플 제품 조립 세트", ["TypeScript", "React", "Node.js", "Supabase"], "프론트와 백엔드를 빠르게 이어 제품을 만듭니다."],
      ["기획 옆자리 세트", ["Next.js", "Figma", "Storybook", "Vercel"], "디자인, 구현, 공유 흐름을 가볍게 엮습니다."],
      ["풀스택 연결 세트", ["NestJS", "Prisma", "PostgreSQL", "React"], "팀이 이해하기 쉬운 구조로 기능을 쌓습니다."],
    ],
  },
  SICR: {
    title: "API 다리 놓는 연결 설계자형",
    summary: "서비스와 서비스를 잘 이어주는 구조 감각 타입",
    description: "빠르게 만들면서도 연결 구조를 놓치지 않습니다. 서비스와 서비스 사이의 약속, 데이터 흐름, API 경계를 잘 잡습니다.",
    work: "API 설계, 백엔드 연결, 마이크로서비스, 통합 작업",
    image: "SICR-api-bridge-designer-duo.png",
    good: ["SVCP", "AVCP"],
    careful: ["AIMP", "AVMP"],
    stacks: [
      ["API 약속 세트", ["Kotlin", "Spring", "OpenAPI", "PostgreSQL"], "팀과 서비스가 같은 언어로 소통하게 만듭니다."],
      ["서비스 연결 세트", ["NestJS", "GraphQL", "Redis", "Prisma"], "여러 화면과 데이터를 유연하게 이어줍니다."],
      ["고속 통신 세트", ["Go", "gRPC", "Kafka", "PostgreSQL"], "서비스 간 통신을 빠르고 명확하게 구성합니다."],
    ],
  },
  SVCP: {
    title: "데이터 보고 움직이는 대시보드 장인형",
    summary: "감보다 지표와 데이터로 판단하는 타입",
    description: "느낌보다 숫자를 믿습니다. 팀이 판단할 수 있도록 데이터를 보기 좋게 정리하고, 흐름을 읽어내는 데 강합니다.",
    work: "데이터 대시보드, 운영 지표, BI, 분석 도구",
    image: "SVCP-dashboard-craftsperson-duo.png",
    good: ["AICR", "SICP"],
    careful: ["AIMR", "SIMP"],
    stacks: [
      ["지표 한눈에 세트", ["Python", "SQL", "Pandas", "Streamlit"], "데이터를 빠르게 읽고 보여주기 좋습니다."],
      ["운영 대시보드 세트", ["Metabase", "PostgreSQL", "dbt", "Airflow"], "운영 판단에 필요한 흐름을 정리합니다."],
      ["제품 분석 세트", ["BigQuery", "Looker Studio", "Amplitude", "Segment"], "사용자 행동과 제품 지표를 연결합니다."],
    ],
  },
  SVCR: {
    title: "0.01초도 아까운 성능 튜너형",
    summary: "느린 것을 보면 바로 고치고 싶어지는 타입",
    description: "느린 화면, 무거운 쿼리, 비효율적인 구조를 보면 바로 고치고 싶어집니다. 성능 병목을 찾아내고 개선하는 데 강합니다.",
    work: "성능 최적화, 캐싱, 고성능 백엔드, 트래픽 처리",
    image: "SVCR-performance-tuner-duo.png",
    good: ["SIMR", "AVCP"],
    careful: ["SIMP", "SVMP"],
    stacks: [
      ["느린 쿼리 혼내는 세트", ["PostgreSQL", "Redis", "Grafana", "Go"], "병목을 찾고 빠르게 개선하기 좋습니다."],
      ["트래픽 버티는 세트", ["Go", "Kafka", "Nginx", "Kubernetes"], "큰 요청량을 안정적으로 처리합니다."],
      ["저수준 가속 세트", ["Rust", "WASM", "Linux", "Flamegraph"], "더 깊은 성능 개선을 탐구합니다."],
    ],
  },
  AIMP: {
    title: "혼자 조용히 만드는 생산성 도구공형",
    summary: "반복 업무를 자기만의 도구로 줄이는 타입",
    description: "반복되는 일을 보면 가만히 두지 않습니다. 조용히 몰입해서 자기만의 도구를 만들고, 주변 사람들의 시간을 아껴줍니다.",
    work: "자동화 스크립트, 내부 도구, 운영 보조 도구, 생산성 개선",
    image: "AIMP-productivity-toolsmith-duo.png",
    good: ["SVCP", "AVMP"],
    careful: ["SICP", "SICR"],
    stacks: [
      ["세 번 반복하면 자동화 세트", ["Python", "SQLite", "GitHub Actions", "Typer"], "작은 반복 업무를 빠르게 도구화합니다."],
      ["내부 도구 제작 세트", ["Django", "HTMX", "PostgreSQL", "Docker"], "팀 안에서 오래 쓸 도구를 만들기 좋습니다."],
      ["데스크톱 유틸 세트", ["Electron", "TypeScript", "Vite", "SQLite"], "개인 생산성 앱을 만들기 좋습니다."],
    ],
  },
  AIMR: {
    title: "알고리즘 수도승형",
    summary: "문제의 본질과 원리를 끝까지 파고드는 타입",
    description: "답보다 원리를 더 궁금해합니다. 복잡한 문제를 오래 붙잡고, 본질적인 해결책을 찾는 데 강합니다.",
    work: "알고리즘, 추천 시스템, 계산 로직, 문제 해결형 백엔드",
    image: "AIMR-algorithm-monk-duo.png",
    good: ["AVMR", "SVMP"],
    careful: ["SICP", "SVCP"],
    stacks: [
      ["문제 풀이 깊잠 세트", ["C++", "Python", "Rust", "NumPy"], "복잡한 로직을 깊게 파기 좋습니다."],
      ["추천 시스템 세트", ["Python", "TensorFlow", "Pandas", "Faiss"], "계산과 모델링을 함께 다룹니다."],
      ["정교한 백엔드 로직 세트", ["Kotlin", "Spring", "PostgreSQL", "Redis"], "복잡한 규칙을 안정적으로 구현합니다."],
    ],
  },
  AVMP: {
    title: "규칙과 문서의 정리왕형",
    summary: "팀의 기준과 문서를 정돈하는 타입",
    description: "팀의 혼란을 줄이는 사람입니다. 문서, 컨벤션, 체크리스트, 온보딩 흐름을 정리해 모두가 덜 헤매게 만듭니다.",
    work: "문서화, 컨벤션 정리, QA 기준, 온보딩 시스템",
    image: "AVMP-docs-maintainer-duo.png",
    good: ["AIMP", "SICP"],
    careful: ["SIMR", "SVCR"],
    stacks: [
      ["팀 기준선 세트", ["Java", "Spring", "OpenAPI", "PostgreSQL"], "명확한 규칙과 문서 기반 개발에 좋습니다."],
      ["온보딩 정리 세트", ["Docusaurus", "Storybook", "ESLint", "Prettier"], "새 팀원이 덜 헤매도록 돕습니다."],
      ["릴리즈 체크 세트", ["GitHub Actions", "Playwright", "Notion", "Sentry"], "배포 전후 체크 흐름을 만들기 좋습니다."],
    ],
  },
  AVMR: {
    title: "컴파일러 현미경 연구원형",
    summary: "언어, 런타임, 시스템 내부를 탐구하는 타입",
    description: "겉으로 보이는 기능보다 내부에서 무슨 일이 일어나는지 궁금해합니다. 언어, 런타임, 시스템 내부 구조를 깊게 파고듭니다.",
    work: "시스템 프로그래밍, 런타임, 컴파일러, 저수준 최적화",
    image: "AVMR-runtime-researcher-duo.png",
    good: ["AIMR", "AVCR"],
    careful: ["SIMP", "SICP"],
    stacks: [
      ["내부 구조 현미경 세트", ["Rust", "C", "LLVM", "Linux"], "언어와 시스템 내부를 깊게 보기 좋습니다."],
      ["런타임 탐구 세트", ["Go", "WASM", "Profiling", "Docker"], "코드가 실제로 도는 환경을 이해합니다."],
      ["저수준 최적화 세트", ["C", "Rust", "Flamegraph", "Perf"], "성능을 내부부터 뜯어봅니다."],
    ],
  },
  AICP: {
    title: "프레임워크 정원사형",
    summary: "팀이 오래 쓸 구조와 컴포넌트를 가꾸는 타입",
    description: "팀이 오래 쓰는 구조를 가꾸는 데 강합니다. 컴포넌트, 디자인 시스템, 공통 모듈을 정돈해 개발 경험을 좋게 만듭니다.",
    work: "디자인 시스템, 프론트엔드 아키텍처, 공통 컴포넌트, DX 개선",
    image: "AICP-framework-gardener-duo.png",
    good: ["SVMP", "SIMP"],
    careful: ["SVMR", "AVMR"],
    stacks: [
      ["컴포넌트 정원 세트", ["TypeScript", "React", "Storybook", "Vite"], "팀이 반복해서 쓰는 UI를 가꾸기 좋습니다."],
      ["디자인 시스템 세트", ["Vue", "UnoCSS", "Vitest", "Chromatic"], "일관성과 검증을 같이 챙깁니다."],
      ["개발 경험 개선 세트", ["Turborepo", "ESLint", "Prettier", "Changesets"], "여러 프로젝트의 개발 흐름을 정리합니다."],
    ],
  },
  AICR: {
    title: "설계도 없으면 잠 못 자는 백엔드 건축가형",
    summary: "안정적인 도메인과 서버 구조를 세우는 타입",
    description: "오래 버티는 구조를 좋아합니다. 도메인 모델, 서버 아키텍처, 데이터 흐름을 안정적으로 설계하는 데 강합니다.",
    work: "백엔드 아키텍처, 도메인 설계, 대규모 서비스 구조",
    image: "AICR-backend-architect-duo.png",
    good: ["SVCP", "SVMR"],
    careful: ["SIMP", "SIMR"],
    stacks: [
      ["튼튼한 백엔드 골조 세트", ["Java", "Spring", "PostgreSQL", "Redis"], "오래 버티는 서버 구조를 만들기 좋습니다."],
      ["도메인 설계 세트", ["Kotlin", "Spring", "JPA", "OpenAPI"], "복잡한 비즈니스 규칙을 정리합니다."],
      ["확장형 서비스 세트", ["Kafka", "gRPC", "Kubernetes", "PostgreSQL"], "서비스가 커질 때의 구조를 준비합니다."],
    ],
  },
  AVCP: {
    title: "배포 지휘하는 인프라 마에스트로형",
    summary: "배포, 관측, 자동화를 지휘하는 타입",
    description: "팀 전체가 안정적으로 배포하고 운영되게 만듭니다. 자동화, 관측, 장애 대응 흐름을 지휘하는 타입입니다.",
    work: "DevOps, CI/CD, 클라우드 인프라, 모니터링",
    image: "AVCP-infra-maestro-duo.png",
    good: ["SIMR", "SVCR"],
    careful: ["AIMP", "SIMP"],
    stacks: [
      ["배포 루틴 세트", ["GitHub Actions", "Docker", "Terraform", "Kubernetes"], "배포를 이벤트가 아니라 루틴으로 만듭니다."],
      ["장애 덜 떨리는 세트", ["Prometheus", "Grafana", "Loki", "OpenTelemetry"], "운영 상황을 침착하게 관찰합니다."],
      ["클라우드 지휘 세트", ["Go", "AWS", "Terraform", "Helm"], "인프라를 코드와 자동화로 관리합니다."],
    ],
  },
  AVCR: {
    title: "시스템 수호자형 플랫폼 엔지니어",
    summary: "큰 서비스의 안정성과 기준선을 지키는 타입",
    description: "큰 서비스의 기준선을 지키는 사람입니다. 안정성, 확장성, 개발자 경험을 함께 챙기며 팀의 체력을 올립니다.",
    work: "플랫폼 엔지니어링, 대규모 인프라, 서비스 안정화, 내부 플랫폼",
    image: "AVCR-platform-guardian-duo.png",
    good: ["SIMP", "SICP"],
    careful: ["SVMP", "SIMR"],
    stacks: [
      ["플랫폼 수호 세트", ["Go", "Kubernetes", "Kafka", "OpenTelemetry"], "서비스 안정성과 관측성을 함께 챙깁니다."],
      ["개발자 경험 세트", ["Backstage", "Terraform", "GitHub Actions", "Docker"], "팀 전체의 개발 흐름을 편하게 만듭니다."],
      ["대규모 안정화 세트", ["Java", "Redis", "PostgreSQL", "Prometheus"], "큰 서비스의 기준선을 단단하게 잡습니다."],
    ],
  },
};

let current = 0;
let answers = Array(questions.length).fill(null);

const $ = (selector) => document.querySelector(selector);
const pages = {
  home: $("#home-page"),
  test: $("#test-page"),
  logic: $("#logic-page"),
  result: $("#result-page"),
};
const questionCount = $("#question-count");
const progressBar = $("#progress-bar");
const axisLabel = $("#axis-label");
const questionText = $("#question-text");
const answersEl = $("#answers");
const prevButton = $("#prev-button");
const resetButton = $("#reset-button");
const scoreBars = $("#score-bars");
const kakaoShareButton = $("#kakao-share-button");
const friendMatchButton = $("#friend-match-button");
const courseButton = $("#course-button");
const modal = $("#coming-soon-modal");
const modalCloseButton = $("#modal-close-button");
const modalOkButton = $("#modal-ok-button");

function getSessionId() {
  const storageKey = "developer_type_session_id";
  const existing = window.localStorage.getItem(storageKey);
  if (existing) return existing;

  const nextId = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  window.localStorage.setItem(storageKey, nextId);
  return nextId;
}

async function loadRuntimeConfig() {
  appState.config = BUILD_CONFIG;
  await ensureExternalSdks();
  setupSupabaseClient();
  setupKakaoClient();
  updateCtaAvailability();
  await trackEvent("web_entered");
}

async function ensureRuntimeReady() {
  if (!appState.runtimeReady) {
    appState.runtimeReady = loadRuntimeConfig();
  }

  try {
    await appState.runtimeReady;
  } catch (error) {
    console.warn("Runtime initialization failed. Retrying on demand.", error);
  }
}

async function ensureKakaoReady() {
  appState.config = appState.config || BUILD_CONFIG;
  await ensureKakaoSdk();
  setupKakaoClient();
  return appState.kakaoReady && Boolean(window.Kakao?.Share || window.Kakao?.Link);
}

async function ensureExternalSdks() {
  await Promise.all([ensureSupabaseSdk(), ensureKakaoSdk()]);
}

async function ensureSupabaseSdk() {
  if (window.supabase?.createClient) return;
  await loadScriptOnce(SUPABASE_SDK_URL, "supabase-sdk");
}

async function ensureKakaoSdk() {
  if (window.Kakao) return;

  for (const url of KAKAO_SDK_URLS) {
    try {
      await loadScriptOnce(url, `kakao-sdk-${url.match(/\/([0-9.]+)\//)?.[1] || "latest"}`);
      if (window.Kakao) return;
    } catch (error) {
      console.warn("Kakao SDK load failed:", url, error);
    }
  }
}

function loadScriptOnce(src, id) {
  const existing = document.getElementById(id) || document.querySelector(`script[src="${src}"]`);
  if (existing?.dataset.loaded === "true") return Promise.resolve();

  return new Promise((resolve) => {
    const script = existing || document.createElement("script");
    let settled = false;

    const finish = () => {
      if (!settled) {
        settled = true;
        script.dataset.loaded = "true";
        resolve();
      }
    };

    script.id = id;
    script.src = src;
    script.async = true;
    script.onload = finish;
    script.onerror = finish;

    if (!existing) {
      document.head.appendChild(script);
    }

    window.setTimeout(finish, 2500);
  });
}

function setupSupabaseClient() {
  const { supabaseUrl, supabaseAnonKey } = appState.config || {};
  if (!supabaseUrl || !supabaseAnonKey || !window.supabase?.createClient) return;
  appState.supabase = window.supabase.createClient(supabaseUrl, supabaseAnonKey);
}

function setupKakaoClient() {
  const { kakaoJavascriptKey } = appState.config || {};
  if (!kakaoJavascriptKey) {
    console.warn("Kakao JavaScript key is missing from build config.");
    return;
  }
  if (!window.Kakao) {
    console.warn("Kakao SDK was not loaded. Check the Kakao CDN script URL or network blocking.");
    return;
  }
  if (!window.Kakao.isInitialized()) {
    try {
      window.Kakao.init(kakaoJavascriptKey);
    } catch (error) {
      console.warn("Kakao SDK init failed:", error);
      return;
    }
  }
  appState.kakaoReady = window.Kakao.isInitialized();
  console.info("Kakao SDK ready:", appState.kakaoReady, {
    hasShare: Boolean(window.Kakao.Share),
    hasLink: Boolean(window.Kakao.Link),
  });
}

function updateCtaAvailability() {
  if (!appState.kakaoReady) {
    kakaoShareButton.title = "KAKAO_JAVASCRIPT_KEY 설정 후 사용할 수 있습니다.";
  }

  if (!appState.supabase) {
    [friendMatchButton, courseButton].forEach((button) => {
      button.title = "SUPABASE_URL과 SUPABASE_ANON_KEY 설정 후 이벤트가 기록됩니다.";
    });
  }
}

async function trackEvent(eventName, resultType = appState.currentResultCode) {
  const now = Date.now();
  const throttleKey = `${eventName}:${resultType || "none"}`;
  const lastAt = appState.lastEventAt.get(throttleKey) || 0;
  if (now - lastAt < ANALYTICS_DEBOUNCE_MS) return { skipped: true };
  appState.lastEventAt.set(throttleKey, now);

  if (!appState.supabase) {
    console.info("Analytics skipped because Supabase is not configured:", eventName);
    return { skipped: true };
  }

  const { error } = await appState.supabase.from("analytics_events").insert({
    event_name: eventName,
    result_type: resultType || null,
    session_id: appState.sessionId,
  });

  if (error) {
    console.warn("Analytics event failed:", eventName, error.message);
    return { error };
  }

  return { ok: true };
}

async function withButtonFeedback(button, task, doneLabel) {
  if (button.disabled) return;
  const originalLabel = button.textContent;
  button.disabled = true;
  button.classList.add("loading");
  button.textContent = "처리 중...";

  try {
    await task();
    if (doneLabel) {
      button.textContent = doneLabel;
      window.setTimeout(() => {
        button.textContent = originalLabel;
      }, 1200);
    } else {
      button.textContent = originalLabel;
    }
  } finally {
    window.setTimeout(() => {
      button.disabled = false;
      button.classList.remove("loading");
      button.textContent = originalLabel;
    }, 600);
  }
}

function getPublicAppUrl() {
  const url = new URL(window.location.href);
  url.hash = "home";
  return url.toString();
}

function getResultShareUrl() {
  const url = new URL(window.location.href);
  url.hash = "home";
  return url.toString();
}

function getAbsoluteImageUrl(type) {
  return new URL(imageBase + type.image, window.location.href).toString();
}

async function shareToKakao() {
  const code = appState.currentResultCode;
  const type = typeData[code];
  if (!code || !type) {
    window.alert("결과를 먼저 확인한 뒤 공유할 수 있습니다.");
    showPage("test");
    return;
  }

  await ensureRuntimeReady();
  const isKakaoReady = await ensureKakaoReady();
  await trackEvent("kakao_share_clicked", code);

  const kakaoSender = window.Kakao?.Share || window.Kakao?.Link;
  if (!isKakaoReady || !kakaoSender) {
    window.alert("카카오 공유 모듈을 불러오지 못했습니다. 네트워크 상태를 확인한 뒤 새로고침하거나 잠시 후 다시 시도해주세요.");
    return;
  }

  try {
    kakaoSender.sendDefault({
      objectType: "feed",
      content: {
        title: `${SERVICE_TITLE} | ${type.title}`,
        description: type.summary,
        imageUrl: getAbsoluteImageUrl(type),
        link: {
          mobileWebUrl: getResultShareUrl(),
          webUrl: getResultShareUrl(),
        },
      },
      buttons: [
        {
          title: "나도 테스트하기",
          link: {
            mobileWebUrl: getPublicAppUrl(),
            webUrl: getPublicAppUrl(),
          },
        },
      ],
    });
  } catch (error) {
    console.warn("Kakao share failed:", error);
    window.alert("카카오 공유창을 여는 중 문제가 발생했습니다. 카카오 앱 설정의 JavaScript 키와 도메인 등록을 확인해주세요.");
  }
}

function openComingSoonModal(message) {
  $("#modal-description").textContent = message;
  modal.hidden = false;
  window.requestAnimationFrame(() => modal.classList.add("open"));
}

function closeComingSoonModal() {
  modal.classList.remove("open");
  window.setTimeout(() => {
    modal.hidden = true;
  }, 180);
}

async function handleInterestClick(eventName, message) {
  await trackEvent(eventName);
  openComingSoonModal(message);
}

function showPage(route, options = {}) {
  const requestedRoute = pages[route] ? route : "home";
  const nextRoute = requestedRoute === "result" && answers.some((answer) => !answer) ? "test" : requestedRoute;
  document.body.dataset.route = nextRoute;
  Object.entries(pages).forEach(([key, page]) => {
    page.classList.toggle("active", key === nextRoute);
  });
  document.querySelectorAll(".route-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.route === nextRoute);
  });

  if (window.location.hash !== `#${nextRoute}`) {
    window.history.pushState(null, "", `#${nextRoute}`);
  }

  if (!options.keepScroll) {
    window.scrollTo({ top: 0, behavior: "auto" });
  }
}

function setupRouting() {
  document.querySelectorAll(".route-link").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      showPage(link.dataset.route);
    });
  });

  window.addEventListener("popstate", () => {
    showPage(window.location.hash.replace("#", "") || "home", { keepScroll: true });
  });
  window.addEventListener("hashchange", () => {
    showPage(window.location.hash.replace("#", "") || "home", { keepScroll: true });
  });

  const initialRoute = window.location.hash.replace("#", "") || "home";
  showPage(initialRoute, { keepScroll: true });
}

function renderRandomHeroType() {
  const entries = Object.entries(typeData);
  const [code, type] = entries[Math.floor(Math.random() * entries.length)];
  $("#hero-type-image").src = imageBase + type.image;
  $("#hero-type-image").alt = `${type.title} 듀오 캐릭터`;
  $("#hero-type-code").textContent = code;
  $("#hero-type-title").textContent = type.title;
  $("#hero-type-summary").textContent = type.summary;
}

function renderQuestion() {
  const question = questions[current];
  questionCount.textContent = `${current + 1} / ${questions.length}`;
  progressBar.style.width = `${((current + 1) / questions.length) * 100}%`;
  axisLabel.textContent = axes[question.axis].label;
  questionText.textContent = question.text;
  answersEl.innerHTML = "";

  [
    { key: "a", value: question.a },
    { key: "b", value: question.b },
  ].forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-button";
    if (answers[current] === option.value[0]) button.classList.add("selected");
    button.innerHTML = `<strong>${option.value[0]} 성향</strong>${option.value[1]}`;
    button.addEventListener("click", () => {
      button.classList.add("pulse");
      window.setTimeout(() => {
        answers[current] = option.value[0];
        if (current < questions.length - 1) {
          current += 1;
          renderQuestion();
        } else {
          renderQuestion();
          renderResult();
          showPage("result");
        }
        renderScores();
      }, 130);
    });
    answersEl.appendChild(button);
  });

  prevButton.disabled = current === 0;
}

function getScores() {
  return answers.reduce(
    (score, answer) => {
      if (answer) score[answer] += 1;
      return score;
    },
    { S: 0, A: 0, I: 0, V: 0, M: 0, C: 0, P: 0, R: 0 },
  );
}

function resolveAxis(score, left, right, lastQuestionIndex) {
  if (score[left] > score[right]) return left;
  if (score[right] > score[left]) return right;
  return answers[lastQuestionIndex] || left;
}

function getTypeCode() {
  const score = getScores();
  return [
    resolveAxis(score, "S", "A", 3),
    resolveAxis(score, "I", "V", 7),
    resolveAxis(score, "M", "C", 11),
    resolveAxis(score, "P", "R", 15),
  ].join("");
}

function renderScores() {
  const score = getScores();
  scoreBars.innerHTML = Object.values(axes)
    .map((axis) => {
      const leftScore = score[axis.left];
      const rightScore = score[axis.right];
      const total = leftScore + rightScore || 1;
      const width = Math.max(8, Math.round((leftScore / total) * 100));
      return `
        <div class="score-item">
          <div class="score-label">
            <span>${axis.left} ${axis.leftName} ${leftScore}</span>
            <span>${rightScore} ${axis.rightName} ${axis.right}</span>
          </div>
          <div class="score-meter"><span style="width: ${width}%"></span></div>
        </div>
      `;
    })
    .join("");
}

function renderResult() {
  if (answers.some((answer) => !answer)) return;
  const code = getTypeCode();
  const type = typeData[code];
  const isNewResult = appState.currentResultCode !== code;
  appState.currentResultCode = code;
  $("#result-image").src = imageBase + type.image;
  $("#result-image").alt = `${type.title} 듀오 캐릭터`;
  $("#result-code").textContent = code;
  $("#result-title").textContent = type.title;
  $("#result-summary").textContent = type.summary;
  $("#result-description").textContent = type.description;
  $("#result-work").textContent = type.work;
  $("#result-good").textContent = type.good.map((item) => `${item} ${typeData[item].title}`).join(", ");
  $("#result-careful").textContent = type.careful.map((item) => `${item} ${typeData[item].title}`).join(", ");
  $("#result-stacks").innerHTML = type.stacks.map(renderStack).join("");
  if (isNewResult) {
    trackEvent("result_viewed", code);
  }
}

function renderStack(stack) {
  const [name, items, reason] = stack;
  return `
    <article>
      <h4>${name}</h4>
      <div class="tech-list">${items.map((item) => `<span>${item}</span>`).join("")}</div>
      <p>${reason}</p>
    </article>
  `;
}

function renderTypes() {
  const typeGrid = $("#type-grid");
  if (!typeGrid) return;
  typeGrid.innerHTML = Object.entries(typeData)
    .map(
      ([code, type]) => `
      <article class="type-card">
        <img src="${imageBase + type.image}" alt="${type.title} 듀오 캐릭터" loading="lazy" />
        <div class="type-card-body">
          <span class="type-code">${code}</span>
          <h3>${type.title}</h3>
          <p>${type.summary}</p>
        </div>
      </article>
    `,
    )
    .join("");
}

prevButton.addEventListener("click", () => {
  current = Math.max(0, current - 1);
  renderQuestion();
});

resetButton.addEventListener("click", () => {
  current = 0;
  answers = Array(questions.length).fill(null);
  appState.currentResultCode = null;
  showPage("test");
  renderQuestion();
  renderScores();
});

kakaoShareButton.addEventListener("click", () => {
  withButtonFeedback(kakaoShareButton, shareToKakao, "공유창 열기");
});

friendMatchButton.addEventListener("click", () => {
  withButtonFeedback(
    friendMatchButton,
    () => handleInterestClick("friend_match_clicked", "비슷한 개발자 유형의 친구를 찾아주는 기능을 준비 중입니다. 관심 표현이 기록됐어요."),
    "기록 완료",
  );
});

courseButton.addEventListener("click", () => {
  withButtonFeedback(
    courseButton,
    () => handleInterestClick("course_recommendation_clicked", "당신의 개발자 타입에 맞는 강의를 추천하는 기능을 준비 중입니다. 관심 표현이 기록됐어요."),
    "기록 완료",
  );
});

modalCloseButton.addEventListener("click", closeComingSoonModal);
modalOkButton.addEventListener("click", closeComingSoonModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeComingSoonModal();
});
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) closeComingSoonModal();
});

setupRouting();
renderRandomHeroType();
renderTypes();
renderScores();
renderQuestion();
appState.runtimeReady = loadRuntimeConfig();
