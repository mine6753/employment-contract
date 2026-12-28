import type { Metadata } from "next";
import Link from "next/link";
import { OptionQuiz } from "@/components/option-quiz";

export const metadata: Metadata = {
  title: "특약 고르기 | 무료 근로계약서",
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
        <p className="mb-4 text-foreground/70">4단계 중 1단계: 특약</p>
        <OptionQuiz />
      </main>
    </div>
  );
}
