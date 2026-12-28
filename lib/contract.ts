import { createStore, readFields, session, writeFields } from "@/lib/storage";

/** 근로조건 (기획서 4-4). 상시근로자 5인 미만 사업장 기준이에요. */

/**
 * 최저임금과 사회보험료의 기준 연도. 이 연도의 계약서만 만들 수 있어요.
 * 해가 바뀌면 아래 최저 시급, 보험료율, 국민연금 하한과 상한을 확인하고 함께 바꿔요.
 */
export const RULE_YEAR = 2027;

/** 최저 시급(원) */
export const MINIMUM_WAGE = 10_700;

/**
 * 사회보험료 중 직원이 내는 비율.
 * 소수점 오차가 없도록 정수로 적어요: 국민연금 500 = 5%, 건강보험 3595 = 3.595%,
 * 장기요양 1390 = 건강보험료의 13.9%, 고용보험 9 = 0.9%. 산재보험은 사업주가 모두 내요.
 * 고용보험은 1.0%로 올리는 안이 있지만 아직 공포 전이에요 (2026-12-23 기준).
 */
const INSURANCE_RATES = { pension: 500, health: 3595, care: 1390, employment: 9 };

/** 식대 중 세금과 보험료를 매기지 않는 한도(원, 한 달) */
export const MEAL_LIMIT = 200_000;

/** 국민연금을 매기는 월급의 하한과 상한(원). 2027년 6월까지예요. 해마다 7월에 바뀌어요. */
const PENSION_LIMITS = { low: 410_000, high: 6_590_000 };

/** 이 시간 이상 일하면 유급 주휴일이 생겨요 (주 15시간) */
const WEEKLY_REST_MINUTES = 15 * 60;

/** 매장 근무 구분과 업무 예시 */
export const JOBS = [
  { name: "오픈", duties: "물류 정리 및 재고 정리" },
  { name: "미들", duties: "재고 관리 및 음료 제조" },
  { name: "마감", duties: "기계 청소 및 재고 파악" },
  { name: "매니저", duties: "매장 운영 및 직원 관리" },
] as const;

export const DAYS = [
  { id: "mon", name: "월" },
  { id: "tue", name: "화" },
  { id: "wed", name: "수" },
  { id: "thu", name: "목" },
  { id: "fri", name: "금" },
  { id: "sat", name: "토" },
  { id: "sun", name: "일" },
] as const;
export type Day = (typeof DAYS)[number]["id"];
/** 사회보험 적용 여부 (표준근로계약서와 같은 네 가지). 월급제만 골라요. */
export const INSURANCES = [
  { id: "employment", name: "고용보험" },
  { id: "accident", name: "산재보험" },
  { id: "pension", name: "국민연금" },
  { id: "health", name: "건강보험" },
] as const;
type InsuranceField = `${(typeof INSURANCES)[number]["id"]}Insurance`;

/** 출퇴근 시간을 적는 줄: 모든 요일 공통(all) 또는 요일 하나 */
export type Slot = "all" | Day;
type TimeField = `${Slot}${"Start" | "End" | "Break"}`;

type Terms = {
  job: string;
  /** 계약서 작성일이자 근무 시작일 */
  writtenOn: string;
  term: "" | "없음" | "있음";
  endsOn: string;
  /** 요일마다 시간이 다르면 "yes" */
  perDay: string;
  payType: "" | "시급" | "월급";
  /** 숫자만 (원) */
  amount: string;
  /** 월급제: 월급에 식대가 들어 있는지 */
  meal: "" | "있음" | "없음";
  /** 월급에 들어 있는 식대. 숫자만 (원) */
  mealPay: string;
  /** 시급제: 주휴수당을 주면 "yes" */
  restPay: string;
  payDay: string;
  payMethod: string;
  restDay: string;
  /** 월급제만 골라요. 시급제는 연차를 주지 않아요. */
  leave: string;
};
export type Contract = Terms & Record<`${Day}On` | TimeField | InsuranceField, string>;
export type ContractField = keyof Contract;
export type ContractErrors = Partial<Record<ContractField | "days" | "insurance", string>>;

const SLOTS: Slot[] = ["all", ...DAYS.map(({ id }) => id)];

export const EMPTY_CONTRACT: Contract = {
  job: "",
  writtenOn: "",
  term: "",
  endsOn: "",
  perDay: "",
  ...(Object.fromEntries(DAYS.map(({ id }) => [`${id}On`, ""])) as Record<`${Day}On`, string>),
  ...(Object.fromEntries(
    SLOTS.flatMap((slot) => [
      [`${slot}Start`, ""],
      [`${slot}End`, ""],
      [`${slot}Break`, "0"],
    ]),
  ) as Record<TimeField, string>),
  payType: "",
  amount: "",
  meal: "",
  mealPay: "",
  restPay: "",
  payDay: "",
  // 대부분 계좌로 줘서 미리 골라 둬요. 바꿀 수 있어요.
  payMethod: "계좌이체",
  restDay: "",
  leave: "",
  employmentInsurance: "",
  accidentInsurance: "",
  pensionInsurance: "",
  healthInsurance: "",
};

