import { z } from "zod";

/** 사업장 정보 (기획서 4-2): 입력값 검사와 브라우저 저장. 서버로는 보내지 않아요. */

/** 내 컴퓨터 시간 기준 오늘 (YYYY-MM-DD) */
export function today() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 사업자등록번호 10자리와 마지막 검증 숫자 확인 */
function isBusinessNumber(value: string) {
  const digits = value.replace(/-/g, "");
  if (!/^\d{10}$/.test(digits)) return false;
  const d = [...digits].map(Number);
  const sum = [1, 3, 7, 1, 3, 7, 1, 3, 5].reduce((acc, w, i) => acc + w * d[i], 0);
  return (10 - ((sum + Math.floor((d[8] * 5) / 10)) % 10)) % 10 === d[9];
}

const required = (message: string) =>
  z.string().trim().min(1, message).max(100, "100자 안으로 적어 주세요.");

export const businessSchema = z.object({
  name: required("사업장명을 적어 주세요."),
  owner: required("대표자명을 적어 주세요."),
  address: required("사업장 주소를 적어 주세요."),
  phone: required("사업장 연락처를 적어 주세요.").refine(
    (v) => v === "" || /^(0\d{1,2}-?\d{3,4}-?\d{4}|1\d{3}-?\d{4})$/.test(v),
    "전화번호를 확인해 주세요. 예: 02-123-4567",
  ),
  registrationNumber: required("사업자등록번호를 적어 주세요.").refine(
    (v) => v === "" || isBusinessNumber(v),
    "사업자등록번호 10자리를 확인해 주세요. 예: 123-45-67891",
  ),
  asOf: z
    .string()
    .min(1, "정보 기준일을 골라 주세요.")
    .refine((v) => v <= today(), "오늘이나 지난 날짜를 골라 주세요."),
});

export type Business = z.infer<typeof businessSchema>;
export type BusinessField = keyof Business;

/** "저장" 버튼으로 보관해 두고 다음 계약서에도 쓰는 기본 정보 */
const profileSchema = businessSchema.pick({
  name: true,
  owner: true,
  address: true,
  phone: true,
  registrationNumber: true,
});

export const EMPTY_BUSINESS: Business = {
  name: "",
  owner: "",
  address: "",
  phone: "",
  registrationNumber: "",
  asOf: "",
};

type Errors = Partial<Record<BusinessField, string>>;

/** 칸마다 첫 번째 오류 하나만 돌려줘요. */
function firstErrors(error?: z.ZodError) {
  const errors: Errors = {};
  for (const issue of error?.issues ?? []) {
    errors[issue.path[0] as BusinessField] ??= issue.message;
  }
  return errors;
}

export const validateBusiness = (value: Business) =>
  firstErrors(businessSchema.safeParse(value).error);

/* ── 브라우저 저장 (useSyncExternalStore 용) ───────────────
 * 기본 정보: localStorage. "저장"을 눌러야 남고, 다음에 다시 열어도 채워져요.
 * 작성 중인 내용: sessionStorage. 새로고침에는 남고, 창을 닫으면 사라져요.
 */

const PROFILE_KEY = "employment-contract:business";
const DRAFT_KEY = "employment-contract:business-draft";

type State = { value: Business; profile: Partial<Business> | null };
export const EMPTY_STATE: State = { value: EMPTY_BUSINESS, profile: null };

const listeners = new Set<() => void>();
let current: State | null = null;

/** 저장이 막힌 브라우저에서는 화면에 있는 동안만 입력이 유지돼요. */
function write(storage: () => Storage, key: string, value: object | null) {
  try {
    if (value) storage().setItem(key, JSON.stringify(value));
    else storage().removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function readJson(storage: () => Storage, key: string): unknown {
  try {
    return JSON.parse(storage().getItem(key) ?? "null");
  } catch {
    return null;
  }
}

/** 저장된 값에서 아는 칸만 골라요. 예전에 저장해 칸이 모자라도 있는 만큼 채워요. */
function pickFields(source: unknown, fields: string[]): Partial<Business> {
  if (!source || typeof source !== "object") return {};
  return Object.fromEntries(
    Object.entries(source).filter(([key, v]) => fields.includes(key) && typeof v === "string"),
  );
}

function readProfile() {
  const profile = pickFields(
    readJson(() => localStorage, PROFILE_KEY),
    Object.keys(profileSchema.shape),
  );
  return Object.keys(profile).length > 0 ? profile : null;
}

function set(next: State) {
  current = next;
  listeners.forEach((notify) => notify());
}

export function getBusinessState(): State {
  if (!current) {
    const profile = readProfile();
    const draft = pickFields(
      readJson(() => sessionStorage, DRAFT_KEY),
      Object.keys(EMPTY_BUSINESS),
    );
    const value = { ...EMPTY_BUSINESS, ...profile, ...draft };
    current = { value, profile };
  }
  return current;
}

export function changeBusiness(field: BusinessField, next: string) {
  const state = getBusinessState();
  const value = { ...state.value, [field]: next };
  write(() => sessionStorage, DRAFT_KEY, value);
  set({ ...state, value });
}

/** 작성 중인 내용을 지우고, 저장해 둔 기본 정보만 다시 채워요. */
export function resetBusiness() {
  const { profile } = getBusinessState();
  write(() => sessionStorage, DRAFT_KEY, null);
  set({ value: { ...EMPTY_BUSINESS, ...profile }, profile });
}

export function saveProfile(): { errors: Errors; saved: boolean } {
  const state = getBusinessState();
  const { data, error } = profileSchema.safeParse(state.value);
  if (!data) return { errors: firstErrors(error), saved: false };
  const saved = write(() => localStorage, PROFILE_KEY, data);
  if (saved) set({ value: { ...state.value, ...data }, profile: data });
  return { errors: {}, saved };
}

export function deleteProfile() {
  const { value } = getBusinessState();
  write(() => sessionStorage, DRAFT_KEY, value);
  write(() => localStorage, PROFILE_KEY, null);
  set({ value, profile: null });
}

export function subscribeBusiness(notify: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === PROFILE_KEY) {
      set({ ...getBusinessState(), profile: readProfile() });
    }
  };
  listeners.add(notify);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}
