import { createStore, readFields, session, writeFields } from "@/lib/storage";

/** 이디야 근로규정은 모든 계약서에 들어가고, 특약은 고른 항목만 들어가요. */

type Clause = {
  id: string;
  title: string;
  text: string;
  /** 점주가 채우는 칸. 적은 내용은 문장의 {detail} 자리에 들어가요. */
  detail?: { label: string; placeholder: string };
};
type ClauseGroup = { title: string; items: Clause[] };

/** 이디야에서 제공하는 근로규정 원문이에요. 필수라서 화면에서 뺄 수 없어요. 제목만 화면용으로 붙였으니 문장은 고치지 마세요. */
export const RULE_GROUPS: ClauseGroup[] = [
  {
    title: "근로계약의 종료 및 기타사항",
    items: [
      {
        id: "end-safety",
        title: "안전과 위생관리",
        text: "근로자는 작업장 내의 위험한 물품을 다룰 때에는 항시 안전에 유의하고, 매장 내 위생관리를 철저히 합니다.",
      },
      {
        id: "end-discipline",
        title: "징계사유",
        text: "복장규정을 위반하거나 근태관리를 태만히 하는 경우 등 불량한 업무태도는 해고 등의 징계사유가 될 수 있습니다.",
      },
      {
        id: "end-notice",
        title: "퇴직 30일 전 통보",
        text: `근로자가 개인사유로 퇴직하고자 할 경우 반드시 희망 퇴직일로부터 30일 이전까지 사용자에게 통보하여야 합니다.
근로자가 이를 위반하여 사업장에 피해가 발생할 경우, 사용자는 근로자에 대하여 민∙형사상 책임을 물을 수 있습니다.`,
      },
      {
        id: "end-payment",
        title: "퇴직할 때 임금과 퇴직금 정산",
        text: "근로계약 종료로 인한 임금, 퇴직금 등 금품청산은 퇴직일로부터 14일 이내로 합니다. 단, 퇴직자와 합의한 경우 또는 무단 퇴사 등으로 퇴직일자를 확정하기 어려운 경우에는 이를 돌아오는 급여지급일에 할 수 있습니다.",
      },
    ],
  },
  {
    title: "기본 복무규율",
    items: [
      {
        id: "health",
        title: "건강진단과 보건증 제출",
        text: "채용이 확정된 근로자(수습기간 포함)는 반드시 건강진단을 받고 그 결과서(보건증)를 사용자에게 제출하여야 합니다.",
      },
      {
        id: "schedule",
        title: "근무일과 근무시간 준수",
        text: "근로자는 본 근로계약에서 정한 본인의 소정근로일 및 소정근로시간을 위반하지 않도록 합니다.",
      },
      {
        id: "hygiene",
        title: "복장과 위생관리",
        text: `아래 각 항목에서와 같이 복장규정을 준수하고, 항시 위생관리를 철저히 해야 합니다.
가. 운영 시작부터 마감시까지, 정해진 절차와 방식에 따라 매대 내∙외부 정리 및 세척작업을 빠짐없이 이행합니다.
나. POS기기 이용 및 결재 등을 한 이후 음료제조시 필히 사전에 손 세척 및 소독을 하여야 합니다.
다. 매장 내에서는 휴게시간을 제외하고 반드시 근무복장을 착용하고, 외출시에는 사복으로 갈아입어야 합니다.
※ 근무복장 : 머리카락이 외부에 드러나지 않도록 위생모 착용
규정 유니폼 상의와 앞치마, 발목을 덮을 수 있는 어두운 색상의 긴 바지와 신발(슬리퍼 제외) 착용
근무시간 중 안경을 제외한 시계, 팔찌, 반지 등 모든 장신구 착용 기타 매니큐어 등 사용 금지
라. 베이커리류 및 원재료 등의 해동, 제조, 소분시 빠짐없이 유통기한 및 안전보관일을 확인하고 기입하여야 하고, 음료 제조에 사용되는 커피원두 및 파우더 등에 이물이 혼합되지 않도록 보관과 사용에 각별히 유의합니다.
마. 근로자는 위 항목에 적시한 사항 기타 관련 세부사항에 대하여 가맹본부의 위생 매뉴얼을 준수하여야 합니다.`,
      },
      {
        id: "safety",
        title: "화상 등 안전사고 주의",
        text: "근무 중에는 온수기, 포터필터 및 에스프레소머신과 스팀기 등 고열의 기구를 다루게 됩니다. 따라서 다른 무엇보다 근무 중에 화상 등의 재해를 입지 않도록 주의하고, 주변 근로자의 안전 또한 배려해 주시기 바랍니다.",
      },
      {
        id: "hazard",
        title: "위험 요소 알리기",
        text: "사업장 내에서 유해 또는 위험한 원재료, 시설물의 결함 등이 발견되는 경우 근로자는 즉시 사용자에게 알려야 합니다.",
      },
      {
        id: "service",
        title: "고객 응대",
        text: "내방 고객에게 친절하게 응대하고, 메뉴 주문시 추가 요청사항 확인 및 할인, 멤버십 적립 등을 빠짐없이 합니다.",
      },
      {
        id: "recipe",
        title: "가맹본부 레시피 준수",
        text: "이디야커피의 음료 및 베이커리류 등의 메뉴 제조시에는 반드시 가맹본부 매뉴얼 기준의 레시피에 따라야 합니다.",
      },
    ],
  },
  {
    title: "금지되는 행위",
    items: [
      {
        id: "harassment",
        title: "괴롭힘과 성희롱 금지",
        text: "동료 메이트 및 근로자들간 업무상 적정범위를 넘어 불쾌감을 유발하거나 업무환경을 악화시키는 괴롭힘 행위 및 모든 유형의 성희롱 행위 등을 엄격히 금지합니다.",
      },
      {
        id: "property",
        title: "매장 물품의 사적 사용 금지",
        text: "사용자의 영업재산에 해당하는 매장 내 기기 및 원재료 기타 비품 등을 사적인 용도로 사용해서는 안되며, 이는 해당 행위로 인한 개인 수익의 창출여부를 묻지 아니합니다.",
      },
      {
        id: "shift-pressure",
        title: "근무시간 변경 강요 금지",
        text: "각 근로자 개인의 근로시간은 급여와 직결되는 주요 근로조건으로, 자신의 직위 또는 직급 등을 이용하여 타인의 자율 의사에 반하는 근무시간 변경행위는 허용되지 않습니다.",
      },
    ],
  },
  {
    title: "계약 외의 사항",
    items: [
      {
        id: "others",
        title: "그 밖의 사항은 법령에 따름",
        text: "그 밖에 근로계약 및 본 서면의 적시규정 외의 사항은 해당 사업장의 상시근로자 수에 따라 적용되는 근로기준법의 관련 법령 등에서 정하는 바에 따릅니다.",
      },
    ],
  },
];

