import type { Metadata } from "next";
import Link from "next/link";
import { OptionsForm } from "@/components/options-form";

export const metadata: Metadata = {
  title: "규정과 특약 | 무료 근로계약서",
};

export default function Page() {
  return (
    <div className="flex flex-1 flex-col break-keep text-body">
      <header className="border-b border-foreground/10">
        <div className="mx-auto max-w-xl px-5 py-4">
          <Link
            href="/"
            className="inline-block py-2 font-semibold underline-offset-4 hover:underline"
          >
            무료 근로계약서
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl flex-1 px-5 py-10 md:py-14">
        <Link href="/contracts/new" className="inline-block py-2 underline underline-offset-4">
          이전: 근로조건
        </Link>
        <p className="mt-4 text-foreground/70">4단계 중 4단계</p>
        <h1 className="mt-1 text-title font-semibold">특약을 골라 주세요</h1>
        <p className="mt-3 mb-10 text-foreground/80">
          선택 특약은 체크한 항목만 계약서에 들어가요. 고르지 않고 넘어가도 괜찮아요.
        </p>
        <OptionsForm />
      </main>
    </div>
  );
}
