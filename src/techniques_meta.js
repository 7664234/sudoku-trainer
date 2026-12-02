// Complete metadata, Korean tutorials, and dynamic coordinate-aware hint/explanation generator
// for all 44 Sudoku techniques across 9 categories.

import { TECHNIQUE_COACHING } from "./techniques_tips.js";

export const CATEGORIES = [
  { id: "box_line", title: "박스-라인 제거", en: "Box-Line Reduction" },
  { id: "subsets", title: "쌍과 부분집합", en: "Pairs & Subsets" },
  { id: "fish", title: "피시 구조", en: "Fish Structures" },
  { id: "short_chains", title: "짧은 체인", en: "Short Chains" },
  { id: "wings", title: "윙 기법", en: "Wing Techniques" },
  { id: "uniqueness", title: "유일성", en: "Uniqueness" },
  { id: "coloring", title: "색칠", en: "Coloring" },
  { id: "chains", title: "체인", en: "Chains" },
  { id: "als", title: "ALS", en: "Almost Locked Sets" }
];

export const TECHNIQUES = [
  // 1. 박스-라인 제거
  {
    id: "box_line",
    category: "box_line",
    name: "박스-라인 제거",
    en: "Box-Line Reduction (Claiming)",
    level: "초급",
    summary: "특정 행(Row)이나 열(Column)에서 어떤 후보 숫자가 오직 하나의 3×3 박스 안에만 존재한다면, 그 숫자는 반드시 해당 교차 칸 중 하나에 들어가야 합니다. 따라서 같은 박스의 나머지 칸들에서 해당 후보를 제거할 수 있습니다.",
    steps: [
      "숫자 1~9를 하나씩 하이라이트하며 한 행 또는 한 열을 살핍니다.",
      "특정 행/열에서 그 숫자의 후보가 단 하나의 3×3 박스 내부에만 모여 있는지 확인합니다.",
      "해당 박스의 다른 행/열에 있는 같은 후보 숫자를 모두 제거합니다."
    ]
  },

  // 2. 쌍과 부분집합
  {
    id: "naked_pair",
    category: "subsets",
    name: "네이키드 페어",
    en: "Naked Pair",
    level: "초급",
    summary: "같은 영역(행·열·박스) 안의 두 빈 칸이 완전히 동일한 2개의 후보 숫자 {A, B}만 가지고 있다면, 두 숫자는 반드시 그 두 칸에 나누어 들어갑니다. 따라서 같은 영역의 다른 칸들에서 A와 B를 제거할 수 있습니다.",
    steps: [
      "후보가 정확히 2개인 칸(이중 후보 셀)들을 눈여겨봅니다.",
      "같은 행, 열 또는 박스 안에 똑같은 두 후보 {A, B}를 가진 두 칸을 찾습니다.",
      "그 영역의 나머지 빈 칸에서 후보 A와 B를 제거합니다."
    ]
  },
  {
    id: "hidden_pair",
    category: "subsets",
    name: "히든 페어",
    en: "Hidden Pair",
    level: "초급",
    summary: "한 영역(행·열·박스) 안에서 두 숫자 A, B가 들어갈 수 있는 위치가 정확히 똑같은 두 칸뿐이라면, 그 두 칸에는 반드시 A와 B가 들어가야 합니다. 따라서 그 두 칸 안에 섞여 있는 다른 후보 숫자들을 모두 제거할 수 있습니다.",
    steps: [
      "한 행, 열 또는 박스에서 등장 횟수가 2번뿐인 후보 숫자들을 찾습니다.",
      "두 숫자 A와 B가 정확히 같은 두 칸에만 들어가는지 확인합니다.",
      "해당 두 칸 내부에서 A, B를 제외한 나머지 후보들을 모두 지웁니다."
    ]
  },
  {
    id: "naked_triple",
    category: "subsets",
    name: "네이키드 트리플",
    en: "Naked Triple",
    level: "중급",
    summary: "같은 영역 안의 세 칸에 들어 있는 후보들을 모두 합쳤을 때 총 3종류 {A, B, C}뿐이라면(각 칸이 꼭 3개를 다 가질 필요 없이 {A,B}, {B,C}, {A,C} 등도 가능), 세 숫자는 이 세 칸에 고정됩니다. 같은 영역의 다른 칸에서 A, B, C를 제거합니다.",
    steps: [
      "같은 행·열·박스에서 후보가 2~3개인 칸들을 관찰합니다.",
      "세 칸의 후보 합집합이 정확히 3종류의 숫자로만 이루어지는 조합을 찾습니다.",
      "같은 영역의 나머지 칸들에서 그 3개의 숫자를 제거합니다."
    ]
  },
  {
    id: "hidden_triple",
    category: "subsets",
    name: "히든 트리플",
    en: "Hidden Triple",
    level: "중급",
    summary: "한 영역 안에서 세 숫자 {A, B, C}가 등장할 수 있는 칸들을 모두 모았을 때 정확히 세 칸뿐이라면, 그 세 칸은 A, B, C가 독점합니다. 따라서 그 세 칸 안에 들어 있는 A, B, C 이외의 다른 후보들을 모두 제거합니다.",
    steps: [
      "한 영역에서 2~3번만 등장하는 후보 숫자들을 추려냅니다.",
      "세 숫자 {A, B, C}가 들어갈 수 있는 위치가 총 세 칸 안에 완전히 갇혀 있는지 확인합니다.",
      "그 세 칸에서 {A, B, C} 외의 불필요한 후보들을 제거합니다."
    ]
  },
  {
    id: "naked_quad",
    category: "subsets",
    name: "네이키드 쿼드",
    en: "Naked Quad",
    level: "중급",
    summary: "같은 영역 안의 네 칸이 가진 후보 숫자의 합집합이 정확히 4종류 {A, B, C, D}뿐이라면, 이 네 숫자는 반드시 해당 네 칸에 배정됩니다. 같은 영역의 다른 칸들에서 A, B, C, D를 모두 제거합니다.",
    steps: [
      "빈 칸이 많은 행·열·박스에서 후보가 2~4개인 칸들을 확인합니다.",
      "네 칸의 후보들을 모두 합쳐도 숫자 종류가 딱 4개인 구성을 찾습니다.",
      "같은 영역의 다른 칸들에서 해당 4종류의 후보를 제거합니다."
    ]
  },
  {
    id: "hidden_quad",
    category: "subsets",
    name: "히든 쿼드",
    en: "Hidden Quad",
    level: "상급",
    summary: "한 영역 안에서 네 종류의 숫자 {A, B, C, D}가 등장하는 칸이 오직 네 칸뿐이라면, 그 네 칸에는 반드시 이 네 숫자가 들어갑니다. 따라서 해당 네 칸 내부의 다른 후보들을 모두 제거할 수 있습니다.",
    steps: [
      "한 영역에서 2~4회만 등장하는 숫자 4종류를 찾습니다.",
      "이 4종류의 숫자가 모두 동일한 네 칸 안에만 위치하는지 확인합니다.",
      "그 네 칸 속에 함께 적혀 있는 다른 후보 숫자들을 제거합니다."
    ]
  },

  // 3. 피시 구조
  {
    id: "x_wing",
    category: "fish",
    name: "X-윙",
    en: "X-Wing",
    level: "중급",
    summary: "어떤 숫자 X가 두 개의 행(Base)에서 각각 정확히 같은 두 개의 열(Cover)에만 후보로 존재해 직사각형을 이룬다면, 대각선 두 꼭짓점 중 한 쌍에 반드시 X가 들어갑니다. 따라서 그 두 열의 나머지 칸들에서 X를 모두 제거할 수 있습니다(열 기준도 동일).",
    steps: [
      "특정 숫자 X가 정확히 2번만 등장하는 행(또는 열)들을 찾습니다.",
      "두 행에서 X가 위치한 열 번호 2개가 완벽히 일치해 사각형 네 꼭짓점을 이루는지 봅니다.",
      "교차하는 두 열(또는 두 행)의 나머지 칸에서 후보 X를 제거합니다."
    ]
  },
  {
    id: "swordfish",
    category: "fish",
    name: "소드피시",
    en: "Swordfish",
    level: "상급",
    summary: "X-윙을 3×3으로 확장한 피시 구조입니다. 세 개의 행(Base)에서 숫자 X의 후보 위치가 최대 세 개의 열(Cover) 안에만 정렬되어 있다면, 그 세 열에서 X는 반드시 해당 세 행이 차지합니다. 세 열의 나머지 모든 칸에서 X를 제거합니다.",
    steps: [
      "특정 숫자 X가 2~3번만 등장하는 행(또는 열)들을 표시합니다.",
      "세 개의 행을 골랐을 때 X가 놓인 열의 종류가 총 3개뿐인지 확인합니다.",
      "해당 3개의 커버 열(또는 행)에 속한 나머지 칸들에서 X를 제거합니다."
    ]
  },
  {
    id: "jellyfish",
    category: "fish",
    name: "젤리피시",
    en: "Jellyfish",
    level: "마스터",
    summary: "피시 구조를 4×4로 확장한 고급 기법입니다. 네 개의 베이스 행(또는 열)에서 숫자 X가 오직 네 개의 커버 열(또는 행) 안에만 나타난다면, 네 개의 커버 라인에 있는 나머지 모든 칸에서 X를 제거할 수 있습니다.",
    steps: [
      "숫자 X가 각 라인당 2~4개 이하로 나타나는 행(또는 열)들을 찾습니다.",
      "네 개의 베이스 라인이 공유하는 반대축 라인이 총 4개 이하로 닫히는지 확인합니다.",
      "4개의 커버 라인에서 베이스 라인을 제외한 모든 칸의 X를 제거합니다."
    ]
  },
  {
    id: "finned_x_wing",
    category: "fish",
    name: "핀드 X-윙",
    en: "Finned X-Wing",
    level: "상급",
    summary: "완벽한 X-윙이 될 뻔했지만 한쪽 베이스 라인의 같은 박스 안에 여분의 후보('핀, Fin')가 1~2개 더 붙어 있는 형태입니다. 핀이 참이든 X-윙이 참이든, 핀과 같은 박스에 속한 커버 라인의 칸에서는 숫자 X를 확실히 제거할 수 있습니다.",
    steps: [
      "한 행에서는 X가 2곳에만 있고, 다른 행에서는 같은 두 열 외에 한 박스 안에 여분 후보(핀)가 더 있는 구조를 찾습니다.",
      "핀(노란색 후보)이 위치한 3×3 박스를 확인합니다.",
      "그 박스 내부이면서 동시에 커버 열에 속하는 칸에서 X를 제거합니다."
    ]
  },
  {
    id: "finned_swordfish",
    category: "fish",
    name: "핀드 소드피시",
    en: "Finned Swordfish",
    level: "마스터",
    summary: "3×3 소드피시 구조에서 한 베이스 라인에 추가 후보(핀)가 하나의 박스 안에 붙어 있는 형태입니다. 소드피시가 성립하거나 핀이 참이어야 하므로, 핀과 같은 박스에 있는 커버 라인 칸에서 숫자 X를 제거합니다.",
    steps: [
      "두 베이스 라인은 3개의 커버 라인 안에 깔끔히 들어오고, 세 번째 베이스 라인에 같은 박스의 여분 핀이 있는 형태를 찾습니다.",
      "핀과 커버 라인이 만나는 3×3 박스 교차 구역을 찾습니다.",
      "해당 교차 구역의 베이스 외 칸에서 후보 X를 제거합니다."
    ]
  },
  {
    id: "sashimi_x_wing",
    category: "fish",
    name: "사시미 X-윙",
    en: "Sashimi X-Wing",
    level: "상급",
    summary: "핀드 X-윙에서 핀이 붙은 쪽의 원래 X-윙 꼭짓점 후보가 아예 비어(이미 다른 숫자로 채워지거나 제거됨) 있는 변형입니다. 꼭짓점 대신 같은 박스의 핀들이 역할을 대신하므로, 역시 핀의 박스 안 커버 라인 칸에서 X를 제거할 수 있습니다.",
    steps: [
      "한 라인에서는 X가 정확히 2곳에 있고, 다른 라인에서는 한쪽 열만 맞고 반대쪽 열 꼭짓점 대신 같은 박스에 핀 후보가 있는 구조를 찾습니다.",
      "비어 있는 꼭짓점이 속한 박스와 핀들이 같은 박스인지 확인합니다.",
      "그 박스 안의 커버 라인 칸에서 후보 X를 제거합니다."
    ]
  },

  // 4. 짧은 체인
  {
    id: "skyscraper",
    category: "short_chains",
    name: "스카이스크레이퍼",
    en: "Skyscraper",
    level: "중급",
    summary: "같은 숫자 X의 강한 링크(한 라인에 후보 2개뿐) 두 개가 한쪽 끝은 같은 열(또는 행)로 연결되고, 다른 쪽 끝(지붕)은 높이가 어긋나 있는 구조입니다. 두 지붕 중 최소 한 곳에는 반드시 X가 들어가므로, 두 지붕을 동시에 바라보는 칸에서 X를 제거합니다.",
    steps: [
      "숫자 X가 정확히 2번만 나오는 두 행(또는 두 열)을 찾습니다.",
      "한쪽 끝은 같은 열(바닥)에 정렬되고, 반대쪽 두 끝(지붕)은 서로 다른 열에 있는지 확인합니다.",
      "어긋난 두 지붕 칸을 동시에 볼 수 있는 교차 영역의 칸에서 X를 제거합니다."
    ]
  },
  {
    id: "two_string_kite",
    category: "short_chains",
    name: "투 스트링 카이트",
    en: "Two-String Kite",
    level: "중급",
    summary: "숫자 X에 대해 한 행의 강한 링크와 한 열의 강한 링크가 각각의 한쪽 끝을 같은 3×3 박스 안에서 공유하는 연(Kite) 모양 구조입니다. 박스 바깥에 있는 나머지 두 끝점 중 최소 하나는 반드시 참이므로, 두 끝점이 교차하는 칸에서 X를 제거합니다.",
    steps: [
      "숫자 X가 2개뿐인 행 하나와 열 하나를 찾습니다.",
      "행의 후보 중 하나와 열의 후보 중 하나가 같은 3×3 박스에 들어 있는지 확인합니다.",
      "나머지 두 바깥 끝점의 행과 열이 만나는 교차 칸에서 X를 제거합니다."
    ]
  },
  {
    id: "crane",
    category: "short_chains",
    name: "크레인",
    en: "Crane (Turbot Crane)",
    level: "상급",
    summary: "3×3 박스 안의 대각선 강한 링크(후보 2개)와 행 또는 열의 강한 링크 하나를 약한 링크로 연결한 단일 숫자 짧은 체인입니다. 체인의 양 끝점 중 최소 하나에는 숫자 X가 들어가므로, 양 끝점을 모두 바라보는 칸에서 X를 제거합니다.",
    steps: [
      "숫자 X가 대각선 형태로 딱 2칸에만 존재하는 3×3 박스를 찾습니다.",
      "그 두 칸 중 하나와 같은 행/열로 연결되는 외부의 강한 링크(후보 2개 라인)를 찾습니다.",
      "체인의 양쪽 끝 칸을 동시에 바라보는 칸에서 후보 X를 제거합니다."
    ]
  },
  {
    id: "empty_rectangle",
    category: "short_chains",
    name: "빈 사각형",
    en: "Empty Rectangle",
    level: "상급",
    summary: "한 3×3 박스 안에서 숫자 X의 후보들이 모두 하나의 행과 하나의 열(L자·T자·십자 축) 위에만 놓여 나머지 4칸이 '빈 사각형'을 이룰 때, 외부의 강한 링크와 한 축이 연결되면 다른 축과 강한 링크 반대편 끝이 만나는 칸에서 X를 제거할 수 있습니다.",
    steps: [
      "숫자 X가 한 박스 안에서 하나의 행과 하나의 열 축에만 모여 있는 박스를 찾습니다.",
      "박스 외부에서 그 두 축 중 하나와 일직선으로 만나는 강한 링크(후보 2개 라인)를 찾습니다.",
      "박스의 나머지 축과 외부 강한 링크의 반대쪽 끝이 만나는 교차 칸에서 X를 제거합니다."
    ]
  },

  // 5. 윙 기법
  {
    id: "xy_wing",
    category: "wings",
    name: "XY-윙",
    en: "XY-Wing (Y-Wing)",
    level: "중급",
    summary: "후보 {X, Y}를 가진 중심 칸(피벗)이 후보 {X, Z}와 {Y, Z}를 가진 두 날개 칸(핀서)을 동시에 바라볼 때, 중심 칸이 X든 Y든 두 날개 칸 중 한 곳은 반드시 Z가 됩니다. 따라서 두 날개 칸을 동시에 바라보는 모든 칸에서 Z를 제거합니다.",
    steps: [
      "후보가 2개인 칸(이중 후보 셀)들을 살핍니다.",
      "피벗 {X, Y}를 기준으로 같은 영역에 있는 날개 {X, Z}와 {Y, Z} 짝을 찾습니다.",
      "두 날개 칸과 모두 영향권이 겹치는 칸에서 공통 후보 Z를 제거합니다."
    ]
  },
  {
    id: "w_wing",
    category: "wings",
    name: "W-윙",
    en: "W-Wing",
    level: "상급",
    summary: "서로 바라보지 않는 동일한 이중 후보 칸 {X, Y} 두 개가 외부에 있는 숫자 X의 강한 링크 양 끝을 각각 바라보고 있다면, 강한 링크 때문에 두 {X, Y} 칸이 동시에 X가 될 수 없습니다. 즉 최소 한 곳은 Y이므로, 두 {X, Y} 칸을 모두 바라보는 칸에서 Y를 제거합니다.",
    steps: [
      "떨어져 있는 똑같은 두 후보 칸 {X, Y} 두 개를 찾습니다.",
      "다른 행·열·박스에서 숫자 X의 강한 링크(후보 2개) 양 끝이 두 {X, Y} 칸과 각각 연결되는지 확인합니다.",
      "두 {X, Y} 칸을 동시에 바라보는 칸에서 나머지 숫자 Y를 제거합니다."
    ]
  },
  {
    id: "xyz_wing",
    category: "wings",
    name: "XYZ-윙",
    en: "XYZ-Wing",
    level: "상급",
    summary: "중심 피벗 칸이 3개의 후보 {X, Y, Z}를 가지고, 이를 바라보는 두 날개 칸이 각각 {X, Z}와 {Y, Z}를 가질 때, 이 세 칸 중 적어도 한 곳에는 반드시 Z가 들어갑니다. 따라서 피벗과 두 날개(세 칸 모두)를 동시에 바라보는 교차 칸에서 Z를 제거합니다.",
    steps: [
      "후보 3개짜리 피벗 {X, Y, Z}와 같은 박스 및 같은 행/열에 있는 {X, Z}, {Y, Z} 칸을 찾습니다.",
      "세 칸이 모두 후보 Z를 공유하는지 확인합니다.",
      "피벗이 속한 박스와 라인 교차 구역에서 세 칸을 모두 바라보는 칸의 Z를 제거합니다."
    ]
  },
  {
    id: "wxyz_wing",
    category: "wings",
    name: "WXYZ-윙",
    en: "WXYZ-Wing",
    level: "마스터",
    summary: "중심 피벗 칸과 세 날개 칸(총 4칸)의 후보 합집합이 4종류 {W, X, Y, Z}이고, 그중 3개 숫자는 서로 모두 바라보는 제한된 숫자(Restricted)이며 오직 하나의 숫자 Z만 비제한(Non-restricted)일 때, 네 칸 중 최소 하나의 Z는 반드시 참이 됩니다. 따라서 네 칸 안의 모든 Z를 바라보는 외부 칸에서 Z를 제거합니다.",
    steps: [
      "박스와 행/열이 만나는 피벗 주변에서 총 4칸의 후보 합이 딱 4종류인 구성을 찾습니다.",
      "4종류 숫자 중 3종류는 서로 같은 영역에 묶여 있고, 단 1종류(Z)만 서로 떨어져 있는지 확인합니다.",
      "패턴 내 Z가 들어 있는 모든 칸을 동시에 바라보는 외부 칸에서 Z를 제거합니다."
    ]
  },
  {
    id: "bent_quad",
    category: "wings",
    name: "벤트 쿼드",
    en: "Bent Naked Quad",
    level: "마스터",
    summary: "하나의 직선/박스에 놓이지 않고 교차하는 두 영역(예: 박스와 행/열)에 꺾여(Bent) 배치된 4개의 칸이 총 4종류의 후보 {W, X, Y, Z}만 공유하는 구조입니다. 교차 구역을 통해 3개의 숫자가 제한되면 나머지 비제한 숫자 Z가 적어도 한 곳에 강제되어, 모든 Z를 바라보는 칸에서 Z를 제거합니다.",
    steps: [
      "교차하는 박스와 행/열에 걸쳐 후보가 2~4개인 4개의 칸을 모았을 때 후보 종류가 4개인지 확인합니다.",
      "단일 피벗 없이 두 영역에 나뉜 칸들이 제한된 후보들로 맞물려 있는지 확인합니다.",
      "양쪽 영역에 걸쳐 있는 공통 비제한 숫자 Z를 모두 바라보는 칸에서 Z를 제거합니다."
    ]
  },

  // 6. 유일성
  {
    id: "ur_type1",
    category: "uniqueness",
    name: "유일 사각형 Type 1",
    en: "Unique Rectangle Type 1",
    level: "중급",
    summary: "올바른 스도쿠는 오직 하나의 정답만 가집니다. 두 개의 박스에 걸친 직사각형 네 꼭짓점 중 세 칸이 오직 {A, B}만 가진다면, 네 번째 꼭짓점마저 A나 B가 될 경우 A↔B를 서로 바꿔도 성립하는 치명적 패턴(해가 2개)이 됩니다. 따라서 네 번째 칸에서 A와 B를 모두 제거합니다.",
    steps: [
      "두 개의 박스에 걸쳐 직사각형을 이루는 네 빈 칸을 찾습니다.",
      "네 칸 중 세 칸이 순수하게 {A, B} 두 후보만 가지고 있는지 확인합니다.",
      "추가 후보가 섞여 있는 나머지 한 꼭짓점에서 A와 B를 제거합니다."
    ]
  },
  {
    id: "ur_type2",
    category: "uniqueness",
    name: "유일 사각형 Type 2",
    en: "Unique Rectangle Type 2",
    level: "상급",
    summary: "유일 사각형의 인접한 두 꼭짓점은 {A, B}이고, 나머지 인접한 두 꼭짓점이 똑같은 하나의 추가 후보 X를 포함한 {A, B, X}라면, 치명적 패턴을 피하기 위해 두 {A, B, X} 칸 중 최소 하나는 반드시 X가 되어야 합니다. 두 칸을 동시에 바라보는 모든 칸에서 X를 제거합니다.",
    steps: [
      "두 박스에 걸친 사각형에서 두 칸은 {A, B}, 같은 줄/박스의 다른 두 칸은 {A, B, X}인 형태를 찾습니다.",
      "추가 후보 X가 두 칸에서 정확히 일치하는지 확인합니다.",
      "두 {A, B, X} 칸을 동시에 바라보는 외부 칸에서 후보 X를 제거합니다."
    ]
  },
  {
    id: "ur_type3",
    category: "uniqueness",
    name: "유일 사각형 Type 3",
    en: "Unique Rectangle Type 3",
    level: "상급",
    summary: "유일 사각형의 두 칸은 {A, B}이고, 나머지 인접한 두 칸에 추가 후보들이 들어 있을 때, 치명적 패턴을 막으려면 그 추가 후보들 중 최소 하나가 선택되어야 합니다. 즉 두 칸의 추가 후보들이 하나의 '가상 셀'처럼 작동하여 같은 영역의 다른 칸과 네이키드 부분집합(페어/트리플)을 형성합니다.",
    steps: [
      "사각형에서 {A, B} 두 칸과 추가 후보를 가진 인접 두 칸을 찾습니다.",
      "인접 두 칸에서 A, B를 뺀 나머지 후보들을 합쳐 하나의 가상 칸으로 봅니다.",
      "같은 행·열·박스의 다른 칸과 합쳐 네이키드 페어/트리플을 이루면 나머지 칸에서 그 후보들을 제거합니다."
    ]
  },
  {
    id: "ur_type4",
    category: "uniqueness",
    name: "유일 사각형 Type 4",
    en: "Unique Rectangle Type 4",
    level: "상급",
    summary: "유일 사각형의 두 칸은 {A, B}이고, 나머지 인접한 두 칸이 속한 행·열·박스에서 숫자 A가 오직 그 두 칸에만 존재(강한 링크)한다면, 그 두 칸 중 하나에는 무조건 A가 들어갑니다. 만약 다른 쪽에 B가 들어가면 치명적 패턴이 완성되므로, 그 두 칸에서 B를 모두 제거합니다.",
    steps: [
      "사각형에서 순수 {A, B} 두 칸과 추가 후보가 있는 인접 두 칸을 확인합니다.",
      "추가 후보가 있는 두 칸의 공통 영역에서 A(또는 B)가 다른 칸에는 전혀 없는 강한 링크인지 봅니다.",
      "강한 링크를 이룬 숫자의 반대편 쌍 숫자(B 또는 A)를 그 두 칸에서 제거합니다."
    ]
  },
  {
    id: "ur_type5",
    category: "uniqueness",
    name: "유일 사각형 Type 5",
    en: "Unique Rectangle Type 5",
    level: "상급",
    summary: "유일 사각형에서 대각선 두 꼭짓점(또는 세 꼭짓점)이 동일한 단일 추가 후보 X를 포함한 {A, B, X}이고 나머지가 {A, B}일 때, 유일해를 보장하려면 {A, B, X} 칸들 중 최소 한 곳에는 반드시 X가 들어가야 합니다. 따라서 모든 {A, B, X} 칸을 동시에 바라보는 칸에서 X를 제거합니다.",
    steps: [
      "유일 사각형 네 칸 중 대각선 두 칸 또는 세 칸이 똑같이 {A, B, X}를 가지는지 확인합니다.",
      "나머지 꼭짓점이 순수 {A, B}인지 점검합니다.",
      "X를 가진 모든 사각형 꼭짓점을 동시에 볼 수 있는 외부 칸에서 X를 제거합니다."
    ]
  },
  {
    id: "ur_type6",
    category: "uniqueness",
    name: "유일 사각형 Type 6",
    en: "Unique Rectangle Type 6",
    level: "마스터",
    summary: "대각선 두 칸이 순수 {A, B}이고 다른 대각선 두 칸이 {A, B, ...}일 때, 사각형의 두 행과 두 열 모두에서 숫자 A가 사각형 네 칸 바깥에는 전혀 나타나지 않는다면(X-윙 형태), 추가 후보가 있는 대각선 칸에 A를 넣는 순간 치명적 패턴이 강제됩니다. 따라서 그 두 대각선 칸에서 A를 제거합니다.",
    steps: [
      "순수 {A, B} 두 칸이 서로 대각선에 놓인 유일 사각형을 찾습니다.",
      "두 행과 두 열에서 A(또는 B)가 사각형 외부에 없는지 확인합니다.",
      "추가 후보가 있는 두 대각선 칸에서 해당 숫자 A(또는 B)를 제거합니다."
    ]
  },
  {
    id: "avoidable_rect",
    category: "uniqueness",
    name: "회피 사각형",
    en: "Avoidable Rectangle",
    level: "상급",
    summary: "초기 주어진 숫자(Given)가 전혀 없는 네 꼭짓점이 두 박스에 걸쳐 직사각형을 이룰 때, 이미 풀이 과정에서 채운 세 칸이 A, B, B 형태라면 아직 빈 네 번째 칸에는 절대 A가 들어갈 수 없습니다(들어가면 초기 힌트를 어기지 않고 A↔B 교환이 가능해 해가 2개가 됨).",
    steps: [
      "초기 문제 숫자가 아닌, 풀이 도중 채워진(초록색) 칸들이 이루는 2박스 사각형을 살핍니다.",
      "네 꼭짓점 모두 초기 힌트가 아니며, 세 칸이 이미 대칭 숫자 쌍으로 채워졌는지 확인합니다.",
      "남은 한 빈 칸에서 치명적 교환 쌍을 완성시키는 후보 숫자를 제거합니다."
    ]
  },
  {
    id: "hidden_rect",
    category: "uniqueness",
    name: "숨은 사각형",
    en: "Hidden Unique Rectangle",
    level: "마스터",
    summary: "네 칸 중 단 한 칸만 순수 {A, B}이고 나머지 세 칸에 모두 추가 후보가 있더라도 유일성을 쓸 수 있습니다! 순수 {A, B} 칸의 정반대 대각선 칸을 기준으로, 그 행과 열에서 숫자 B가 사각형 내부에만 제한(강한 링크)되어 있다면 반대 대각선 칸이 A가 될 때 치명적 패턴이 강제되므로 A를 제거합니다.",
    steps: [
      "최소 한 꼭짓점이 순수 {A, B}이고 네 칸 모두 {A, B}를 포함하는 2박스 사각형을 찾습니다.",
      "순수 {A, B} 칸의 대각선 맞은편 칸이 속한 행과 열에서 B가 사각형 안에만 있는지 확인합니다.",
      "그 대각선 맞은편 칸에서 후보 A를 제거합니다."
    ]
  },
  {
    id: "bug_plus_1",
    category: "uniqueness",
    name: "BUG+1",
    en: "Bivalue Universal Grave + 1",
    level: "상급",
    summary: "남은 모든 빈 칸이 후보를 2개씩만 가지는데 단 한 칸만 후보 3개 {A, B, C}를 가진 국면입니다! 모든 빈 칸이 이중 후보(BUG)가 되면 해가 없거나 여러 개가 되므로, 유일한 3후보 칸에서 같은 행·열·박스에 3번씩 등장하는 숫자가 반드시 정답이 됩니다(나머지 두 후보 제거).",
    steps: [
      "반대편 끝판 국면에서 후보가 3개인 유일한 빈 칸 하나를 찾고, 다른 모든 빈 칸이 후보 2개인지 확인합니다.",
      "그 3후보 칸이 속한 행(또는 열)에서 세 후보 중 3번 등장하는 숫자를 찾습니다.",
      "그 숫자가 정답이므로 같은 칸의 나머지 두 후보를 제거합니다."
    ]
  },

  // 7. 색칠
  {
    id: "simple_coloring",
    category: "coloring",
    name: "심플 컬러링",
    en: "Simple Coloring",
    level: "상급",
    summary: "단일 숫자 X의 강한 링크(한 영역에 후보 2개)들을 따라가며 파란색과 초록색 두 색깔로 번갈아 칠합니다. 두 색 중 한쪽은 반드시 모두 참이고 다른 쪽은 모두 거짓이므로, ① 두 색깔을 동시에 바라보는 외부 칸(색 함정)이나 ② 같은 색끼리 부딪히는 색(색 충돌)의 X를 모두 제거합니다.",
    steps: [
      "특정 숫자 X를 골라 강한 링크로 연결된 후보들을 두 가지 색으로 번갈아 칠합니다.",
      "색칠되지 않은 X 후보 중 파란색 칸과 초록색 칸을 동시에 바라보는 칸이 있는지 확인합니다.",
      "또는 같은 색으로 칠해진 두 칸이 같은 행·열·박스에 있다면 그 색 전체에서 X를 제거합니다."
    ]
  },
  {
    id: "medusa_3d",
    category: "coloring",
    name: "3D Medusa",
    en: "3D Medusa Coloring",
    level: "마스터",
    summary: "심플 컬러링을 여러 숫자로 입체(3D) 확장한 색칠 기법입니다. 같은 영역 내 동일 숫자의 강한 링크뿐 아니라 '이중 후보 칸 내부의 두 숫자 간 강한 링크'까지 연결해 두 색으로 칠합니다. 한 칸에 두 색이 들어오거나, 두 색의 영향이 겹치는 모든 후보를 한 번에 제거할 수 있습니다.",
    steps: [
      "이중 후보 칸({A, B})과 영역 내 양자택일 강한 링크를 따라 후보들을 두 색으로 번갈아 칠합니다.",
      "두 색이 모두 칠해진 칸의 나머지 무색 후보, 혹은 같은 숫자의 두 색을 모두 보는 무색 후보를 찾습니다.",
      "한 칸 안의 색과 외부 같은 숫자의 반대 색을 동시에 보는 후보도 제거 대상입니다."
    ]
  },

  // 8. 체인
  {
    id: "x_chain",
    category: "chains",
    name: "X-Chain",
    en: "X-Chain (Turbot Chain)",
    level: "상급",
    summary: "단일 숫자 X에 대해 강한 링크(실선)와 약한 링크(점선)를 번갈아 길게 연결한 교대 추론 체인입니다. 강한 링크로 시작해 강한 링크로 끝나면 양 끝점 중 최소 한 곳에는 반드시 X가 들어가므로, 양 끝점을 동시에 바라보는 모든 칸에서 X를 제거합니다.",
    steps: [
      "숫자 X의 강한 링크(후보 2개 영역)들을 찾습니다.",
      "'강 - 약 - 강 - 약 - 강' 순서로 홀수 개의 강한 링크 체인을 잇습니다.",
      "체인 시작점과 끝점을 동시에 바라보는 칸에서 후보 X를 제거합니다."
    ]
  },
  {
    id: "xy_chain",
    category: "chains",
    name: "XY-Chain",
    en: "XY-Chain",
    level: "마스터",
    summary: "후보가 2개인 이중 후보 칸(Bivalue Cell)들만 도미노처럼 이어 붙인 체인입니다. {Z, A} → {A, B} → {B, C} → {C, Z}처럼 사슬을 이으면 시작 칸이 Z가 아닐 때 도미노 효과로 끝 칸이 반드시 Z가 됩니다. 따라서 시작 칸과 끝 칸을 동시에 바라보는 칸에서 Z를 제거합니다.",
    steps: [
      "공통 숫자 Z를 하나씩 포함한 이중 후보 칸들을 눈여겨봅니다.",
      "이중 후보 칸 내부(강한 링크)와 인접 칸의 같은 숫자(약한 링크)를 도미노처럼 4칸 이상 연결합니다.",
      "사슬 양 끝 칸을 동시에 바라보는 외부 칸에서 후보 Z를 제거합니다."
    ]
  },
  {
    id: "aic",
    category: "chains",
    name: "표준 체인 (AIC)",
    en: "Alternating Inference Chain",
    level: "마스터",
    summary: "여러 숫자와 여러 영역을 넘나들며 '칸 내부의 강한 링크(이중 후보)'와 '영역 내부의 강한 링크(양자택일 위치)'를 약한 링크로 자유롭게 교대 연결한 표준 논리 체인입니다. 같은 숫자 Z의 강한 링크 양 끝으로 닫히면 두 끝점을 모두 바라보는 칸에서 Z를 제거합니다.",
    steps: [
      "이중 후보 칸 내부 링크와 행·열·박스 내 양자택일 강한 링크를 모두 활용합니다.",
      "강한 링크로 시작하여 '강-약-강-약-강' 교대 규칙을 지키며 같은 숫자 Z로 끝나는 경로를 찾습니다.",
      "양 끝점 후보 Z를 동시에 바라보는 칸에서 Z를 제거합니다."
    ]
  },
  {
    id: "grouped_x_chain",
    category: "chains",
    name: "그룹 X-Chain",
    en: "Grouped X-Chain",
    level: "마스터",
    summary: "단일 숫자 X-Chain에서 박스와 행/열이 만나는 교차 구역의 후보 2~3개를 하나의 '그룹 노드'로 묶어 강한 링크와 약한 링크에 활용하는 기법입니다. 단일 칸만으로는 끊어지던 체인을 그룹 노드가 다리처럼 이어 주어 양 끝점 공통 영역의 X를 제거합니다.",
    steps: [
      "한 박스 내 같은 행/열에 나란히 놓인 X 후보 2~3개를 하나의 묶음(그룹)으로 취급합니다.",
      "이 그룹과 나머지 칸 사이의 강한/약한 링크를 포함해 교대 체인을 완성합니다.",
      "체인의 시작점과 끝점을 모두 바라보는 칸에서 X를 제거합니다."
    ]
  },
  {
    id: "grouped_aic",
    category: "chains",
    name: "그룹 AIC",
    en: "Grouped AIC",
    level: "극한",
    summary: "표준 교대 추론 체인(AIC)에 박스-라인 교차 구역의 '그룹 후보 노드'를 결합한 최상위 범용 체인 기법입니다. 여러 숫자 전환(이중 후보 셀)과 그룹 강한/약한 링크를 결합해 일반 AIC로는 닿지 않는 고급 후보 제거를 이끌어냅니다.",
    steps: [
      "이중 후보 셀의 숫자 전환 링크와 박스 교차 구역의 그룹 노드를 함께 탐색합니다.",
      "강한 링크와 약한 링크를 번갈아 연결해 동일 숫자 양 끝점을 만듭니다.",
      "양 끝 노드의 모든 셀을 동시에 바라보는 칸에서 해당 후보를 제거합니다."
    ]
  },
  {
    id: "nishio",
    category: "chains",
    name: "니시오 강제 체인",
    en: "Nishio Forcing Chain",
    level: "극한",
    summary: "특정 칸의 후보 X가 '참(정답)'이라고 가정한 뒤 연쇄적으로 강제되는 싱글(외톨이 후보)들을 따라갔을 때, 어떤 빈 칸의 후보가 모두 사라지거나 한 영역에 같은 숫자가 두 번 들어가는 모순이 발생하면 처음 가정한 후보 X가 거짓임을 증명하여 제거하는 귀류법 체인입니다.",
    steps: [
      "의심되는 후보 X 하나를 참이라고 가정해 봅니다.",
      "그로 인해 같은 영역/칸에서 즉시 결정되는 숫자들을 화살표로 따라갑니다.",
      "어느 칸에 들어갈 숫자가 없거나 충돌(모순)이 발생하면, 처음 가정했던 후보 X를 제거합니다."
    ]
  },

  // 9. ALS
  {
    id: "als_xz",
    category: "als",
    name: "ALS-XZ",
    en: "Singly-Linked ALS-XZ",
    level: "마스터",
    summary: "거의 잠긴 집합(ALS)이란 한 영역에서 N개의 칸이 N+1개의 후보를 가진 집합입니다. 두 ALS A와 B가 서로 모든 위치를 바라보는 '제한된 공통 후보(RCC) X'를 공유하면 두 ALS가 동시에 X를 가질 수 없으므로, 한쪽은 잠긴 집합이 되어 또 다른 공통 후보 Z가 최소 한쪽 ALS에 강제됩니다. 두 ALS의 모든 Z를 바라보는 칸에서 Z를 제거합니다.",
    steps: [
      "각각 N칸에 N+1개 후보를 가진 두 ALS(파란색 묶음, 노란색 묶음)를 찾습니다.",
      "두 ALS의 모든 X가 서로 같은 영역에 있어 동시에 참이 될 수 없는 제한 공통 숫자(X)를 확인합니다.",
      "두 ALS에 공통으로 들어 있는 다른 숫자 Z를 모두 바라보는 외부 칸에서 Z를 제거합니다."
    ]
  },
  {
    id: "doubly_linked_als_xz",
    category: "als",
    name: "이중 연결 ALS-XZ",
    en: "Doubly-Linked ALS-XZ",
    level: "극한",
    summary: "두 ALS A와 B가 제한된 공통 후보(RCC)를 무려 2개(X1, X2)나 공유하는 강력한 잠금 구조입니다! 한쪽 ALS는 X1만, 다른 쪽 ALS는 X2만 가져가며 두 집합 모두 완벽한 잠긴 집합처럼 작동하므로, 각 ALS 내부의 나머지 모든 숫자를 해당 영역의 외부 칸들에서 대량 제거할 수 있습니다.",
    steps: [
      "두 ALS 사이에 서로 완전히 바라보는 제한 공통 후보가 2종류(X1, X2) 있는지 확인합니다.",
      "그렇다면 X1, X2를 제외한 A의 후보들은 A에 잠기고, B의 후보들은 B에 잠깁니다.",
      "각 ALS의 모든 해당 후보를 바라보는 외부 칸에서 후보들을 제거합니다."
    ]
  },
  {
    id: "als_xy_wing",
    category: "als",
    name: "ALS-XY-Wing",
    en: "ALS-XY-Wing",
    level: "극한",
    summary: "XY-윙의 세 칸을 세 개의 ALS(C, A, B)로 확장한 기법입니다. 중심 ALS C가 날개 ALS A와는 제한 공통 후보 X로, 날개 ALS B와는 제한 공통 후보 Y(X≠Y)로 연결되어 있으면, C는 X와 Y를 동시에 잃을 수 없으므로 날개 A 또는 B 중 최소 한 곳에는 공통 후보 Z가 반드시 들어갑니다.",
    steps: [
      "중심 ALS(파란색)와 두 날개 ALS(노란색) 총 3개의 서로 겹치지 않는 ALS를 찾습니다.",
      "중심-날개1 사이의 RCC X, 중심-날개2 사이의 RCC Y(서로 다른 숫자)를 확인합니다.",
      "두 날개 ALS가 공유하는 후보 Z를 모두 바라보는 외부 칸에서 Z를 제거합니다."
    ]
  },
  {
    id: "sue_de_coq",
    category: "als",
    name: "Sue de Coq",
    en: "Sue de Coq (Two-Sector Disjoint Subsets)",
    level: "극한",
    summary: "박스와 행(또는 열)이 만나는 교차 칸들(초록색)의 후보들을 같은 행 외부의 보조 셀(파란색)과 같은 박스 외부의 보조 셀(노란색) 두 갈래의 서로소 후보 집합으로 완벽히 분할하여 잠그는 예술적인 기법입니다(|교차+행보조+박스보조 칸 수| = |전체 후보 수|). 행 쪽 숫자는 행의 나머지 칸에서, 박스 쪽 숫자는 박스의 나머지 칸에서 모두 제거합니다!",
    steps: [
      "박스-라인 교차 구역의 빈 칸 2~3개(후보 4~5개)를 살핍니다.",
      "교차 구역 밖 같은 라인의 칸(파란색)과 같은 박스의 칸(노란색)이 서로 겹치지 않는 후보를 가지며 전체 칸 수 = 전체 후보 수가 되는지 확인합니다.",
      "라인 계열 후보들은 라인 나머지 칸에서, 박스 계열 후보들은 박스 나머지 칸에서 제거합니다."
    ]
  },
  {
    id: "ape",
    category: "als",
    name: "정렬 쌍 배제(APE)",
    en: "Aligned Pair Exclusion",
    level: "극한",
    summary: "같은 박스 안의 두 빈 칸(파란색)에 들어갈 수 있는 후보 숫자 쌍 (d1, d2)의 모든 조합을 나열한 뒤, 두 칸을 동시에 바라보는 주변 이중 후보 칸들(노란색)과 똑같은 숫자 쌍을 만들어 빈 칸을 고갈시키는 불가능한 조합들을 소거합니다. 그 결과 특정 후보 X가 어떤 짝과도 조합될 수 없다면 그 칸에서 X를 제거합니다.",
    steps: [
      "박스 안의 두 대상 칸(파란색)과, 이 두 칸을 동시에 바라보는 주변 이중 후보 칸들(노란색)을 찾습니다.",
      "두 대상 칸이 주변 이중 후보 칸과 똑같은 두 숫자를 동시에 택하면 그 주변 칸이 비어버리므로 해당 조합을 배제합니다.",
      "가능한 모든 짝이 배제되어 설 자리가 없어진 후보 숫자를 대상 칸에서 제거합니다."
    ]
  }
];

