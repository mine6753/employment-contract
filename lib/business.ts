import { z } from "zod";
import { createStore, local, readFields, session, writeFields } from "@/lib/storage";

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

export const required = (message: string) =>
  z.string().trim().min(1, message).max(100, "100자 안으로 적어 주세요.");

export const isPhone = (value: string) => /^(0\d{1,2}-?\d{3,4}-?\d{4}|1\d{3}-?\d{4})$/.test(value);
export const PHONE_MESSAGE = "전화번호를 확인해 주세요. 예: 010-1234-5678";

export const businessSchema = z.object({
  name: required("사업장명을 적어 주세요."),
  owner: required("대표자명을 적어 주세요."),
  registrationNumber: required("사업자등록번호를 적어 주세요.").refine(
    (v) => v === "" || isBusinessNumber(v),
    "사업자등록번호 10자리를 확인해 주세요. 예: 123-45-67891",
  ),
  address: required("사업장 주소를 적어 주세요."),
  workplace: required("근무 장소를 적어 주세요."),
  phone: required("사업장 연락처를 적어 주세요.").refine(
    (v) => v === "" || isPhone(v),
    PHONE_MESSAGE,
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
  registrationNumber: true,
  address: true,
  workplace: true,
  phone: true,
});

export const EMPTY_BUSINESS: Business = {
  name: "",
  owner: "",
  registrationNumber: "",
  address: "",
  workplace: "",
  phone: "",
  asOf: "",
};

/** 칸마다 첫 번째 오류 하나만 돌려줘요. */
export function firstErrors<K extends string>(error?: z.ZodError) {
  const errors: Partial<Record<K, string>> = {};
  for (const issue of error?.issues ?? []) {
    errors[issue.path[0] as K] ??= issue.message;
  }
  return errors;
}

export const validateBusiness = (value: Business) =>
  firstErrors<BusinessField>(businessSchema.safeParse(value).error);

/* ── 브라우저 저장 ─────────────────────────────────────────
 * 기본 정보: "저장"을 눌러야 남고, 다음에 다시 열어도 채워져요.
 * 작성 중인 내용: 새로고침에는 남고, 창을 닫으면 사라져요.
 */

const PROFILE_KEY = "employment-contract:business";
const DRAFT_KEY = "employment-contract:business-draft";

type State = { value: Business; profile: Partial<Business> | null };
export const EMPTY_STATE: State = { value: EMPTY_BUSINESS, profile: null };

function readProfile() {
  const fields = Object.keys(profileSchema.shape) as BusinessField[];
  const profile = readFields(local, PROFILE_KEY, fields);
  return Object.keys(profile).length > 0 ? profile : null;
}

const store = createStore<State>(() => {
  const profile = readProfile();
  const draft = readFields(session, DRAFT_KEY, Object.keys(EMPTY_BUSINESS) as BusinessField[]);
  return { value: { ...EMPTY_BUSINESS, ...profile, ...draft }, profile };
});

export const getBusinessState = store.get;

export function subscribeBusiness(notify: () => void) {
  // 다른 탭에서 기본 정보를 저장하거나 삭제한 경우
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === PROFILE_KEY) {
      store.set({ ...store.get(), profile: readProfile() });
    }
  };
  const unsubscribe = store.subscribe(notify);
  window.addEventListener("storage", onStorage);
  return () => {
    unsubscribe();
    window.removeEventListener("storage", onStorage);
  };
}

export function changeBusiness(field: BusinessField, next: string) {
  const value = { ...store.get().value, [field]: next };
  writeFields(session, DRAFT_KEY, value);
  store.set({ ...store.get(), value });
}

/** 작성 중인 내용을 지우고, 저장해 둔 기본 정보만 다시 채워요. */
export function resetBusiness() {
  const { profile } = store.get();
  writeFields(session, DRAFT_KEY, null);
  store.set({ value: { ...EMPTY_BUSINESS, ...profile }, profile });
}

export function saveProfile() {
  const { value } = store.get();
  const { data, error } = profileSchema.safeParse(value);
  if (!data) return { errors: firstErrors<BusinessField>(error), saved: false };
  const saved = writeFields(local, PROFILE_KEY, data);
  if (saved) store.set({ value: { ...value, ...data }, profile: data });
  return { errors: {}, saved };
}

export function deleteProfile() {
  const { value } = store.get();
  writeFields(session, DRAFT_KEY, value);
  writeFields(local, PROFILE_KEY, null);
  store.set({ value, profile: null });
}
