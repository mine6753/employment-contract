import { z } from "zod";
import { PHONE_MESSAGE, firstErrors, isPhone, required, today } from "@/lib/business";
import { createStore, readFields, session, writeFields } from "@/lib/storage";

/** 근로자 정보 (기획서 4-3). 주민등록번호는 세무 신고용이고, 브라우저에도 저장하지 않아요. */

/** 매장 근무 구분과 업무 예시 */
export const JOBS = [
  { name: "오픈", duties: "물류 정리 및 재고 정리" },
  { name: "미들", duties: "재고 관리 및 음료 제조" },
  { name: "마감", duties: "기계 청소 및 재고 파악" },
  { name: "매니저", duties: "매장 운영 및 직원 관리" },
] as const;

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
    job: z.string().refine((v) => JOBS.some((job) => job.name === v), "직무를 골라 주세요."),
    name: required("근로자 성명을 적어 주세요."),
    residentFront: z.string().regex(/^\d{6}$/, "주민등록번호 앞 6자리를 적어 주세요."),
    residentBack: z.string().regex(/^\d{7}$/, "주민등록번호 뒤 7자리를 적어 주세요."),
    address: required("근로자 주소를 적어 주세요."),
    phone: z
      .string()
      .trim()
      .refine((v) => v === "" || isPhone(v), PHONE_MESSAGE),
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
  job: "",
  name: "",
  residentFront: "",
  residentBack: "",
  address: "",
  phone: "",
};

export const validateEmployee = (value: Employee) =>
  firstErrors<EmployeeField>(employeeSchema.safeParse(value).error);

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