for (const t of TECHNIQUES) {
  const coach = TECHNIQUE_COACHING[t.id];
  if (coach) {
    t.tool = coach.tool;
    t.tips = coach.tips;
    t.pitfall = coach.pitfall;
  }
}

export const TECH_MAP = Object.fromEntries(TECHNIQUES.map(t => [t.id, t]));

// Helper formatting functions for dynamic Korean explanations
function cellCoord(r, c) {
  return `R${r + 1}C${c + 1}`;
}

function houseLabel(h) {
  if (h.type === "row") return `${h.idx + 1}행`;
  if (h.type === "col") return `${h.idx + 1}열`;
  return `${h.idx + 1}번 박스`;
}

export function generateDynamicGuide(puzzle) {
  const tech = TECH_MAP[puzzle.techId];
  const focusStr = (puzzle.focusDigits && puzzle.focusDigits.length > 0)
    ? puzzle.focusDigits.slice().sort((a, b) => a - b).join(", ")
    : "";

  const redMarks = puzzle.candMarks.filter(m => m.color === "red");
  const patternCandMarks = puzzle.candMarks.filter(m => m.color !== "red");

  // Group red eliminations by cell or digit for clean Korean phrasing
  const elimByCell = new Map();
  for (const m of redMarks) {
    const key = cellCoord(m.r, m.c);
    if (!elimByCell.has(key)) elimByCell.set(key, []);
    elimByCell.get(key).push(m.d);
  }
  const elimParts = [];
  for (const [coord, ds] of elimByCell.entries()) {
    ds.sort((a, b) => a - b);
    elimParts.push(`${coord}의 후보 ${ds.join(", ")}`);
  }
  const elimSummary = elimParts.join("; ");

  // Pattern cells list
  const patCoords = [];
  const seenCell = new Set();
  for (const cm of puzzle.cellMarks) {
    const k = cellCoord(cm.r, cm.c);
    if (!seenCell.has(k)) { seenCell.add(k); patCoords.push(k); }
  }
  if (patCoords.length === 0) {
    for (const cm of patternCandMarks) {
      const k = cellCoord(cm.r, cm.c);
      if (!seenCell.has(k)) { seenCell.add(k); patCoords.push(k); }
    }
  }

  const houseStrs = puzzle.houses.map(houseLabel);

  const cellList = (list, max = 6) =>
    `${list.slice(0, max).join(", ")}${list.length > max ? ` 외 ${list.length - max}칸` : ""}`;

  // Hint 1: digit / area nudge (never reveals the technique name in blind mode)
  let hint1 = "";
  if (puzzle.focusDigits && puzzle.focusDigits.length === 1) {
    hint1 = `숫자 ${puzzle.focusDigits[0]}의 후보 배치를 살펴보세요.`;
  } else if (puzzle.focusDigits && puzzle.focusDigits.length > 1) {
    hint1 = `숫자 ${focusStr} 조합을 살펴보세요.`;
  } else {
    hint1 = "후보가 2~3개뿐인 칸부터 살펴보세요.";
  }

  // Hint 2: pattern location (cells/houses get shaded on the board at this stage)
  let hint2 = "";
  if (patCoords.length > 0) {
    hint2 = `패턴 칸: ${cellList(patCoords)}.`;
    if (houseStrs.length > 0) hint2 += ` 관련 영역: ${houseStrs.slice(0, 4).join(", ")}.`;
  } else {
    hint2 = "보드에 표시된 영역 안에서 찾아보세요.";
  }

  // Plain-Korean explanation & step-by-step walkthrough (shown on solve or 정답)
  const { reason, walkthrough } = buildEasyExplanation({
    puzzle,
    tech,
    focusStr,
    redMarks,
    patternCandMarks,
    patCoords,
    houseStrs,
    elimSummary,
    cellList
  });

  const elimList = redMarks.map(m => ({ r: m.r, c: m.c, d: m.d, coord: cellCoord(m.r, m.c) }));
  return { hint1, hint2, explanation: reason, walkthrough, elimSummary, elimList };
}

