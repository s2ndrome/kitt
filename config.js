/* ─────────────────────────────────────────────
   사이트 설정 — 여기만 고치면 홈 전체에 반영돼요.
   관리 화면(/admin)의 "설정" 탭에서 바꾸면 이 파일이 저절로 다시 써져요.
   (관리 도구 tools/*.html 도 이 파일을 같이 읽어요)
   ───────────────────────────────────────────── */
window.SITE_CONFIG = {
  // 브라우저 탭 제목 · 왼쪽 위 이름
  title: 'MY HOMEPAGE',

  // 화면 방식
  //  'page'  : 웹형. 메뉴를 누르면 첫 화면 자리에 내용이 바로 나와요
  //  'popup' : 메뉴를 누르면 화면 가운데에 창이 떠요
  view: 'page',
  // 'page' 방식일 때 첫 화면: 'home' = 프로필 카드 + 새 글 / 메뉴 이름(예: 'diary')을 넣으면 그 메뉴가 바로 열려요
  pageHome: 'home',

  // 사이트를 올릴 곳 (README의 "시작하기"에서 둘 중 하나를 골라요)
  //  'vercel' : Vercel에 올려요. 방명록까지 모든 기능을 써요.
  //  'github' : GitHub Pages에 올려요. 가입할 곳이 하나 줄지만 방명록은 메뉴에서 빠져요.
  host: 'github',

  // 관리 도구가 글을 올릴 GitHub 저장소 (README의 "관리 도구 쓰기" 참고)
  github: { owner: 's2ndrome', repo: 'kitt', branch: 'main' },

  // 테마
  //  preset: 'basic'(흰색) / 'cream'(크림) / 'pink'(핑크) / 'mint'(민트) / 'sky'(하늘) / 'mono'(모노)
  //  mode: 처음 보이는 밝기 'light' / 'dark' / 'auto'(방문자 기기 설정 따라)
  //  toggle: true면 사이드바 아래에 다크 모드 버튼이 생겨서 방문자가 밝기를 바꿀 수 있어요
  //  colors: 직접 고른 색으로 덮어써요. 예: { accent: '#e46f8e', bg: '#fffaf0' } (bg, fg, muted, line, panel, soft, accent)
  theme: { preset: 'basic', mode: 'light', toggle: true, colors: {} },

  // 메뉴 이름 (data/*.json 파일 이름과 짝이에요)
  labels: {
    profile: '소개',
    characters: '캐릭터',
    prompt: '프롬프트',
    diary: '일기',
    cat1: '카테고리 1',
    cat2: '카테고리 2',
    gallery: '갤러리',
    timeline: '연표',
    banner: '링크',
    guest: '방명록',
    widget: '위젯',
    search: '검색'
  },

  // 왼쪽 사이드바 CATEGORY 칸의 메뉴 순서. sub가 있으면 누를 때 아래로 펼쳐져요.
  // icon: 이름 앞 작은 네모 칸에 들어갈 글자·이모지 (비우면 칸이 안 나와요). img/아이콘.png 같은 그림 경로도 돼요.
  // 쓸 수 있는 key: profile, characters, prompt, diary, cat1, cat2, gallery, timeline, banner, guest, widget
  menu: [
    { key: 'profile' },
    { key: 'diary' },
    { key: 'cat1' },
    { key: 'cat2' },
    { key: 'gallery' },
    { key: 'characters' },
    { key: 'prompt' },
    { key: 'more', title: '더보기', sub: ['timeline', 'widget', 'banner'] }
  ],

  // 사이드바 칸 이름과 맨 아래 칸(밖으로 나가는 링크, ↗ 표시)
  // extra: [이름, 주소, 아이콘]
  sidebar: {
    menuTitle: 'CATEGORY',
    linksTitle: 'LINKS',
    extraTitle: 'SUPPORT',
    extra: []
  },

  // 위쪽 바 오른쪽 버튼
  //  button: 강조색 버튼. key에 메뉴 이름(예: 'guest')을 넣거나, url에 주소를 넣어요. 비우면 안 나와요.
  //  more: ⋯ 버튼을 누르면 나오는 메뉴
  topbar: {
    button: { label: '방명록', key: 'guest' },
    more: []
  },

  // 프로필: 사이드바 위쪽(사진·이름·아이디)과 소개 창에 들어가요 (HTML 써도 돼요)
  profile: {
    name: 'OWNER',
    handle: '@my-id',
    lines: ['자기소개 한 줄', '두 번째 줄', '세 번째 줄'],
    notice: ['공지사항을 여기에 적어요.'],
    image: '' // 예: 'img/profile.jpg' — 비워두면 사진 칸이 안 나와요
  },

  // 사이드바 LINKS 칸과 소개 창의 링크 [이름, 주소, 아이콘]
  links: [],

  // 링크(배너) 보기 방식
  //  columns: 한 줄에 몇 개씩. 1 = 한 줄에 하나(이름 옆에) / 2·3·4 = 바둑판 (휴대폰은 최대 2개)
  //  ratio: 배너 비율 (세로:가로). '3/1' = 1:3 / '4/1' = 1:4
  banner: { columns: 1, ratio: '4/1' },

  // 갤러리 탭 [값, 이름]. 탭이 하나면 탭 줄이 안 보여요.
  galleryGroups: [['A', 'ALL']],

  // 갤러리 보기 방식
  //  style: 'grid' = 사진형 (썸네일 바둑판) / 'list' = 목록형 (작은 썸네일 + 제목 한 줄씩)
  //  ratio: 사진형 썸네일 비율 (가로/세로). 예: '1/1' 정사각형, '3/4' 세로형, '4/3' 가로형, '16/9' 와이드
  //  columns: 사진형 한 줄에 몇 칸 (PC 기준. 휴대폰은 2칸)
  gallery: { style: 'grid', ratio: '1/1', columns: 4 },

  // 한 페이지에 보여줄 글 개수
  perPage: 12,

  // 방명록 위쪽 안내 문구 (방명록은 사이트 안에 저장돼요. README의 "방명록 켜기" 참고)
  guestbook: { hint: '남기고 싶은 말을 적어주세요.' },

  // 위젯 칸: 원하는 위젯을 직접 넣어요. 하나가 탭 하나예요.
  // html에는 아무 HTML/CSS/JS나 넣을 수 있어요 (README의 "위젯 넣기" 참고).
  widgets: [
    // { tab: 'D-DAY', html: '<div>여기에 위젯 HTML</div>' },
  ],

  // 배경음악 (선택). 파일은 audio/ 폴더에 넣어요. 비워두면 플레이어가 안 나와요.
  // lyrics는 [초, 가사] 목록이고, 없으면 빼도 돼요.
  music: [
    // { title: '곡 제목', artist: '아티스트', src: 'audio/song.mp3', lyrics: [[0, '첫 줄'], [5.2, '둘째 줄']] },
  ],

  // 글 맨 아래에 붙는 짧은 문구 (비워도 돼요)
  footer: '',

  // 오른쪽 내용 맨 아래 작은 글자 (비우면 안 나와요)
  copyright: ''
};