/** 기획서 4-5의 선택 항목. 문장은 배포 전에 노무사 검토가 필요해요. */
export const EXTRA_GROUPS: ClauseGroup[] = [
  {
    title: "근무",
    items: [
      {
        id: "change",
        title: "근무 일정 변경",
        text: "근무일과 근무시간은 사용자와 근로자가 서로 합의하여 변경할 수 있으며, 변경한 내용은 문자메시지나 서면으로 남깁니다. 변경된 일정이 계속되는 경우에는 근로계약서를 다시 작성하여 교부합니다.",
      },
      {
        id: "rotation",
        title: "교대근무",
        text: "근로자는 오픈, 미들, 마감으로 나누어 교대로 근무할 수 있습니다. 사용자는 근무표를 미리 알려 주고, 정해진 근무표를 바꿀 때에는 근로자의 동의를 받습니다.",
      },
      {
        id: "extra-work",
        title: "별도 근무",
        text: "재고조사, 교육, 행사 등으로 정해진 근무시간 외에 근무가 필요한 경우 사용자는 미리 근로자의 동의를 받고, 추가로 근무한 시간에 대한 임금을 지급합니다.",
      },
    ],
  },
  {
    title: "임금",
    items: [
      {
        id: "allowance",
        title: "별도 수당",
        text: "사용자는 근로자에게 다음의 수당을 지급합니다: {detail}",
        detail: {
          label: "어떤 수당을 얼마나 주나요?",
          placeholder: "예: 설과 추석에 각각 5만원",
        },
      },
    ],
  },
  {
    title: "복리후생",
    items: [
      {
        id: "food",
        title: "식사 제공",
        text: "사용자는 근무시간 중에 근로자에게 식사를 제공합니다.",
      },
      {
        id: "discount",
        title: "직원 할인",
        text: "사용자는 근로자에게 다음의 할인과 복지를 제공합니다: {detail}",
        detail: {
          label: "어떤 혜택을 주나요?",
          placeholder: "예: 근무일에 음료 한 잔 무료, 베이커리 30% 할인",
        },
      },
    ],
  },
  {
    title: "장비",
    items: [
      {
        id: "uniform",
        title: "유니폼과 비품 지급",
        text: "사용자는 근무에 필요한 다음의 물품을 무상으로 지급하고, 근로자는 퇴직할 때 이를 반납합니다: {detail}",
        detail: { label: "무엇을 지급하나요?", placeholder: "예: 유니폼 상의, 앞치마, 위생모" },
      },
    ],
  },
];