// Sino-Korean digit josa helpers (1일, 2이, 3삼, 4사, 5오, 6육, 7칠, 8팔, 9구)
function hasBatchimDigit(d) {
  return [1, 3, 6, 7, 8].includes(Number(d));
}
function eulReul(d) {
  return hasBatchimDigit(d) ? "을" : "를";
}
function iGa(d) {
  return hasBatchimDigit(d) ? "이" : "가";
}
function roEuro(d) {
  return [3, 6].includes(Number(d)) ? "으로" : "로";
}
function eunNeun(d) {
  return hasBatchimDigit(d) ? "은" : "는";
}

function nodesPhrase(nodes) {
  const coords = [...new Set(nodes.map(n => cellCoord(n.r, n.c)))];
  if (coords.length === 1) return coords[0];
  return `${coords.join("·")} 묶음`;
}

function sharedHouseLabel(nodesA, nodesB) {
  const all = [...nodesA, ...nodesB];
  const r0 = all[0].r;
  if (all.every(n => n.r === r0)) return `${r0 + 1}행`;
  const c0 = all[0].c;
  if (all.every(n => n.c === c0)) return `${c0 + 1}열`;
  const b0 = Math.floor(all[0].r / 3) * 3 + Math.floor(all[0].c / 3);
  if (all.every(n => Math.floor(n.r / 3) * 3 + Math.floor(n.c / 3) === b0)) {
    return `${b0 + 1}번 박스`;
  }
  return "같은 영역";
}

