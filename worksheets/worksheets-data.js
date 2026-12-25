// ─────────────────────────────────────────────────────────────
//  학습지 목록  —  학습지를 올리거나 고칠 때는 이 파일만 고치면 됩니다.
// ─────────────────────────────────────────────────────────────
//
//  이 목록을 학습지 페이지(worksheets/index.html)에서 떼어 둔 이유:
//  휴대폰은 한 번 연 페이지를 오래 붙들고 있어서, 목록이 페이지 안에 있으면
//  새 학습지를 올려도 학생 화면에 한참 안 뜬다. 이 파일은 페이지를 열 때마다,
//  그리고 다른 앱에 갔다가 돌아올 때마다 새로 받아 오므로 곧바로 반영된다.
//
//  쉼표 하나, 따옴표 하나가 어긋나면 목록 전체를 못 읽는다.
//  그때는 학생 화면에 '목록을 불러오지 못했습니다' 가 뜨니, 고친 곳을 다시 확인한다.

// 지금 진도의 시험 범위. 이 이름과 exam 이 같은 학습지만 펼쳐 보이고,
// 나머지는 맨 아래 '지난 학습지' 에 시험별로 접어 둔다.
// 다음 시험 범위로 넘어가면 이 한 줄을 바꾸고, 새 학습지의 exam 에 같은 이름을 적는다.
// 시험이 끝나 다음 범위가 아직 없으면 '' 로 비운다. 그러면 모두 '지난 학습지' 로 접힌다.
var CURRENT_EXAM = '';