const EXTRAS = EXTRA_GROUPS.flatMap(({ items }) => items);

export const clauseText = ({ text }: Clause, detail = "") =>
  text.replace("{detail}", () => detail.trim() || "(직접 적어요)");

/* ── 특약 검사 ─────────────────────────────────────────────── */

export type Issue = {
  /** true 면 고치기 전에는 계약서에 넣을 수 없어요. */
  block: boolean;
  message: string;
};

const WAGE = "(임금|급여|월급|시급|일당)";
const NOT = "(않|없|안 |못|금지|포기|미지급|미적용|제외)";

/**
 * 상시근로자 5인 미만 사업장에도 적용되는 규정을 기준으로, 자주 쓰이는 표현만 찾아요.
 * 모든 위법 문구를 걸러내지는 못해요. hit 에 걸리고 except 에 걸리지 않은 문장만 알려줘요.
 */
const CHECKS: { hit: RegExp; except?: RegExp; block: boolean; message: string }[] = [
  {
    // 근로기준법 제20조
    hit: /벌금|위약금|범칙금|(배상|변상|물어).*(\d|[만천백]) ?원|(\d|[만천백]) ?원.*(배상|변상|물어)/,
    except: /(벌금|위약금|범칙금|배상|변상).*(않|없|금지)/,
    block: true,
    message: "벌금이나 배상 금액을 미리 정할 수 없어요. 금액을 빼고, 지켜야 할 내용만 적어 주세요.",
  },
  {
    // 근로기준법 제43조
    hit: new RegExp(
      `${WAGE}.*(공제|차감|삭감|깎|제하고|빼고)|((부족한|모자란) ?(금액|돈|현금|시재)|차액).*(채우|채워|채운|메꾸|메꿔|부담|물어)`,
    ),
    except: /보험|세금|소득세|법령|시간만큼|시간에 해당|않|금지/,
    block: true,
    message:
      "임금에서 임의로 돈을 뺄 수 없어요. 임금을 깎거나 부족한 돈을 채우게 하는 내용을 빼 주세요.",
  },
  {
    // 근로기준법 제43조
    hit: new RegExp(
      `${WAGE}.*(지급하지 않|주지 않|지급 안|안 [주준줌]|미지급|포기|없[다음습])|무급`,
    ),
    except: /가산|휴게|휴일|휴가|휴무|결근|시간만큼/,
    block: true,
    message:
      "일한 시간의 임금은 교육이나 수습 기간에도 지급해야 해요. 임금을 주지 않는 내용을 빼 주세요.",
  },
  {
    // 최저임금법 제6조
    hit: /최저임금.*(미만|이하|보다 (적|낮)|포기|미적용|적용하지 않)/,
    except: /(미만|이하|낮|적).*(않|없)/,
    block: true,
    message: "최저임금보다 적게 주기로 한 약속은 효력이 없어요. 이 내용을 빼 주세요.",
  },
  {
    hit: /수습.*(\d|감액|삭감)/,
    except: /수습.*(100 ?%|감액하지 않|삭감하지 않)/,
    block: false,
    message:
      "수습 기간에 최저임금보다 적게 주려면 1년 이상 계약이어야 하고, 3개월까지 10%만 줄일 수 있어요. 단순노무 업무는 줄일 수 없어요.",
  },
  {
    // 근로기준법 제55조
    hit: new RegExp(`주휴.*${NOT}`),
    except: /15시간 미만/,
    block: true,
    message: "주 15시간 이상 일하는 직원에게는 주휴수당을 지급해야 해요. 이 내용을 빼 주세요.",
  },
  {
    // 근로자퇴직급여 보장법
    hit: new RegExp(`(퇴직금|퇴직급여).*(${NOT}|포함)`),
    except: /1년 미만|15시간 미만/,
    block: true,
    message:
      "1년 이상, 주 15시간 이상 일한 직원에게는 퇴직금을 지급해야 해요. 미리 포기하게 하거나 임금에 포함할 수 없어요.",
  },
  {
    // 근로기준법 제7조
    hit: /(퇴사|퇴직|사직|그만두|그만둘).*(할 수 없|수 없|못|불가|금지|제한)/,
    block: true,
    message:
      "그만두지 못하게 할 수 없어요. “퇴사 30일 전에 알려 주세요”처럼 협조를 부탁하는 내용으로 바꿔 주세요.",
  },
  {
    hit: /(후임|대체 ?근무자|대타|대신 (일|근무)할).*(구하|구해|찾)/,
    block: false,
    message:
      "대신 일할 사람을 구하는 것은 사업주의 책임이에요. 직원의 의무로 정하지 않는 편이 안전해요.",
  },
  {
    // 근로기준법 제26조
    hit: /(즉시|바로|언제든|당일|예고 ?없이|통보 ?없이).*해고/,
    except: /해고.*(않|없|금지)/,
    block: false,
    message:
      "3개월 이상 일한 직원을 해고하려면 30일 전에 알리거나 30일분 이상의 통상임금을 지급해야 해요.",
  },
  {
    // 남녀고용평등법 제11조
    hit: /(결혼|혼인|임신|출산|육아).*(퇴사|퇴직|사직|해고|그만|종료|금지)/,
    except: /(퇴사|퇴직|사직|해고|종료).*(않|없|금지)/,
    block: true,
    message: "결혼, 임신, 출산을 이유로 그만두게 할 수 없어요. 이 내용을 빼 주세요.",
  },
  {
    hit: new RegExp(`(4대 ?보험|사대보험|고용보험|산재|국민연금|건강보험).*${NOT}|미가입`),
    except: /60시간 미만/,
    block: true,
    message: "사회보험 가입은 법에서 정해요. 가입하지 않기로 약속할 수 없으니 이 내용을 빼 주세요.",
  },
  {
    hit: /3\.3|프리랜서|개인사업자|사업소득/,
    block: true,
    message: "근로계약을 맺은 직원은 3.3% 프리랜서로 처리할 수 없어요. 이 내용을 빼 주세요.",
  },
  {
    // 근로기준법 제54조
    hit: new RegExp(`휴게.*(${NOT}|미제공)`),
    except: /4시간 미만|휴게.*(제외|무급)|근무(를|하지|시키지|를 시키지)/,
    block: true,
    message:
      "4시간 일하면 30분, 8시간 일하면 1시간 이상 쉬는 시간을 줘야 해요. 이 내용을 빼 주세요.",
  },
  {
    hit: /(노동청|노동부|노동위원회|민.{0,2}형사|이의를? ?제기|이의제기).*(않|못|없|금지|포기)/,
    block: true,
    message: "신고하거나 이의를 제기할 권리를 막을 수 없어요. 이 내용을 빼 주세요.",
  },
  {
    // 근로기준법 제22조
    hit: /(통장|신분증|여권).*(맡|보관)|강제 ?저축|(임금|급여|월급|시급).*(저축|적립)/,
    except: /사본/,
    block: true,
    message: "통장이나 신분증을 맡아 두거나 임금을 저축하게 할 수 없어요. 이 내용을 빼 주세요.",
  },
  {
    hit: /보증금|예치금|(배상|변상)/,
    except: /(보증금|예치금|배상|변상).*(않|없)|(배상|변상).*(\d|[만천백]) ?원/,
    block: false,
    message:
      "실제 손해가 생겨도 임금에서 바로 뺄 수 없고, 보증금을 미리 받는 것도 피하는 편이 안전해요.",
  },
];

