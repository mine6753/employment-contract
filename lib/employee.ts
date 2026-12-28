import { z } from "zod";
import { PHONE_MESSAGE, firstErrors, isPhone, required, today } from "@/lib/business";
import { createStore, readFields, session, writeFields } from "@/lib/storage";

/** 근로자 정보 (기획서 4-3). 주민등록번호는 세무 신고용이고, 브라우저에도 저장하지 않아요. */

/** 임금을 받을 은행 */
export const BANKS = [
  "국민은행",
  "신한은행",
  "우리은행",
  "하나은행",
  "농협은행",
  "기업은행",
  "카카오뱅크",
  "토스뱅크",
  "케이뱅크",
  "SC제일은행",
  "iM뱅크(대구은행)",
  "부산은행",
  "경남은행",
  "광주은행",
  "전북은행",
  "제주은행",
  "산업은행",
  "수협은행",
  "한국씨티은행",
  "지역농협·축협",
  "새마을금고",
  "신협",
  "우체국",
  "저축은행",
  "산림조합",
];

/**
 * 생년월일과 뒷자리 첫 숫자만 확인해요. 외국인등록번호(5~8)도 같은 형식이에요.
 * 2020년 10월부터 발급된 번호는 마지막 검증 숫자 규칙이 없어서 그 규칙은 확인하지 않아요.
 */
function isResidentNumber(front: string, back: string) {
  if (!/^\d{6}$/.test(front) || !/^[1-8]\d{6}$/.test(back)) return false;
  const century = "1256".includes(back[0]) ? "19" : "20";
  const date = `${century}${front.slice(0, 2)}-${front.slice(2, 4)}-${front.slice(4)}`;
  const parsed = new Date(`${date}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date && date <= today()
  );
}

export const employeeSchema = z
  .object({
    name: required("근로자 성명을 적어 주세요."),
    residentFront: z.string().regex(/^\d{6}$/, "주민등록번호 앞 6자리를 적어 주세요."),
    residentBack: z.string().regex(/^\d{7}$/, "주민등록번호 뒤 7자리를 적어 주세요."),
    address: required("근로자 주소를 적어 주세요."),
    phone: z
      .string()
      .trim()
      .refine((v) => v === "" || isPhone(v), PHONE_MESSAGE),
    bank: z.string(),
    account: z
      .string()
      .trim()
      .refine(
        (v) => v === "" || /^\d{8,16}$/.test(v.replace(/-/g, "")),
        "계좌번호를 다시 확인해 주세요.",
      ),
  })
  .refine((v) => v.bank || !v.account, {
    path: ["bank"],
    message: "은행을 골라 주세요.",
    when: () => true,
  })
  .refine((v) => v.account || !v.bank, {
    path: ["account"],
    message: "계좌번호를 적어 주세요.",
    when: () => true,
  })
  .refine((v) => isResidentNumber(v.residentFront, v.residentBack), {
    path: ["residentFront"],
    message: "주민등록번호를 다시 확인해 주세요.",
    when: ({ value }) => {
      const v = value as { residentFront: string; residentBack: string };
      return v.residentFront.length === 6 && v.residentBack.length === 7;
    },
  });

export type Employee = z.infer<typeof employeeSchema>;
export type EmployeeField = keyof Employee;

export const EMPTY_EMPLOYEE: Employee = {
  name: "",
  residentFront: "",
  residentBack: "",
  address: "",
  phone: "",
  bank: "",
  account: "",
};

/** byAccount: 근로조건에서 임금을 계좌로 주기로 골랐는지. 그러면 은행과 계좌번호가 꼭 필요해요. */
export function validateEmployee(value: Employee, byAccount: boolean) {
  const errors = firstErrors<EmployeeField>(employeeSchema.safeParse(value).error);
  if (byAccount && !value.bank) errors.bank ??= "은행을 골라 주세요.";
  if (byAccount && !value.account.trim()) errors.account ??= "계좌번호를 적어 주세요.";
  return errors;
}

/** 직원 개인정보라 오래 두지 않아요. 새로고침에는 남고, 창을 닫으면 사라져요. */
const DRAFT_KEY = "employment-contract:employee-draft";

/** 주민등록번호는 빼고 저장해요. 새로고침하면 다시 적어야 해요. */
const SAVED_FIELDS = (Object.keys(EMPTY_EMPLOYEE) as EmployeeField[]).filter(
  (field) => field !== "residentFront" && field !== "residentBack",
);

const store = createStore<Employee>(() => ({
  ...EMPTY_EMPLOYEE,
  ...readFields(session, DRAFT_KEY, SAVED_FIELDS),
}));

export const getEmployee = store.get;
export const subscribeEmployee = store.subscribe;

export function changeEmployee(field: EmployeeField, next: string) {
  const value = { ...store.get(), [field]: next };
  writeFields(session, DRAFT_KEY, Object.fromEntries(SAVED_FIELDS.map((key) => [key, value[key]])));
  store.set(value);
}

export function resetEmployee() {
  writeFields(session, DRAFT_KEY, null);
  store.set(EMPTY_EMPLOYEE);
}
