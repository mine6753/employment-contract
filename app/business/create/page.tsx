import type { Metadata } from "next";
import Link from "next/link";
import { BusinessForm } from "@/components/business-form";

export const metadata: Metadata = {
  title: "사업장 정보 | 무료 근로계약서",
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
        <Link href="/employees/new" className="inline-block py-2 underline underline-offset-4">
          이전: 근로자 정보
        </Link>
        <p className="mt-4 text-foreground/70">4단계 중 4단계</p>
        <h1 className="mt-1 text-title font-semibold">사업장 정보를 적어 주세요</h1>
        <p className="mt-3 mb-10 text-foreground/80">
          상시근로자 5인 미만 사업장만 지원해요. 적은 내용은 서버로 보내지 않고, 저장한 기본 정보도
          지금 쓰는 브라우저에만 남아요.
        </p>
        <BusinessForm />
      </main>
    </div>
  );
}