/** 문장마다 따로 봐요. 막아야 하는 내용이 먼저 나와요. */
export function findIssues(text: string): Issue[] {
  const sentences = text.split(/\n|(?<!\d)\.|\.(?!\d)|[!?;]/);
  return CHECKS.filter(({ hit, except }) => sentences.some((s) => hit.test(s) && !except?.test(s)))
    .map(({ block, message }) => ({ block, message }))
    .sort((a, b) => Number(b.block) - Number(a.block));
}

/* ── 입력값 ────────────────────────────────────────────────── */

export type CustomClause = { id: number; title: string; body: string };
export type Options = {
  picked: string[];
  details: Record<string, string>;
  custom: CustomClause[];
};
export type OptionErrors = Record<string, string | undefined>;

export const EMPTY_OPTIONS: Options = { picked: [], details: {}, custom: [] };

export const detailId = (id: string) => `${id}-detail`;
export const titleId = ({ id }: CustomClause) => `clause-${id}-title`;
export const bodyId = ({ id }: CustomClause) => `clause-${id}-body`;

const BLOCKED = "이대로는 계약서에 넣을 수 없어요. 아래 안내를 보고 고쳐 주세요.";
const isBlocked = (text: string) => findIssues(text).some(({ block }) => block);

/** 화면에 보이는 순서대로 담아서, 첫 번째 오류로 바로 이동할 수 있어요. */
export function validateOptions({ picked, details, custom }: Options) {
  const e: OptionErrors = {};
  for (const { id, detail } of EXTRAS) {
    if (!detail || !picked.includes(id)) continue;
    const text = details[id]?.trim() ?? "";
    if (!text) e[detailId(id)] = "내용을 적어 주세요.";
    else if (isBlocked(text)) e[detailId(id)] = BLOCKED;
  }
  for (const clause of custom) {
    if (!clause.title.trim()) e[titleId(clause)] = "특약 제목을 적어 주세요.";
    else if (isBlocked(clause.title)) e[titleId(clause)] = BLOCKED;
    if (!clause.body.trim()) e[bodyId(clause)] = "특약 내용을 적어 주세요.";
    else if (isBlocked(clause.body)) e[bodyId(clause)] = BLOCKED;
  }
  return e;
}