const ALT_CHAIN_IDS = new Set([
  "skyscraper",
  "two_string_kite",
  "crane",
  "empty_rectangle",
  "x_chain",
  "xy_chain",
  "aic",
  "grouped_x_chain",
  "grouped_aic"
]);

function buildEasyExplanation({
  puzzle,
  tech,
  focusStr,
  redMarks,
  patternCandMarks,
  patCoords,
  houseStrs,
  elimSummary,
  cellList
}) {
  const tid = puzzle.techId;
  const links = puzzle.links || [];
  const lastRedDigit = redMarks.length ? redMarks[redMarks.length - 1].d : 1;
  const elimObjJosa = eulReul(lastRedDigit);

  // 1. Alternating Chains & Short Chains (Strong -> Weak -> ... -> Strong)
  if (ALT_CHAIN_IDS.has(tid) && links.length > 0) {
    const start = links[0].from;
    const end = links[links.length - 1].to;
    const sD = start[0].d;
    const eD = end[0].d;
    const sPos = nodesPhrase(start);
    const ePos = nodesPhrase(end);

    const reason =
      `핵심은 '양자택일'입니다. ${sPos}에 ${sD}${iGa(sD)} 들어가거나, 만약 안 들어가면 연쇄 반응을 따라 ${ePos}에 ${eD}${iGa(eD)} 반드시 들어갑니다. 어느 쪽이 되든 두 끝자리의 영향권이 겹치는 ${elimSummary}${elimObjJosa} 지울 수 있습니다.`;

    const walkthrough = [
      `만약 시작점인 ${sPos}에 ${sD}${iGa(sD)} 들어간다면, 같은 줄·박스에 있는 ${elimSummary}${eunNeun(lastRedDigit)} 바로 탈락합니다.`,
      `반대로 ${sPos}에 ${sD}${iGa(sD)} 안 들어간다고 가정해 화살표를 따라가 봅니다.`
    ];

    for (const lk of links) {
      const f = lk.from;
      const t = lk.to;
      const sameSingleCell =
        f.length === 1 && t.length === 1 && f[0].r === t[0].r && f[0].c === t[0].c;
      if (lk.strong) {
        if (sameSingleCell) {
          walkthrough.push(
            `[실선] ${cellCoord(t[0].r, t[0].c)} 칸에는 후보가 둘뿐이므로 남은 숫자 ${t[0].d}${iGa(t[0].d)} 확정됩니다.`
          );
        } else {
          walkthrough.push(
            `[실선] ${sharedHouseLabel(f, t)}에서 숫자 ${t[0].d}${iGa(t[0].d)} 들어갈 수 있는 남은 자리는 ${nodesPhrase(t)}뿐이므로 여기에 ${t[0].d}${iGa(t[0].d)} 꼭 들어갑니다.`
          );
        }
      } else {
        if (sameSingleCell) {
          walkthrough.push(
            `[점선] 한 칸에는 숫자 하나만 들어가므로 ${cellCoord(t[0].r, t[0].c)}의 후보 ${t[0].d}${eulReul(t[0].d)} 지웁니다.`
          );
        } else {
          walkthrough.push(
            `[점선] 같은 ${sharedHouseLabel(f, t)}에 있는 ${nodesPhrase(t)}에는 숫자 ${t[0].d}${iGa(t[0].d)} 들어갈 수 없습니다.`
          );
        }
      }
    }

    walkthrough.push(
      `결론: 시작점(${sPos}=${sD})이 맞든 끝점(${ePos}=${eD})이 맞든, 어느 경우에도 ${elimSummary}에는 들어갈 수 없으므로 제거합니다.`
    );
    return { reason, walkthrough };
  }

  // 2. XY-Wing
  if (tid === "xy_wing") {
    const pivot = puzzle.cellMarks.find(m => m.color === "blue");
    const wings = puzzle.cellMarks.filter(m => m.color === "amber");
    const greenCand = patternCandMarks.find(m => m.color === "green");
    const zD = greenCand ? greenCand.d : lastRedDigit;
    const pCoord = pivot ? cellCoord(pivot.r, pivot.c) : patCoords[0];
    const wCoords = wings.map(w => cellCoord(w.r, w.c));
    const reason =
      `파란 축 칸(${pCoord})에 들어갈 두 후보 중 어느 쪽을 골라도, 노란 날개 두 칸(${wCoords.join(", ")}) 중 한 곳에는 반드시 숫자 ${zD}${iGa(zD)} 들어갑니다. 따라서 두 날개를 동시에 보는 ${elimSummary}${elimObjJosa} 지웁니다.`;
    const walkthrough = [
      `파란 축 칸(${pCoord})은 후보가 딱 2개뿐입니다.`,
      `축 칸이 첫째 후보가 되면 날개 ${wCoords[0] || "한쪽"}에 ${zD}${iGa(zD)} 확정되고, 둘째 후보가 되면 다른 날개 ${wCoords[1] || "반대쪽"}에 ${zD}${iGa(zD)} 확정됩니다.`,
      `어느 경우든 두 날개 중 한 곳엔 무조건 ${zD}${iGa(zD)} 들어가므로, 두 날개와 모두 겹치는 ${elimSummary}${elimObjJosa} 제거합니다.`
    ];
    return { reason, walkthrough };
  }

  // 3. W-Wing
  if (tid === "w_wing") {
    const blues = puzzle.cellMarks.filter(m => m.color === "blue").map(m => cellCoord(m.r, m.c));
    const greenCand = patternCandMarks.find(m => m.color === "green");
    const blueCand = patternCandMarks.find(m => m.color === "blue");
    const zD = greenCand ? greenCand.d : lastRedDigit;
    const xD = blueCand ? blueCand.d : focusStr[0];
    const reason =
      `똑같은 두 후보를 가진 파란 두 칸(${blues.join(", ")}) 중 적어도 한 곳에는 반드시 ${zD}${iGa(zD)} 들어갑니다. 둘 다 ${xD}${iGa(xD)} 되면 가운데 연결된 줄·박스에서 ${xD}${iGa(xD)} 갈 자리가 완전히 사라지기 때문입니다.`;
    const walkthrough = [
      `파란 두 칸(${blues.join(", ")})은 똑같은 2개의 후보만 가지고 있습니다.`,
      `만약 두 칸 모두 ${zD}${iGa(zD)} 아니라면 두 칸 다 ${xD}${iGa(xD)} 되어야 하는데, 그러면 노란 연결 칸들의 ${xD} 자리가 모두 막혀 모순이 생깁니다.`,
      `따라서 파란 두 칸 중 최소 한 곳은 ${zD}이므로, 두 칸을 동시에 보는 ${elimSummary}${elimObjJosa} 제거합니다.`
    ];
    return { reason, walkthrough };
  }

  // 4. Coloring (Simple Coloring & 3D Medusa)
  if (tid === "simple_coloring" || tid === "medusa_3d") {
    const reason =
      `강한 연결(둘 중 하나는 무조건 정답)을 따라 후보들을 초록 팀과 파란 팀 두 갈래로 칠했습니다. 초록 팀 전체가 정답이거나 파란 팀 전체가 정답인데, 어느 팀이 정답이 되더라도 설 자리가 없는 ${elimSummary}${elimObjJosa} 지웁니다.`;
    const walkthrough = [
      `실선으로 연결된 두 후보는 '한쪽이 아니면 다른 쪽이 무조건 맞는' 50:50 관계입니다.`,
      `이를 번갈아 초록색과 파란색 두 팀으로 나누면, 두 팀 중 한 팀은 통째로 정답이 됩니다.`,
      `빨간 후보(${elimSummary})는 초록 팀과 파란 팀 양쪽 모두와 충돌하거나 모순을 일으키므로 지울 수 있습니다.`
    ];
    return { reason, walkthrough };
  }

  // 5. Nishio Forcing Chain
  if (tid === "nishio" && redMarks.length > 0) {
    const first = redMarks[0];
    const fCoord = cellCoord(first.r, first.c);
    const reason =
      `${fCoord} 칸에 숫자 ${first.d}${eulReul(first.d)} 넣어 보면 연쇄 확정 끝에 들어갈 숫자가 하나도 남지 않는 막힌 칸이 생깁니다. 즉 애초의 가정이 틀렸으므로 ${elimSummary}${elimObjJosa} 지웁니다.`;
    const walkthrough = [
      `가정: ${fCoord}에 ${first.d}${eulReul(first.d)} 넣는다고 해 봅니다.`,
      ...links.slice(0, 5).map(lk =>
        `그러면 ${cellCoord(lk.from[0].r, lk.from[0].c)}=${lk.from[0].d} 때문에 ${cellCoord(lk.to[0].r, lk.to[0].c)}=${lk.to[0].d}${roEuro(lk.to[0].d)} 강제됩니다.`
      ),
      `이렇게 채우면 보라색으로 표시된 칸에 넣을 수 있는 후보가 모두 사라져 모순이 발생하므로, 처음 가정했던 ${elimSummary}${elimObjJosa} 제거합니다.`
    ];
    return { reason, walkthrough };
  }

  // 6. BUG+1 & Avoidable Rectangle
  if (tid === "bug_plus_1") {
    const greenMark = patternCandMarks.find(m => m.color === "green");
    const d = greenMark ? greenMark.d : focusStr;
    const reason = `${patCoords[0]} 한 칸만 후보가 3개이고 나머지 빈 칸은 전부 후보가 2개뿐입니다. 스도쿠의 정답이 유일하려면 ${patCoords[0]} 칸은 숫자 ${d}${roEuro(d)} 정해져야 하므로 그 칸의 다른 후보(${elimSummary})${elimObjJosa} 지웁니다.`;
    return {
      reason,
      walkthrough: [
        `보드 전체의 빈 칸이 모두 후보 2개짜리인데, 오직 ${patCoords[0]}만 후보가 3개입니다.`,
        `만약 ${patCoords[0]}에서도 숫자 ${d}${iGa(d)} 지워져 모든 칸이 2후보가 되면 정답이 2개 이상이 되는 모순(BUG)에 빠집니다.`,
        `따라서 ${patCoords[0]}에는 반드시 ${d}${iGa(d)} 들어가야 하므로 나머지 후보(${elimSummary})${elimObjJosa} 제거합니다.`
      ]
    };
  }

  if (tid === "avoidable_rect") {
    const reason = `처음 주어진 숫자가 아닌 네 꼭짓점(${patCoords.join(", ")}) 중 세 칸이 이미 채워져 있습니다. 네 번째 칸마저 직사각형 대칭 숫자가 들어가면 두 숫자를 서로 맞바꿔도 성립해 정답이 2개가 되므로, ${elimSummary}${elimObjJosa} 지웁니다.`;
    return {
      reason,
      walkthrough: [
        `${patCoords.join(", ")} 네 칸은 모두 초기 힌트가 아니라 풀이 도중 채운 칸들이며 두 박스에 걸쳐 직사각형을 이룹니다.`,
        `남은 한 칸에 빨간 후보를 넣으면 네 꼭짓점 숫자를 맞바꿔도 스도쿠 규칙이 그대로 성립해 복수 정답이 됩니다.`,
        `올바른 스도쿠는 정답이 하나뿐이므로 ${elimSummary}${elimObjJosa} 제거합니다.`
      ]
    };
  }

  const candsOf = (r, c) => {
    const m = puzzle.cands[r * 9 + c] || 0;
    const ds = [];
    for (let d = 1; d <= 9; d++) {
      if (m & (1 << (d - 1))) ds.push(d);
    }
    return ds;
  };
  const cellWithSet = (r, c) => `${cellCoord(r, c)}{${candsOf(r, c).join(",")}}`;

  // 7. Box-Line Reduction (Claiming)
  if (tid === "box_line") {
    const lineH = (puzzle.houses || []).find(h => h.type !== "box");
    const boxH = (puzzle.houses || []).find(h => h.type === "box");
    const lStr = lineH ? houseLabel(lineH) : houseStrs[0] || "기준 줄";
    const bStr = boxH ? houseLabel(boxH) : houseStrs[1] || "해당 박스";
    const d = (puzzle.focusDigits && puzzle.focusDigits[0]) || lastRedDigit;
    return {
      reason: `${lStr}에서 숫자 ${d}${iGa(d)} 들어갈 수 있는 자리는 교차 칸인 ${patCoords.join(", ")}뿐이며 모두 ${bStr} 안에 모여 있습니다. 따라서 같은 ${bStr}의 다른 줄에 있는 ${elimSummary}${elimObjJosa} 제거합니다.`,
      walkthrough: [
        `${lStr} 전체를 살펴보면 후보 ${d}${iGa(d)} 오직 ${patCoords.join(", ")}에만 남아 있습니다.`,
        `이 교차 칸들은 모두 ${bStr} 내부에 속하므로, ${lStr}의 ${d} 정답이 어디에 놓이든 ${bStr}의 ${d} 자리를 차지하게 됩니다.`,
        `결론: 같은 ${bStr}의 다른 줄에 있는 ${elimSummary}${elimObjJosa} 모두 지웁니다.`
      ]
    };
  }

  // 8. Naked Subsets (Pair / Triple / Quad)
  if (tid === "naked_pair" || tid === "naked_triple" || tid === "naked_quad") {
    const hStr = houseStrs[0] || "같은 영역";
    const n = patCoords.length;
    const detailStr = (puzzle.cellMarks || []).map(m => cellWithSet(m.r, m.c)).join(", ");
    return {
      reason: `${hStr} 안의 ${n}칸(${detailStr})에 들어 있는 후보들을 모두 합쳐도 {${focusStr}} 딱 ${n}종류뿐입니다. 이 숫자들은 해당 ${n}칸에 완전히 잠기므로, 같은 ${hStr}의 다른 칸에서 ${elimSummary}${elimObjJosa} 제거합니다.`,
      walkthrough: [
        `${hStr}에서 선택된 ${n}칸(${detailStr})의 후보 구성을 확인합니다.`,
        `${n}개의 빈 칸에 후보 종류도 정확히 {${focusStr}} ${n}개뿐이므로, 한 칸에 하나씩 남김없이 배정됩니다.`,
        `결론: 같은 ${hStr}의 나머지 빈 칸에는 {${focusStr}} 중 어느 숫자도 들어갈 수 없으므로 ${elimSummary}${elimObjJosa} 지웁니다.`
      ]
    };
  }

  // 9. Hidden Subsets (Pair / Triple / Quad)
  if (tid === "hidden_pair" || tid === "hidden_triple" || tid === "hidden_quad") {
    const hStr = houseStrs[0] || "같은 영역";
    const n = patCoords.length;
    const detailStr = (puzzle.cellMarks || []).map(m => cellWithSet(m.r, m.c)).join(", ");
    return {
      reason: `${hStr} 전체에서 숫자 {${focusStr}}가 후보로 나타나는 칸은 오직 ${patCoords.join(", ")}(${n}칸)뿐입니다. 이 ${n}칸은 반드시 {${focusStr}}가 독점해야 하므로, 칸 내부의 다른 후보인 ${elimSummary}${elimObjJosa} 제거합니다.`,
      walkthrough: [
        `${hStr} 안에서 숫자 {${focusStr}}가 등장하는 위치를 모두 찾으면 ${detailStr} 딱 ${n}칸뿐입니다.`,
        `${n}종류의 숫자가 들어갈 수 있는 유일한 ${n}칸이므로, 이 칸들에는 다른 숫자가 끼어들 자리가 없습니다.`,
        `결론: ${patCoords.join(", ")} 칸 내부에 함께 적혀 있던 불필요한 후보(${elimSummary})${elimObjJosa} 모두 지웁니다.`
      ]
    };
  }

  // 10. Standard Fish (X-Wing / Swordfish / Jellyfish)
  if (tid === "x_wing" || tid === "swordfish" || tid === "jellyfish") {
    const bases = (puzzle.houses || []).filter(h => h.color === "green").map(houseLabel);
    const covers = (puzzle.houses || []).filter(h => h.color !== "green").map(houseLabel);
    const d = (puzzle.focusDigits && puzzle.focusDigits[0]) || lastRedDigit;
    return {
      reason: `베이스 줄(${bases.join(", ")})에서 숫자 ${d}의 후보 위치(${cellList(patCoords, 8)})가 모두 반대축 커버 줄(${covers.join(", ")}) 안에만 정렬되어 있습니다. 따라서 커버 줄의 나머지 칸에 있는 ${elimSummary}${elimObjJosa} 제거합니다.`,
      walkthrough: [
        `초록색 베이스 줄(${bases.join(", ")}) 각각에서 숫자 ${d}${iGa(d)} 들어갈 수 있는 칸은 ${cellList(patCoords, 8)}뿐입니다.`,
        `${bases.length}개의 베이스 줄에서 확정될 ${bases.length}개의 숫자 ${d}${iGa(d)} 정확히 ${covers.length}개의 커버 줄(${covers.join(", ")})을 하나씩 모두 차지합니다.`,
        `결론: 커버 줄(${covers.join(", ")})에 속한 패턴 바깥 칸의 ${elimSummary}${elimObjJosa} 모두 제거합니다.`
      ]
    };
  }

  // 11. Finned & Sashimi Fish
  if (tid === "finned_x_wing" || tid === "finned_swordfish" || tid === "sashimi_x_wing") {
    const bases = (puzzle.houses || []).filter(h => h.color === "green").map(houseLabel).join(", ");
    const covers = (puzzle.houses || []).filter(h => h.color !== "green").map(houseLabel).join(", ");
    const bodyCoords = (puzzle.cellMarks || []).filter(m => m.color === "green").map(m => cellCoord(m.r, m.c));
    const finCoords = (puzzle.cellMarks || []).filter(m => m.color === "amber").map(m => cellCoord(m.r, m.c));
    const d = (puzzle.focusDigits && puzzle.focusDigits[0]) || lastRedDigit;
    return {
      reason: `베이스 줄(${bases})의 피시 몸통(${cellList(bodyCoords, 6)})에 같은 박스의 노란 핀 후보(${finCoords.join(", ")})가 붙어 있습니다. 핀이 정답이든 기본 피시가 성립하든 핀 박스와 커버 줄(${covers})이 만나는 ${elimSummary}${elimObjJosa} 제거합니다.`,
      walkthrough: [
        `베이스 줄(${bases})에서 초록 피시 후보(${cellList(bodyCoords, 6)}) 외에 여분 핀 후보가 ${finCoords.join(", ")}(노란색)에 있습니다.`,
        `경우 1: 노란 핀(${finCoords.join(", ")})에 ${d}${iGa(d)} 들어가면, 같은 3×3 박스에 있는 ${elimSummary}${iGa(d)} 바로 탈락합니다.`,
        `경우 2: 핀에 ${d}${iGa(d)} 안 들어가면 기본 피시 구조가 완성되어 커버 줄(${covers})의 ${elimSummary}${iGa(d)} 탈락합니다. 어느 쪽이든 확실히 지울 수 있습니다.`
      ]
    };
  }

  // 12. XYZ-Wing, WXYZ-Wing, Bent Quad
  if (tid === "xyz_wing") {
    const pivot = (puzzle.cellMarks || []).find(m => m.color === "blue");
    const wings = (puzzle.cellMarks || []).filter(m => m.color === "amber");
    const greenCand = patternCandMarks.find(m => m.color === "green");
    const zD = greenCand ? greenCand.d : lastRedDigit;
    const pStr = pivot ? cellWithSet(pivot.r, pivot.c) : patCoords[0];
    const wStr = wings.map(w => cellWithSet(w.r, w.c)).join(", ");
    return {
      reason: `파란 피벗 칸 ${pStr}과 두 노란 날개 칸 ${wStr} 세 곳 중 최소 한 곳에는 반드시 숫자 ${zD}${iGa(zD)} 들어갑니다. 따라서 세 칸 모두를 동시에 바라보는 ${elimSummary}${elimObjJosa} 제거합니다.`,
      walkthrough: [
        `중심 피벗 ${pStr}이 같은 박스·줄의 두 날개 ${wStr}을 바라보며, 세 칸 모두 후보 ${zD}${eulReul(zD)} 가지고 있습니다.`,
        `피벗이 ${zD}이면 그대로 성립하고, 피벗이 나머지 두 숫자 중 무엇이 되더라도 두 날개 중 한 곳에 반드시 ${zD}${iGa(zD)} 확정됩니다.`,
        `결론: 피벗과 두 날개(세 칸 전부)의 공통 시야에 놓인 ${elimSummary}${elimObjJosa} 지웁니다.`
      ]
    };
  }

  if (tid === "wxyz_wing" || tid === "bent_quad") {
    const detailStr = (puzzle.cellMarks || []).map(m => cellWithSet(m.r, m.c)).join(", ");
    const greenCands = patternCandMarks.filter(m => m.color === "green");
    const zD = greenCands.length ? greenCands[0].d : lastRedDigit;
    const zCoords = [...new Set(greenCands.map(m => cellCoord(m.r, m.c)))].join(", ");
    return {
      reason: `네 칸(${detailStr})의 후보 합집합이 {${focusStr}} 딱 4종류이며, 그중 서로 떨어져 있는 비제한 숫자 ${zD}${iGa(zD)} ${zCoords} 중 최소 한 곳에 강제됩니다. 따라서 모든 ${zD} 위치를 동시에 보는 ${elimSummary}${elimObjJosa} 제거합니다.`,
      walkthrough: [
        `패턴을 이루는 4칸(${detailStr})에 적힌 후보들을 합치면 {${focusStr}} 4종류뿐입니다.`,
        `나머지 3종류 숫자는 같은 영역 안에서 서로 부딪혀 최대 3칸만 채울 수 있으므로, 비제한 숫자 ${zD}(초록색: ${zCoords}) 중 최소 하나는 반드시 참이 됩니다.`,
        `결론: 패턴 내 모든 ${zD} 칸(${zCoords})을 동시에 바라보는 ${elimSummary}${elimObjJosa} 지웁니다.`
      ]
    };
  }

  // 13. Uniqueness (UR Type 1..6 & Hidden Rectangle)
  if (tid === "ur_type1") {
    const pureCoords = (puzzle.cellMarks || []).filter(m => m.color === "blue").map(m => cellCoord(m.r, m.c));
    const target = (puzzle.cellMarks || []).find(m => m.color === "amber");
    const tCoord = target ? cellWithSet(target.r, target.c) : patCoords[patCoords.length - 1];
    return {
      reason: `두 박스에 걸친 직사각형 중 세 모서리(${pureCoords.join(", ")})가 이미 순수 {${focusStr}}만 가지고 있습니다. 남은 모서리 ${tCoord}마저 {${focusStr}} 중 하나가 되면 해가 2개가 되므로, ${elimSummary}${elimObjJosa} 제거합니다.`,
      walkthrough: [
        `${patCoords.join(", ")} 네 칸은 2개의 박스에 걸쳐 직사각형을 이루고, 세 칸(${pureCoords.join(", ")})은 후보가 {${focusStr}}뿐입니다.`,
        `만약 네 번째 칸(${target ? cellCoord(target.r, target.c) : ""})에도 {${focusStr}}가 들어가면 네 모서리의 두 숫자를 서로 맞바꿔도 규칙이 성립하는 치명적 패턴(복수 정답)이 됩니다.`,
        `결론: 유일해를 지키기 위해 네 번째 모서리에서 ${elimSummary}${elimObjJosa} 모두 지웁니다.`
      ]
    };
  }

  if (tid === "ur_type2" || tid === "ur_type5") {
    const greenCands = patternCandMarks.filter(m => m.color === "green");
    const xD = greenCands.length ? greenCands[0].d : lastRedDigit;
    const xCoords = [...new Set(greenCands.map(m => cellCoord(m.r, m.c)))].join(", ");
    const pairDigits = (puzzle.focusDigits || []).filter(d => d !== xD).join(", ");
    return {
      reason: `2박스 유일 사각형(${patCoords.join(", ")})의 치명적 쌍 {${pairDigits}}을 피하려면, 추가 후보 ${xD}가 붙은 모서리(${xCoords}) 중 최소 한 곳은 반드시 ${xD}${iGa(xD)} 되어야 합니다. 따라서 이 칸들을 모두 바라보는 ${elimSummary}${elimObjJosa} 제거합니다.`,
      walkthrough: [
        `사각형 네 모서리(${patCoords.join(", ")}) 모두 기본 후보 쌍 {${pairDigits}}을 공유하며, ${xCoords}에만 동일한 추가 후보 ${xD}(초록색)가 들어 있습니다.`,
        `만약 ${xCoords}에서 모두 ${xD}${iGa(xD)} 빠지면 네 칸 모두 순수 {${pairDigits}}만 남아 정답이 2개가 되는 모순에 빠집니다.`,
        `결론: ${xCoords} 중 최소 한 곳은 ${xD}이므로, 이 위치들을 동시에 바라보는 ${elimSummary}${elimObjJosa} 제거합니다.`
      ]
    };
  }

  if (tid === "ur_type3") {
    const urCells = (puzzle.cellMarks || []).filter(m => m.color === "blue").map(m => cellCoord(m.r, m.c));
    const allyCells = (puzzle.cellMarks || []).filter(m => m.color === "amber").map(m => cellWithSet(m.r, m.c));
    const extraDigits = [...new Set(patternCandMarks.filter(m => m.color === "green").map(m => m.d))].sort((a, b) => a - b);
    const hStr = houseStrs[0] || "같은 영역";
    return {
      reason: `유일 사각형(${urCells.join(", ")})의 치명적 쌍 {${focusStr}}을 막기 위해 추가 후보 {${extraDigits.join(", ")}} 중 최소 하나가 선택되어야 하며, 이것이 ${hStr}의 ${allyCells.join(", ")} 칸과 네이키드 부분집합을 이루어 ${elimSummary}${elimObjJosa} 제거합니다.`,
      walkthrough: [
        `사각형(${urCells.join(", ")})에서 기본 쌍 {${focusStr}}이 치명적 패턴을 이루지 않으려면, 초록색 추가 후보 {${extraDigits.join(", ")}} 중 최소 하나가 반드시 참이어야 합니다.`,
        `이 추가 후보 묶음을 하나의 '가상 칸'으로 보면, 같은 ${hStr}의 노란 보조 칸(${allyCells.join(", ")})과 합쳐 후보가 완전히 잠깁니다.`,
        `결론: 같은 ${hStr}의 나머지 외부 칸에서 ${elimSummary}${elimObjJosa} 모두 지웁니다.`
      ]
    };
  }

  if (tid === "ur_type4" || tid === "ur_type6" || tid === "hidden_rect") {
    const greenCands = patternCandMarks.filter(m => m.color === "green");
    const lockD = greenCands.length ? greenCands[0].d : (puzzle.focusDigits[0] || 1);
    const hStr = houseStrs.length ? houseStrs.join(", ") : "교차 행·열";
    return {
      reason: `2박스 사각형(${patCoords.join(", ")})과 ${hStr}에서 숫자 ${lockD}${iGa(lockD)} 사각형 내부에 강하게 묶여 있어, 대상 모서리에 ${lastRedDigit}${iGa(lastRedDigit)} 들어가는 순간 {${focusStr}} 치명적 패턴이 강제됩니다. 따라서 ${elimSummary}${elimObjJosa} 제거합니다.`,
      walkthrough: [
        `2박스에 걸친 사각형 네 모서리(${patCoords.join(", ")})가 모두 후보 쌍 {${focusStr}}을 포함하고 있습니다.`,
        `${hStr}을 확인하면 숫자 ${lockD}(초록색)가 사각형 바깥에는 갈 곳이 없어, 반대편 숫자 ${lastRedDigit}(빨간색)를 선택하는 순간 네 모서리가 {${focusStr}} 교대 배치로 고정됩니다.`,
        `결론: 복수 정답 모순을 막기 위해 ${elimSummary}${elimObjJosa} 제거합니다.`
      ]
    };
  }

  // 14. ALS Family (ALS-XZ, Doubly-Linked ALS-XZ, ALS-XY-Wing, Sue de Coq, APE)
  if (tid === "als_xz" || tid === "doubly_linked_als_xz") {
    const alsA = (puzzle.cellMarks || []).filter(m => m.color === "blue").map(m => cellWithSet(m.r, m.c)).join(", ");
    const alsB = (puzzle.cellMarks || []).filter(m => m.color === "amber").map(m => cellWithSet(m.r, m.c)).join(", ");
    const rccDigits = [...new Set(patternCandMarks.filter(m => m.color === "amber").map(m => m.d))].sort((a, b) => a - b);
    const zDigits = [...new Set(patternCandMarks.filter(m => m.color === "green").map(m => m.d))].sort((a, b) => a - b);
    return {
      reason: `파란 ALS 묶음(${alsA})과 노란 ALS 묶음(${alsB})이 제한 공통 후보 ${rccDigits.join(", ")}(노란 숫자)로 맞물려 있어 동시에 가져갈 수 없습니다. 그 결과 초록 후보(${zDigits.join(", ")})가 잠기므로 이를 모두 바라보는 ${elimSummary}${elimObjJosa} 제거합니다.`,
      walkthrough: [
        `파란 묶음(${alsA})과 노란 묶음(${alsB})은 각각 '칸 수보다 후보 종류가 딱 1개 더 많은' 거의 잠긴 집합(ALS)입니다.`,
        `두 묶음의 제한 공통 숫자 ${rccDigits.join(", ")}(노란색)는 서로 같은 영역에서 정면으로 바라보므로 두 묶음이 동시에 가질 수 없습니다.`,
        `결론: 최소 한쪽(이중 연결이면 양쪽 모두)이 잠긴 집합이 되어 초록색 후보(${zDigits.join(", ")})를 확정시키므로, 이를 모두 바라보는 외부 칸의 ${elimSummary}${elimObjJosa} 지웁니다.`
      ]
    };
  }

  if (tid === "als_xy_wing") {
    const stem = (puzzle.cellMarks || []).filter(m => m.color === "blue").map(m => cellWithSet(m.r, m.c)).join(", ");
    const wings = (puzzle.cellMarks || []).filter(m => m.color === "amber").map(m => cellWithSet(m.r, m.c)).join(", ");
    const zD = (patternCandMarks.find(m => m.color === "green") || {}).d || lastRedDigit;
    return {
      reason: `파란 중심 ALS(${stem})가 노란 날개 ALS들(${wings})과 서로 다른 제한 공통 후보로 연결되어 있어, 날개 ALS 중 최소 한 곳에는 반드시 초록 공통 후보 ${zD}${iGa(zD)} 들어갑니다. 따라서 모든 날개의 ${zD}를 바라보는 ${elimSummary}${elimObjJosa} 제거합니다.`,
      walkthrough: [
        `중심 ALS(${stem})는 '칸 수 + 1'개의 후보를 가지므로 연결된 두 제한 숫자를 동시에 잃을 수 없습니다.`,
        `따라서 두 날개 ALS(${wings}) 중 적어도 한쪽은 연결 숫자를 빼앗기고 잠긴 집합이 되어 초록 후보 ${zD}${eulReul(zD)} 반드시 포함하게 됩니다.`,
        `결론: 두 날개 ALS에 있는 모든 ${zD} 위치를 동시에 바라보는 ${elimSummary}${elimObjJosa} 지웁니다.`
      ]
    };
  }

  if (tid === "sue_de_coq") {
    const inter = (puzzle.cellMarks || []).filter(m => m.color === "green").map(m => cellWithSet(m.r, m.c)).join(", ");
    const lineAls = (puzzle.cellMarks || []).filter(m => m.color === "blue").map(m => cellWithSet(m.r, m.c)).join(", ");
    const boxAls = (puzzle.cellMarks || []).filter(m => m.color === "amber").map(m => cellWithSet(m.r, m.c)).join(", ");
    return {
      reason: `교차 칸(${inter})과 줄 보조 칸(${lineAls}), 박스 보조 칸(${boxAls}) 총 ${patCoords.length}칸에 후보 {${focusStr}} ${patCoords.length}종류가 빈틈없이 잠깁니다. 따라서 같은 줄과 박스의 나머지 칸에서 ${elimSummary}${elimObjJosa} 제거합니다.`,
      walkthrough: [
        `${houseStrs.join(" · ")} 교차 구역의 초록 칸(${inter})을 파란 줄 보조 칸(${lineAls}) 및 노란 박스 보조 칸(${boxAls})과 합쳐 봅니다.`,
        `전체 칸 수(${patCoords.length}칸)와 전체 후보 숫자 종류({${focusStr}})가 정확히 일치하고 파란 후보군과 노란 후보군이 서로 겹치지 않아 완벽한 잠금이 성립합니다.`,
        `결론: 파란 후보들은 같은 줄 외부에서, 노란 후보들은 같은 박스 외부에서 빠져나가므로 ${elimSummary}${elimObjJosa} 제거합니다.`
      ]
    };
  }

  if (tid === "ape") {
    const pairCells = (puzzle.cellMarks || []).filter(m => m.color === "blue").map(m => cellWithSet(m.r, m.c)).join(", ");
    const peerCells = (puzzle.cellMarks || []).filter(m => m.color === "amber").map(m => cellWithSet(m.r, m.c)).join(", ");
    return {
      reason: `파란 두 대상 칸(${pairCells})을 동시에 바라보는 주변 노란 2후보 칸들(${peerCells})과 부딪히는 숫자 조합을 모두 배제하면, ${elimSummary}${eunNeun(lastRedDigit)} 짝지을 수 있는 상대 숫자가 하나도 남지 않아 제거됩니다.`,
      walkthrough: [
        `파란 두 칸(${pairCells})과, 이 두 칸을 모두 바라보는 노란 2후보 칸들(${peerCells})의 후보 쌍을 대조합니다.`,
        `만약 ${elimSummary}${elimObjJosa} 참이라고 가정하면, 다른 파란 칸에 어떤 후보를 넣어도 노란 2후보 칸 중 한 곳의 두 숫자를 모두 고갈시켜 빈 칸 모순이 생깁니다.`,
        `결론: 어떤 숫자와도 양립할 수 없는 ${elimSummary}${elimObjJosa} 제거합니다.`
      ]
    };
  }

  // Fallback
  const wherePart = houseStrs.length > 0 ? `${houseStrs.join(", ")}에서 ` : "";
  const cellPart = patCoords.length > 0 ? `${cellList(patCoords, 8)} 칸이 ` : "";
  const digitPart = focusStr ? `숫자 ${focusStr}의 ` : "";
  const reason = `${wherePart}${cellPart}${digitPart}[${tech.name}] 패턴을 이루어 ${elimSummary}${elimObjJosa} 제거합니다.`;
  const walkthrough = [
    `패턴 칸(${cellList(patCoords, 6)})의 후보 구성을 확인합니다.`,
    `해당 논리 조건에 의해 패턴 외부(또는 대상 칸)의 ${elimSummary}에는 숫자가 들어갈 수 없어 제거합니다.`
  ];
  return { reason, walkthrough };
}