/** 오류가 있을 때 이동하는 순서 (화면 순서와 같아요) */
const FIELDS = Object.keys(EMPTY_CONTRACT) as ContractField[];
export const CONTRACT_ORDER = [...FIELDS.slice(0, 4), "days", ...FIELDS.slice(4), "insurance"];

/* ── 계산 ───────────────────────────────────────────────── */

export const won = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;

export function formatMinutes(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h}시간`, m && `${m}분`].filter(Boolean).join(" ") || "0분";
}

export const workingDays = (c: Contract) => DAYS.filter(({ id }) => c[`${id}On`]);

/** 지금 적어야 하는 출퇴근 시간 줄 */
export const timeSlots = (c: Contract): Slot[] =>
  c.perDay ? workingDays(c).map(({ id }) => id) : ["all"];

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** 하루 실제 근무시간(휴게 제외). 출퇴근 시간이 비었으면 null. 퇴근이 더 이르면 다음 날로 봐요. */
export function dayWork(c: Contract, slot: Slot) {
  const start = c[`${slot}Start`];
  const end = c[`${slot}End`];
  if (!start || !end) return null;
  const overnight = end < start;
  const span = toMinutes(end) - toMinutes(start) + (overnight ? 24 * 60 : 0);
  return { overnight, minutes: span - Number(c[`${slot}Break`]) };
}

/** 한 주 근무시간(분). 아직 덜 적었으면 null */
export function weeklyMinutes(c: Contract) {
  const works = workingDays(c).map(({ id }) => dayWork(c, c.perDay ? id : "all"));
  if (works.length === 0) return null;
  let total = 0;
  for (const work of works) {
    if (!work || work.minutes <= 0) return null;
    total += work.minutes;
  }
  return total;
}

/** 4시간 일하면 30분, 8시간 일하면 1시간 이상 (근로기준법 제54조) */
const requiredBreak = (minutes: number) => (minutes >= 480 ? 60 : minutes >= 240 ? 30 : 0);

export const needsWeeklyRest = (weekly: number | null) =>
  weekly !== null && weekly >= WEEKLY_REST_MINUTES;

/** 주휴수당으로 쳐 주는 시간(시간 단위). 주 40시간이면 8시간이고 그보다 짧으면 비례해요. */
export const weeklyRestHours = (weekly: number) =>
  needsWeeklyRest(weekly) ? (Math.min(weekly / 60, 40) / 40) * 8 : 0;

/** 월급 기준 시간. 주 40시간이면 고시에 쓰는 209시간이 돼요. */
const monthlyHours = (weekly: number) =>
  Math.round(((weekly / 60 + weeklyRestHours(weekly)) * 365) / 7 / 12);

/** 최저 월급(원). 근무시간을 아직 덜 적었으면 null */
function minimumMonthly(c: Contract) {
  const weekly = weeklyMinutes(c);
  return weekly && MINIMUM_WAGE * monthlyHours(weekly);
}

/** 종료일이 없거나, 작성일부터 1년을 채우는 계약인지 */
function lastsOneYear({ term, writtenOn, endsOn }: Contract) {
  if (term !== "있음" || !writtenOn || !endsOn) return true;
  const next = new Date(Date.parse(endsOn) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return next >= `${Number(writtenOn.slice(0, 4)) + 1}${writtenOn.slice(4)}`;
}

/** 수습기간에 받는 시급이나 월급(원). 임금을 아직 안 적었으면 0 */
export const probationPay = (c: Contract, rate: number) =>
  Math.ceil((Number(c.amount) * rate) / 100);

/** 수습기간 임금이 최저임금법 제5조에 맞는지 봐요. 고칠 점이 있으면 알려줘요. */
export function probationError(c: Contract, months: number, rate: number) {
  const least = c.payType === "시급" ? MINIMUM_WAGE : minimumMonthly(c);
  const amount = Number(c.amount);
  // 근로조건을 아직 덜 적었거나, 원래 임금이 최저임금보다 낮으면 근로조건에서 먼저 알려줘요
  if (!least || amount < least || amount * rate >= least * 100) return undefined;
  const full = Math.ceil((least * 100) / amount);
  if (amount * rate < least * 90)
    return `수습기간에도 최저임금의 90%인 ${won(Math.ceil(least * 0.9))}보다 적게 줄 수 없어요. ${Math.ceil((least * 90) / amount)}% 이상 적어 주세요.`;
  if (!lastsOneYear(c))
    return `계약기간이 1년보다 짧으면 수습기간에도 최저임금을 모두 줘야 해요. ${full}% 이상 적어 주세요.`;
  if (months > 3)
    return `최저임금보다 적게 주는 기간은 3개월까지예요. 수습기간을 3개월 이하로 줄이거나 ${full}% 이상 적어 주세요.`;
  return undefined;
}

/** 월급에서 직원 몫으로 빠지는 보험료(원). 월급을 아직 안 적었으면 null */
export function insuranceDeductions(c: Contract) {
  const rates = INSURANCE_RATES;
  const pay = Number(c.amount);
  if (c.payType !== "월급" || !pay) return null;
  // 식대는 한도까지 보험료를 매기지 않아요
  const taxFree = c.meal === "있음" ? Math.min(Number(c.mealPay), MEAL_LIMIT, pay) : 0;
  const taxed = pay - taxFree;
  // 국민연금은 천원 미만, 건강보험과 장기요양은 보험료의 10원 미만을 버려요
  const pensionBase =
    Math.floor(Math.min(Math.max(taxed, PENSION_LIMITS.low), PENSION_LIMITS.high) / 1000) * 1000;
  const health = Math.floor((taxed * rates.health) / 1_000_000) * 10;
  const care = Math.floor((health * rates.care) / 100_000) * 10;
  const amounts = {
    employment: Math.floor((taxed * rates.employment) / 1000),
    accident: 0,
    pension: Math.floor((pensionBase * rates.pension) / 10_000),
    health: health + care,
  };
  const total = INSURANCES.reduce(
    (sum, { id }) => sum + (c[`${id}Insurance`] ? amounts[id] : 0),
    0,
  );
  return {
    amounts,
    taxFree,
    taxed,
    health,
    care,
    total,
    left: pay - total,
  };
}

/* ── 입력값 검사 ─────────────────────────────────────────── */

export function validateContract(c: Contract) {
  const e: ContractErrors = {};
  const weekly = weeklyMinutes(c);
  const days = workingDays(c);

  if (!c.job) e.job = "직무를 골라 주세요.";

  if (!c.writtenOn) e.writtenOn = "계약서 작성일을 골라 주세요.";
  else if (!c.writtenOn.startsWith(`${RULE_YEAR}-`))
    e.writtenOn = `${RULE_YEAR}년 날짜를 골라 주세요.`;

  if (!c.term) e.term = "종료일이 있는지 골라 주세요.";
  if (c.term === "있음") {
    if (!c.endsOn) e.endsOn = "계약 종료일을 골라 주세요.";
    else if (c.endsOn < c.writtenOn) e.endsOn = "작성일이나 그 이후 날짜를 골라 주세요.";
    else if (c.endsOn > "2099-12-31") e.endsOn = "연도를 다시 확인해 주세요.";
  }

  if (days.length === 0) e.days = "일하는 요일을 골라 주세요.";
  else if (days.length === 7 && needsWeeklyRest(weekly))
    e.days = "주 15시간 이상 일하면 일주일에 하루는 쉬어야 해요. 쉬는 요일을 빼 주세요.";
  for (const id of timeSlots(c)) {
    const work = dayWork(c, id);
    if (!c[`${id}Start`]) e[`${id}Start`] = "출근 시간을 적어 주세요.";
    else if (!work) e[`${id}End`] = "퇴근 시간을 적어 주세요.";
    else if (c[`${id}Start`] === c[`${id}End`])
      e[`${id}End`] = "출근 시간과 퇴근 시간이 같아요. 다시 확인해 주세요.";
    else if (work.minutes <= 0) e[`${id}Break`] = "휴게시간이 근무시간보다 길어요.";
    else if (Number(c[`${id}Break`]) < requiredBreak(work.minutes))
      e[`${id}Break`] =
        `${formatMinutes(work.minutes)} 일하면 휴게시간이 ${formatMinutes(requiredBreak(work.minutes))} 이상 필요해요.`;
  }

  if (!c.payType) e.payType = "시급인지 월급인지 골라 주세요.";
  else if (!Number(c.amount)) e.amount = `${c.payType} 금액을 적어 주세요.`;
  else {
    const least = c.payType === "시급" ? MINIMUM_WAGE : minimumMonthly(c);
    if (least && Number(c.amount) < least)
      e.amount = `${RULE_YEAR}년 최저임금보다 낮아요. ${won(least)} 이상 적어 주세요.`;
  }
  if (c.meal === "있음") {
    if (!Number(c.mealPay)) e.mealPay = "식대 금액을 적어 주세요.";
    else if (Number(c.amount) && Number(c.mealPay) >= Number(c.amount))
      e.mealPay = "식대는 월급 금액보다 적어야 해요.";
  } else if (c.payType === "월급" && c.meal !== "없음") {
    e.meal = "월급에 식대가 있는지 골라 주세요.";
  }
  if (c.payType === "시급" && needsWeeklyRest(weekly) && !c.restPay)
    e.restPay = "주 15시간 이상 일하면 주휴수당을 줘야 해요. 체크해 주세요.";
  if (!c.payDay) e.payDay = "임금 지급일을 골라 주세요.";
  if (!c.payMethod) e.payMethod = "지급 방법을 골라 주세요.";

  if (needsWeeklyRest(weekly) && days.length < 7 && !c.restDay) e.restDay = "주휴일을 골라 주세요.";
  if (c.payType === "월급" && !["없음", "근로기준법 기준"].includes(c.leave))
    e.leave = "연차를 줄지 골라 주세요.";
  if (c.payType === "월급" && !c.accidentInsurance)
    e.insurance = "산재보험은 모든 직원에게 적용돼요. 산재보험을 골라 주세요.";
  return e;
}

/* ── 브라우저 저장: 새로고침에는 남고, 창을 닫으면 사라져요 ── */

const DRAFT_KEY = "employment-contract:contract-draft";

const store = createStore<Contract>(
  () =>
    ({
      ...EMPTY_CONTRACT,
      ...readFields(session, DRAFT_KEY, FIELDS),
    }) as Contract,
);

export const getContract = store.get;
export const subscribeContract = store.subscribe;

export function changeContract(patch: Partial<Contract>) {
  const value = { ...store.get(), ...patch };
  writeFields(session, DRAFT_KEY, value);
  store.set(value);
}

export function toggleDay(day: Day) {
  const c = store.get();
  const on = c[`${day}On`] ? "" : "yes";
  changeContract({ [`${day}On`]: on, ...(on && c.restDay === day && { restDay: "" }) });
}

/** 출퇴근 시간에 맞는 법정 휴게시간(분). 시간을 덜 적었으면 null */
function legalBreak(c: Contract, slot: Slot) {
  const work = dayWork({ ...c, [`${slot}Break`]: "0" }, slot);
  return work && [0, 30, 60].find((minutes) => minutes >= requiredBreak(work.minutes - minutes));
}

/** 출퇴근 시간을 바꾸면 휴게시간을 법 기준으로 맞춰요. 더 길게 고쳐 둔 시간은 그대로 둬요. */
export function changeTime(slot: Slot, part: "Start" | "End", time: string) {
  const before = store.get();
  const after = { ...before, [`${slot}${part}`]: time };
  const now = Number(before[`${slot}Break`]);
  const least = legalBreak(after, slot) ?? 0;
  const byHand = now !== (legalBreak(before, slot) ?? 0) && now >= least;
  changeContract({
    [`${slot}${part}`]: time,
    ...(!byHand && { [`${slot}Break`]: String(least) }),
  });
}

/** 요일별 입력을 켜고 꺼요. 켤 때 비어 있는 요일에는 공통 시간을 채워요. */
export function togglePerDay() {
  const c = store.get();
  if (c.perDay) return changeContract({ perDay: "" });
  const blank = DAYS.filter(({ id }) => !c[`${id}Start`] && !c[`${id}End`]);
  const copied = blank.flatMap(({ id }) => [
    [`${id}Start`, c.allStart],
    [`${id}End`, c.allEnd],
    [`${id}Break`, c.allBreak],
  ]);
  changeContract({ ...Object.fromEntries(copied), perDay: "yes" });
}

/** 시급과 월급은 묻는 항목이 달라서, 바꾸면 임금에 딸린 선택을 처음으로 돌려요. */
export function changePayType(payType: Contract["payType"]) {
  changeContract({
    payType,
    amount: "",
    meal: "",
    mealPay: "",
    restPay: "",
    // 상시근로자 5인 미만은 연차가 의무가 아니어서 "없음"을 미리 골라 둬요. 바꿀 수 있어요.
    leave: payType === "월급" ? "없음" : "",
    employmentInsurance: "",
    // 산재보험은 모든 직원에게 적용돼서 미리 골라 둬요.
    accidentInsurance: payType === "월급" ? "yes" : "",
    pensionInsurance: "",
    healthInsurance: "",
  });
}

export function resetContract() {
  writeFields(session, DRAFT_KEY, null);
  store.set(EMPTY_CONTRACT);
}
