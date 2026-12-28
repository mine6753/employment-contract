"use client";

import { ArrowLeft, Check as CheckIcon, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { PRIMARY, SECONDARY } from "@/components/form-field";
import { OptionsForm } from "@/components/options-form";
import { EMPTY_CONTRACT, getContract, subscribeContract } from "@/lib/contract";
import {
  EMPTY_OPTIONS,
  allowedOptions,
  answerQuestion,
  answeredClauses,
  getOptions,
  subscribeOptions,
  validateOptions,
} from "@/lib/options";
import { QUESTIONS, QUESTION_GROUPS, type Question } from "@/lib/questions";

const FOCUS = "outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground";

/** 특약을 질문 하나씩 고르는 화면. 다 고르면 모아 보여 주고, 원하면 전체 목록에서 더 골라요. */
export function OptionQuiz() {
  const router = useRouter();
  const saved = useSyncExternalStore(subscribeOptions, getOptions, () => EMPTY_OPTIONS);
  const contract = useSyncExternalStore(subscribeContract, getContract, () => EMPTY_CONTRACT);
  const options = allowedOptions(saved, contract);
  // 직접 옮기기 전에는 아직 답하지 않은 첫 질문을 보여 줘요
  const [view, setView] = useState<number | "summary" | "list">();
  const heading = useRef<HTMLHeadingElement>(null);

  const isAnswered = ({ id }: Question) => options.answers[id] !== undefined;
  const next = QUESTIONS.findIndex((question) => !isAnswered(question));
  const current = view ?? (next < 0 ? "summary" : next);

  function go(to: typeof view) {
    setView(to);
    window.scrollTo(0, 0);
    // 화면이 바뀐 다음에 새 제목을 읽어 줘요
    setTimeout(() => heading.current?.focus({ preventScroll: true }));
  }

  /** 처음 고를 때는 다음 질문으로 가요. 이 질문만 남았거나 고치는 중이면 남은 질문이나 모아 보기로 가요. */
  function advance(index: number) {
    const others = QUESTIONS.some((question, i) => i !== index && !isAnswered(question));
    go(others && index + 1 < QUESTIONS.length ? index + 1 : undefined);
  }

  const title = (text: string) => (
    <h1 ref={heading} tabIndex={-1} className="text-title font-semibold outline-none">
      {text}
    </h1>
  );

  if (current === "list")
    return (
      <>
        <button
          type="button"
          className={`mb-6 inline-flex items-center gap-2 py-2 underline underline-offset-4 ${FOCUS}`}
          onClick={() => go("summary")}
        >
          <ArrowLeft aria-hidden className="size-5" />
          고른 특약 보기
        </button>
        {title("특약을 더 골라 주세요")}
        <p className="mt-3 mb-10 text-foreground/80">체크한 항목만 계약서에 들어가요.</p>
        <OptionsForm />
      </>
    );

  if (current === "summary") {
    const messages = [...new Set(Object.values(validateOptions(options, contract)))];
    const count = answeredClauses(options).length + options.picked.length + options.custom.length;
    return (
      <>
        {title(count > 0 ? `특약 ${count}개를 골랐어요` : "고른 특약이 없어요")}
        <p className="mt-3 text-foreground/80">
          이디야 근로규정과 매장 손실 변상 특약은 고르지 않아도 모든 계약서에 들어가요.
        </p>
        {QUESTION_GROUPS.map((group) => (
          <section key={group.title} className="mt-8">
            <h2 className="text-heading font-semibold">{group.title}</h2>
            <ul className="mt-3 divide-y divide-foreground/15 rounded-lg border border-foreground/30">
              {group.items.map((question) => (
                <li key={question.id}>
                  <button
                    type="button"
                    className={`flex w-full items-center gap-3 p-4 text-left hover:bg-foreground/5 ${FOCUS}`}
                    onClick={() => go(QUESTIONS.indexOf(question))}
                  >
                    <span className="flex-1">
                      <span className="block text-caption text-foreground/70">
                        {question.title}
                      </span>
                      <span className="block font-medium">
                        {options.answers[question.id] ?? "아직 고르지 않았어요"}
                      </span>
                    </span>
                    <span className="sr-only">고치기</span>
                    <ChevronRight aria-hidden className="size-5 shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {messages.length > 0 && (
          <div className="mt-6 rounded-lg border border-status-error p-4">
            <p className="font-semibold">아래 내용을 고쳐야 계약서에 넣을 수 있어요.</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {messages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-8 flex flex-col gap-3">
          <button
            type="button"
            className={PRIMARY}
            onClick={() => (messages.length > 0 ? go("list") : router.push("/contracts/new"))}
          >
            {messages.length > 0 ? "목록에서 고치기" : "다음"}
          </button>
          {messages.length === 0 && (
            <button type="button" className={`${SECONDARY} h-14`} onClick={() => go("list")}>
              특약 더 고르기
            </button>
          )}
        </div>
      </>
    );
  }

  return (
    <QuestionView
      key={QUESTIONS[current].id}
      question={QUESTIONS[current]}
      number={current + 1}
      total={QUESTIONS.length}
      selected={options.answers[QUESTIONS[current].id]}
      title={title}
      onBack={current > 0 ? () => go(current - 1) : undefined}
      onChoose={(label) => {
        answerQuestion(QUESTIONS[current].id, label);
        advance(current);
      }}
    />
  );
}

function QuestionView(props: {
  question: Question;
  number: number;
  total: number;
  /** 골라 둔 답의 이름 */
  selected?: string;
  title: (text: string) => React.ReactNode;
  onBack?: () => void;
  onChoose: (label: string) => void;
}) {
  const { question, number, total, selected, title, onBack, onChoose } = props;
  const { about, answers } = question;
  const group = QUESTION_GROUPS.find(({ items }) => items.includes(question));
  return (
    <>
      <div className="flex h-11 items-center justify-between">
        {onBack ? (
          <button
            type="button"
            aria-label="이전 질문"
            className={`-ml-2 flex size-11 items-center justify-center rounded-lg hover:bg-foreground/5 ${FOCUS}`}
            onClick={onBack}
          >
            <ArrowLeft aria-hidden className="size-6" />
          </button>
        ) : (
          <span />
        )}
        <p className="text-foreground/70">
          <span className="sr-only">질문 </span>
          {number}/{total}
        </p>
      </div>
      <div aria-hidden className="mt-2 mb-10 h-1 rounded-full bg-foreground/10">
        <div
          className="h-1 rounded-full bg-foreground transition-[width] motion-reduce:transition-none"
          style={{ width: `${(number / total) * 100}%` }}
        />
      </div>
      <p className="mb-1 font-semibold text-foreground/70">{group?.title}</p>
      {title(question.title)}
      <p className="mt-3 text-foreground/80">{about}</p>
      <ul className="mt-8 space-y-3">
        {answers.map((answer) => {
          const on = answer.label === selected;
          return (
            <li key={answer.label}>
              <button
                type="button"
                aria-pressed={on}
                className={`flex min-h-16 w-full items-center gap-3 rounded-lg border px-4 py-4 text-left ${FOCUS} ${
                  on
                    ? "border-foreground bg-foreground text-background"
                    : "border-foreground/50 hover:bg-foreground/5"
                }`}
                onClick={() => onChoose(answer.label)}
              >
                <span className="flex-1">
                  <span className="block font-semibold">{answer.label}</span>
                  {answer.note && (
                    <span
                      className={`mt-1 block ${on ? "text-background/90" : "text-foreground/80"}`}
                    >
                      {answer.note}
                    </span>
                  )}
                </span>
                {on && <CheckIcon aria-hidden className="size-5 shrink-0" />}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-caption text-foreground/70">
        고르면 바로 다음 규정으로 넘어가요. 나중에 다시 고칠 수 있어요.
      </p>
    </>
  );
}
