"use client";

import { CircleAlert } from "lucide-react";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import {
  EMPTY_BUSINESS,
  EMPTY_STATE,
  changeBusiness,
  deleteProfile,
  getBusinessState,
  resetBusiness,
  saveProfile,
  subscribeBusiness,
  today,
  validateBusiness,
  type BusinessField,
} from "@/lib/business";

const CONTROL =
  "h-12 w-full rounded-lg border bg-background px-3 text-body outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground";
const SECONDARY =
  "h-12 shrink-0 rounded-lg border border-foreground/50 px-5 font-medium hover:bg-foreground/5";

function Field(props: {
  id: BusinessField;
  label: string;
  need: "필수";
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  const { id, label, need, error, hint, children } = props;
  return (
    <div>
      <label htmlFor={id} className="mb-2 flex items-baseline gap-2 font-semibold">
        {label}
        <span className="text-caption font-normal text-foreground/70">{need}</span>
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-2 flex gap-1.5 font-medium">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-status-error" />
          {error}
        </p>
      )}
      {hint && (
        <div id={`${id}-hint`} className="mt-2 text-caption text-foreground/70">
          {hint}
        </div>
      )}
    </div>
  );
}

export function BusinessForm() {
  const { value, profile } = useSyncExternalStore(
    subscribeBusiness,
    getBusinessState,
    () => EMPTY_STATE,
  );
  const [errors, setErrors] = useState<Partial<Record<BusinessField, string>>>({});
  const [done, setDone] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");

  function change(id: BusinessField, next: string) {
    changeBusiness(id, next);
    setErrors((prev) => ({ ...prev, [id]: undefined }));
    setDone(false);
    setProfileMessage("");
  }

  /** 오류를 보여주고 첫 번째 오류 칸으로 이동해요. 오류가 없으면 true */
  function report(found: typeof errors) {
    setErrors(found);
    const first = (Object.keys(EMPTY_BUSINESS) as BusinessField[]).find((id) => found[id]);
    if (first) document.getElementById(first)?.focus();
    return !first;
  }

  function save() {
    const result = saveProfile();
    if (!report(result.errors)) return setProfileMessage("");
    setProfileMessage(
      result.saved
        ? "저장했어요. 다음에 계약서를 쓸 때 자동으로 채워져요."
        : "이 브라우저에서는 저장할 수 없어요. 시크릿 창이라면 일반 창에서 열어 주세요.",
    );
  }

  function removeProfile() {
    if (!window.confirm("저장해 둔 기본 정보를 삭제할까요? 지금 화면에 적힌 내용은 남아요."))
      return;
    deleteProfile();
    setProfileMessage("저장해 둔 기본 정보를 삭제했어요.");
  }

  function clear() {
    const question = profile
      ? "입력한 내용을 지울까요? 저장해 둔 기본 정보는 남아요."
      : "입력한 내용을 모두 지울까요?";
    if (!window.confirm(question)) return;
    resetBusiness();
    setErrors({});
    setDone(false);
    setProfileMessage("");
  }

  const control = (id: BusinessField, hasHint = false) => ({
    id,
    name: id,
    value: value[id],
    onChange: (e: { target: { value: string } }) => change(id, e.target.value),
    "aria-invalid": Boolean(errors[id]),
    "aria-describedby":
      [errors[id] && `${id}-error`, hasHint && `${id}-hint`].filter(Boolean).join(" ") || undefined,
    className: `${CONTROL} ${errors[id] ? "border-status-error" : "border-foreground/50"}`,
  });

  return (
    <form
      noValidate
      autoComplete="off"
      className="space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        setProfileMessage("");
        setDone(report(validateBusiness(getBusinessState().value)));
      }}
    >
      <section
        aria-labelledby="profile-title"
        className="space-y-6 rounded-lg border border-foreground/15 p-5 sm:p-6"
      >
        <div>
          <h2 id="profile-title" className="text-heading font-semibold">
            기본 정보 설정
          </h2>
          <p className="mt-1 text-foreground/80">저장해 두면 다음에도 자동으로 채워져요.</p>
        </div>
        <Field id="name" label="사업장명" need="필수" error={errors.name}>
          <input type="text" aria-required placeholder="우리동네카페" {...control("name")} />
        </Field>
        <Field id="owner" label="대표자명" need="필수" error={errors.owner}>
          <input type="text" aria-required {...control("owner")} />
        </Field>
        <Field id="address" label="사업장 주소" need="필수" error={errors.address}>
          <input type="text" aria-required {...control("address")} />
        </Field>
        <Field id="phone" label="사업장 연락처" need="필수" error={errors.phone}>
          <input type="tel" aria-required placeholder="02-123-4567" {...control("phone")} />
        </Field>
        <Field
          id="registrationNumber"
          label="사업자등록번호"
          need="필수"
          error={errors.registrationNumber}
        >
          <input
            type="text"
            inputMode="numeric"
            aria-required
            placeholder="123-45-67891"
            {...control("registrationNumber")}
          />
        </Field>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={SECONDARY} onClick={save}>
            저장
          </button>
          {profile && (
            <button
              type="button"
              className="h-12 px-3 text-foreground/80 underline underline-offset-4 hover:text-foreground"
              onClick={removeProfile}
            >
              저장한 정보 삭제
            </button>
          )}
        </div>
        <p role="status" className="font-medium empty:hidden">
          {profileMessage}
        </p>
      </section>

      <Field
        id="asOf"
        label="정보 기준일"
        need="필수"
        error={errors.asOf}
        hint="위 내용을 확인한 날짜예요."
      >
        <div className="flex gap-2">
          <input type="date" aria-required {...control("asOf", true)} />
          <button type="button" className={SECONDARY} onClick={() => change("asOf", today())}>
            오늘
          </button>
        </div>
      </Field>

      <div className="border-t border-foreground/10 pt-8">
        <div className="flex flex-col gap-3 sm:flex-row-reverse sm:justify-between">
          <button
            type="submit"
            className="h-14 rounded-lg bg-foreground px-10 font-semibold text-background outline-offset-2 hover:bg-foreground/90 focus-visible:outline-2 focus-visible:outline-foreground"
          >
            다음
          </button>
          <button type="button" className={`${SECONDARY} sm:h-14`} onClick={clear}>
            입력 내용 지우기
          </button>
        </div>
        <p role="status" className="mt-4 font-medium">
          {done && "사업장 정보를 모두 확인했어요. 근로자 정보 화면은 준비 중이에요."}
        </p>
      </div>
    </form>
  );
}