/** 계약서에 들어가는 특약: 고른 특약이 먼저, 직접 쓴 특약이 그다음이에요. */
export const pickedClauses = ({ picked, details, custom }: Options) => [
  ...EXTRAS.filter(({ id }) => picked.includes(id)).map((clause) => ({
    key: clause.id,
    title: clause.title,
    text: clauseText(clause, details[clause.id]),
  })),
  ...custom.map((clause) => ({
    key: titleId(clause),
    title: clause.title.trim(),
    text: clause.body.trim(),
  })),
];

/* ── 저장 ──────────────────────────────────────────────────── */

const DRAFT_KEY = "employment-contract:options-draft";
const EXTRA_IDS = EXTRAS.map(({ id }) => id);

function parse(text: string | undefined): unknown {
  try {
    return JSON.parse(text ?? "null");
  } catch {
    return null;
  }
}

function load(): Options {
  const saved = readFields(session, DRAFT_KEY, ["picked", "details", "custom"]);
  const picked = parse(saved.picked);
  const details = parse(saved.details);
  const custom = parse(saved.custom);
  return {
    picked: Array.isArray(picked) ? EXTRA_IDS.filter((id) => picked.includes(id)) : [],
    details: Object.fromEntries(
      Object.entries(details && typeof details === "object" ? details : {}).filter(
        ([id, text]) => EXTRA_IDS.includes(id) && typeof text === "string",
      ),
    ),
    custom: (Array.isArray(custom) ? custom : [])
      .filter((c) => typeof c?.title === "string" && typeof c?.body === "string")
      .map(({ title, body }, i) => ({ id: i + 1, title, body })),
  };
}

const store = createStore<Options>(load);

export const getOptions = store.get;
export const subscribeOptions = store.subscribe;

function change(patch: Partial<Options>) {
  const value = { ...store.get(), ...patch };
  const { picked, details, custom } = value;
  writeFields(session, DRAFT_KEY, {
    picked: JSON.stringify(picked),
    details: JSON.stringify(details),
    custom: JSON.stringify(custom),
  });
  store.set(value);
}

export function toggleExtra(id: string) {
  const { picked } = store.get();
  change({ picked: picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id] });
}

export function changeDetail(id: string, text: string) {
  change({ details: { ...store.get().details, [id]: text } });
}

export function addClause() {
  const { custom } = store.get();
  const clause = { id: Math.max(0, ...custom.map(({ id }) => id)) + 1, title: "", body: "" };
  change({ custom: [...custom, clause] });
  return clause;
}

export function changeClause(id: number, patch: Partial<Pick<CustomClause, "title" | "body">>) {
  change({ custom: store.get().custom.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
}

export function removeClause(id: number) {
  change({ custom: store.get().custom.filter((c) => c.id !== id) });
}

export function moveClause(id: number, step: -1 | 1) {
  const custom = [...store.get().custom];
  const from = custom.findIndex((c) => c.id === id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= custom.length) return;
  [custom[from], custom[to]] = [custom[to], custom[from]];
  change({ custom });
}

export function resetOptions() {
  writeFields(session, DRAFT_KEY, null);
  store.set(EMPTY_OPTIONS);
}