// 학습지 목록. 자료를 추가할 때는 이 배열에 한 줄만 더 쓰면 된다.
//   file      : 이 worksheets 폴더 안의 PDF 파일 이름 (영문 이름 — 서버·브라우저에서 안전하다)
//   pic       : 카드 왼쪽 종이 위에 얹을 그림 (없으면 빼도 된다 — 글줄만 있는 종이가 나온다).
//               home/icons.js 에 있는 이름을 적는다. 실험 그림과 이름이 같다 (예: 'sun', 'milky-way').
//   saveAs    : 학생이 저장할 때 보이는 파일 이름 (한글로 써도 된다)
//   added     : 올린 날짜 (YYYY-MM-DD). 이 날짜로 위쪽 '공지 및 변경사항' 이
//               자동으로 만들어지고, 최근 항목에는 NEW 표시가 붙는다.
//   updates   : 고쳐 올린 날짜를 하나씩 덧붙이는 목록 (예: ['2026-09-22']).
//               개수가 곧 차수다. 두 번째로 고치면 날짜를 하나 더 적기만 하면
//               '2차 수정' 이 된다. 목록에 '1차 수정' 배지가 붙고, 변경사항에
//               소식이 자동으로 생기며, 내려받기 주소 뒤에 ?v=날짜 가 붙어
//               학생이 캐시된 옛 파일을 받지 않는다.
//               무엇을 고쳤는지는 여기 적지 않고 같은 폴더의 notices.txt 에 쓴다.
//   videos    : 영상 수업 링크 (없으면 빼도 된다). 카드에 버튼으로 붙는다.
//               예: [{ label: 'Teams 영상', url: 'https://...' }]
//   exam      : 어느 시험 범위인지 (예: '중간고사'). 빼면 지금 범위로 본다.
//   sub       : 추가 학습지일 때만 쓴다. no 는 붙일 학습지 번호와 같게 두고 sub: 1 을 적으면
//               그 학습지 바로 아래에 '4-1. 추가 학습지 – 제목' 으로 들여 붙는다.
//   no        : 학습지 번호. 시험 범위마다 1번부터 센다.
//               화면에는 이 번호로 표시하고 이 번호 순으로 줄 세운다.
//               아직 안 올린 번호를 건너뛰어도 되고, 나중에 그 번호를 추가하면
//               배열 어디에 적든 제자리에 끼어 들어간다.
var worksheets = [
  {
    unit:   'Ⅰ. 우주 탐사와 행성계',
    title:  '태양계 탐사와 우주 위험 감시',
    note:   '소단원 내용 정리',
    no:     1,
    exam:   '중간고사',
    file:   '01-solar-system-exploration.pdf',
    pic:    'probe',
    added:  '2026-09-07',
    saveAs: '행성우주과학_태양계 탐사와 우주 위험 감시.pdf',
    pages:  3,
    bytes:  417231
  },
  {
    unit:   'Ⅰ. 우주 탐사와 행성계',
    title:  '케플러 법칙 — 궤도의 모양과 속도',
    note:   '02. 태양계 천체들의 운동 · 케플러 1·2법칙',
    no:     2,
    exam:   '중간고사',
    file:   '02-kepler-laws.pdf',
    pic:    'eccentricity',
    added:  '2026-09-08',
    saveAs: '행성우주과학_케플러 법칙 궤도의 모양과 속도.pdf',
    pages:  5,
    bytes:  919738
  },
  {
    unit:   'Ⅰ. 우주 탐사와 행성계',
    title:  '조화 법칙과 태양의 중력',
    note:   '02. 태양계 천체들의 운동 · 케플러 3법칙, 만유인력',
    no:     3,
    exam:   '중간고사',
    file:   '03-harmonic-law-gravity.pdf',
    pic:    'harmonic',
    added:  '2026-09-09',
    saveAs: '행성우주과학_조화 법칙과 태양의 중력.pdf',
    pages:  5,
    bytes:  556832
  },
  {
    unit:   'Ⅰ. 우주 탐사와 행성계',
    title:  '외계 행성계 탐사 방법',
    note:   '소단원 내용 정리',
    no:     4,
    exam:   '중간고사',
    file:   '04-exoplanet-detection.pdf',
    pic:    'exoplanets',
    added:  '2026-09-15',
    updates: ['2026-09-22'],
    saveAs: '행성우주과학_외계 행성계 탐사 방법.pdf',
    pages:  4,
    bytes:  569478
  },
  {
    unit:   'Ⅰ. 우주 탐사와 행성계',
    title:  '생명 가능 지대와 생명체',
    note:   '소단원 내용 정리',
    no:     5,
    exam:   '중간고사',
    file:   '05-habitable-zone.pdf',
    pic:    'habitable',
    added:  '2026-09-18',
    saveAs: '행성우주과학_생명 가능 지대와 생명체.pdf',
    pages:  4,
    bytes:  360901
  },
  {
    unit:   'Ⅰ. 우주 탐사와 행성계',
    title:  '행성과 소천체의 특징과 탐사',
    note:   '소단원 내용 정리',
    no:     6,
    exam:   '중간고사',
    file:   '06-planets-small-bodies.pdf',
    pic:    'comet',
    videos: [
      { label: 'Teams 영상',   url: 'https://sen1347.sharepoint.com/:v:/s/msteams_c3a52c/IQDc8b8o1iDfQZWISXBoWpbqAVnv2bwmEE7zVowDyiEKFcE' },
      { label: '드라이브 영상', url: 'https://drive.google.com/file/d/1yYMatQ2h9VI41Rha4wC_44QntCJDT1CT/view?usp=drivesdk' }
    ],
    added:  '2026-09-23',
    saveAs: '행성우주과학_행성과 소천체의 특징과 탐사.pdf',
    pages:  4,
    bytes:  190485
  },
  {
    no:     7,
    exam:   '중간고사',
    unit:   'Ⅰ. 우주 탐사와 행성계',
    title:  '1단원 심화 개념 정리',
    note:   '심화 개념 정리',
    file:   '07-unit1-advanced-concepts.pdf',
    pic:    'advanced',
    added:  '2026-09-22',
    saveAs: '행성우주과학_1단원 심화 개념 정리.pdf',
    pages:  2,
    bytes:  652695
  },
  {
    unit:   'Ⅱ. 태양과 별의 관측',
    title:  '태양의 광구와 대기 관측',
    note:   '소단원 내용 정리',
    no:     1,
    exam:   '기말고사',
    file:   'final-01-sun-photosphere.pdf',
    pic:    'sun',
    added:  '2026-10-18',
    saveAs: '행성우주과학_태양의 광구와 대기 관측.pdf',
    pages:  3,
    bytes:  281868
  },
  {
    unit:   'Ⅱ. 태양과 별의 관측',
    title:  '별까지의 거리 측정',
    note:   '소단원 내용 정리',
    no:     2,
    exam:   '기말고사',
    file:   'final-02-star-distance.pdf',
    pic:    'star-distance',
    added:  '2026-10-19',
    saveAs: '행성우주과학_별까지의 거리 측정.pdf',
    pages:  4,
    bytes:  158431
  },
  {
    unit:   'Ⅱ. 태양과 별의 관측',
    title:  '별의 공간 운동',
    note:   '소단원 내용 정리',
    no:     3,
    exam:   '기말고사',
    file:   'final-03-stellar-motion.pdf',
    pic:    'star-motion',
    added:  '2026-10-20',
    saveAs: '행성우주과학_별의 공간 운동.pdf',
    pages:  3,
    bytes:  225280
  },
  {
    unit:   'Ⅱ. 태양과 별의 관측',
    title:  '변광성의 광도 곡선 특징',
    note:   '소단원 내용 정리',
    no:     4,
    exam:   '기말고사',
    file:   'final-04-variable-stars.pdf',
    pic:    'variable-stars',
    added:  '2026-10-27',
    saveAs: '행성우주과학_변광성의 광도 곡선 특징.pdf',
    pages:  5,
    bytes:  660506
  },
  {
    unit:   'Ⅲ. 은하와 우주',
    title:  '우리은하의 중심과 구조',
    note:   '소단원 내용 정리',
    no:     5,
    exam:   '기말고사',
    file:   'final-05-milky-way-structure.pdf',
    pic:    'milky-way',
    added:  '2026-11-05',
    saveAs: '행성우주과학_우리은하의 중심과 구조.pdf',
    pages:  3,
    bytes:  193019
  },
  {
    unit:   'Ⅲ. 은하와 우주',
    title:  '성단과 C-M도',
    note:   '소단원 내용 정리',
    no:     6,
    exam:   '기말고사',
    file:   'final-06-star-clusters-cm.pdf',
    pic:    'cluster-cmd',
    added:  '2026-11-10',
    saveAs: '행성우주과학_성단과 C-M도.pdf',
    pages:  4,
    bytes:  576556
  },
  {
    unit:   'Ⅲ. 은하와 우주',
    title:  '성간 소광과 성간 티끌',
    note:   '소단원 내용 정리',
    no:     7,
    exam:   '기말고사',
    file:   'final-07-interstellar-extinction.pdf',
    pic:    'dust',
    added:  '2026-11-17',
    saveAs: '행성우주과학_성간 소광과 성간 티끌.pdf',
    pages:  4,
    bytes:  459055
  },
  {
    unit:   'Ⅱ. 태양과 별의 관측',
    title:  '초신성으로 이해하는 우주의 가속·감속 팽창',
    note:   '보충 자료 · Ia형 초신성 거리 지수 그래프 한 장으로 읽기',
    no:     4,
    sub:    1,
    exam:   '기말고사',
    file:   'final-04-1-supernova-expansion.pdf',
    pic:    'redshift-lab',
    added:  '2026-11-17',
    saveAs: '행성우주과학_보충 자료_Ia형 초신성 그래프 한 장으로 읽기.pdf',
    pages:  1,
    bytes:  382884
  },
  {
    unit:   'Ⅲ. 은하와 우주',
    title:  '은하의 공간 분포와 우주 거대 구조',
    note:   '소단원 내용 정리',
    no:     8,
    exam:   '기말고사',
    file:   'final-08-galaxy-distribution.pdf',
    pic:    'cosmic-web',
    added:  '2026-11-29',
    saveAs: '행성우주과학_은하의 공간 분포와 우주 거대 구조.pdf',
    pages:  2,
    bytes:  189310
  }
];
