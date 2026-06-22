'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import {
  OnboardingAnalytics,
  trackOnboardingAnswer,
  trackOnboardingCta,
  trackOnboardingSkip,
} from '@/components/OnboardingAnalytics';

type QuestionId = 'q1' | 'q2' | 'q3' | 'q4' | 'q5';
type ResultType = 'Overthinker' | 'Ghost Victim' | 'Friend Zoned' | 'The Hunter' | 'The Improver';

type Option = {
  id: 'A' | 'B' | 'C' | 'D' | 'E';
  label: string;
};

type Question = {
  id: QuestionId;
  emoji: string;
  title: string;
  subtitle: string;
  options: Option[];
};

type Answers = Partial<Record<QuestionId, Option['id']>>;

const QUESTIONS: Question[] = [
  {
    id: 'q1',
    emoji: '💬',
    title: "What's your biggest texting problem?",
    subtitle: "Be honest — we've heard it all.",
    options: [
      { id: 'A', label: 'She takes forever to reply 🕐' },
      { id: 'B', label: 'I run out of things to say 😶' },
      { id: 'C', label: 'I always end up friendzoned 😬' },
      { id: 'D', label: 'She goes cold after a few messages 🥶' },
    ],
  },
  {
    id: 'q2',
    emoji: '🎯',
    title: 'How would you rate your texting game?',
    subtitle: 'No judgment here.',
    options: [
      { id: 'A', label: 'Pretty solid honestly 🔥' },
      { id: 'B', label: 'Average, could be better 😐' },
      { id: 'C', label: 'I overthink every message 🤯' },
      { id: 'D', label: 'I need serious help 💀' },
    ],
  },
  {
    id: 'q3',
    emoji: '🏆',
    title: 'What do you want most right now?',
    subtitle: 'Pick your main goal.',
    options: [
      { id: 'A', label: 'Get her number 📱' },
      { id: 'B', label: 'Keep her interested and texting 💬' },
      { id: 'C', label: 'Turn a friend into something more 👀' },
      { id: 'D', label: 'Escape the situationship 🚪' },
    ],
  },
  {
    id: 'q4',
    emoji: '🎂',
    title: 'Which age best represents you?',
    subtitle: 'Helps us tailor the coaching vibe.',
    options: [
      { id: 'A', label: '18–22' },
      { id: 'B', label: '22–26' },
      { id: 'C', label: '26–28' },
      { id: 'D', label: '28–32' },
      { id: 'E', label: '32+' },
    ],
  },
  {
    id: 'q5',
    emoji: '📣',
    title: 'How did you find CharmIQ?',
    subtitle: 'Just curious.',
    options: [
      { id: 'A', label: 'Instagram' },
      { id: 'B', label: 'TikTok' },
      { id: 'C', label: 'YouTube' },
      { id: 'D', label: 'Other' },
    ],
  },
];

const RESULT_COPY: Record<ResultType, { emoji: string; title: string; description: string }> = {
  Overthinker: {
    emoji: '🤯',
    title: "You're The Overthinker.",
    description:
      "You know what to say — you just freeze up before sending it. CharmIQ's Charmer avatar was built for guys exactly like you. Stop second-guessing. Start winning.",
  },
  'Ghost Victim': {
    emoji: '👻',
    title: 'You Keep Getting Ghosted.',
    description:
      'She was into you — then disappeared. CharmIQ reads the conversation and tells you exactly when to pull back and when to push. No more going cold.',
  },
  'Friend Zoned': {
    emoji: '😬',
    title: "You're Too Nice.",
    description:
      "You say the right things but somehow always end up as the friend. CharmIQ's Smooth Operator will change that — confident, composed, never thirsty.",
  },
  'The Hunter': {
    emoji: '🎯',
    title: "You're On The Hunt.",
    description:
      "You want the number and you want it fast. CharmIQ's pickup line generator analyses her profile and writes openers she hasn't heard before.",
  },
  'The Improver': {
    emoji: '🚀',
    title: "You're Ready To Level Up.",
    description:
      "You're not bad — you just want to be great. CharmIQ gives you the edge that turns good conversations into something real.",
  },
};

function getResultType(answers: Answers): ResultType {
  if (answers.q2 === 'C') return 'Overthinker';
  if (answers.q1 === 'D') return 'Ghost Victim';
  if (answers.q1 === 'C') return 'Friend Zoned';
  if (answers.q3 === 'A') return 'The Hunter';
  return 'The Improver';
}

export default function OnboardingPage() {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [showResult, setShowResult] = useState(false);
  const [isMoving, setIsMoving] = useState(false);

  const question = QUESTIONS[questionIndex];
  const selected = answers[question.id];
  const progress = showResult ? 100 : ((questionIndex + 1) / QUESTIONS.length) * 100;
  const resultType = useMemo(() => getResultType(answers), [answers]);
  const result = RESULT_COPY[resultType];

  function choose(optionId: Option['id']) {
    setAnswers((current) => ({ ...current, [question.id]: optionId }));
  }

  function continueQuiz() {
    if (!selected || isMoving) return;

    const selectedOption = question.options.find((o) => o.id === selected);
    trackOnboardingAnswer(question.id, selected, selectedOption?.label ?? selected);

    if (questionIndex === QUESTIONS.length - 1) {
      const finalAnswers = { ...answers, [question.id]: selected };
      const finalResult = getResultType(finalAnswers);

      if (typeof window !== 'undefined') {
        window.localStorage.setItem(
          'charmiq_quiz_answers',
          JSON.stringify({ ...finalAnswers, result_type: finalResult }),
        );
      }

      setIsMoving(true);
      window.setTimeout(() => {
        setShowResult(true);
        setIsMoving(false);
      }, 300);
      return;
    }

    setIsMoving(true);
    window.setTimeout(() => {
      setQuestionIndex((current) => current + 1);
      setIsMoving(false);
    }, 300);
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#0A0A0F] text-white">
      <OnboardingAnalytics
        questionIndex={questionIndex}
        showResult={showResult}
        resultType={resultType}
        answers={answers}
      />
      <style>{`
        @keyframes checkPop {
          0% { transform: scale(0.4); opacity: 0; }
          70% { transform: scale(1.18); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }

        @keyframes resultFade {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes cardRise {
          from { opacity: 0; transform: translate3d(0, 28px, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }

        @keyframes emojiBounce {
          0% { opacity: 0; transform: translateY(12px) scale(0.75); }
          55% { opacity: 1; transform: translateY(-7px) scale(1.08); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes textFade {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes questionEnter {
          from { opacity: 0; transform: translate3d(28px, 0, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }

        .quiz-question {
          opacity: 1;
          transform: translate3d(0, 0, 0);
          transition: opacity 0.3s ease, transform 0.3s ease;
          animation: questionEnter 0.3s ease both;
        }

        .quiz-question-exit {
          opacity: 0;
          transform: translate3d(-28px, 0, 0);
        }

        .quiz-result {
          animation: resultFade 0.5s ease 0.15s both;
        }

        .quiz-result-card {
          animation: cardRise 0.5s ease 0.5s both;
        }

        .quiz-result-emoji {
          animation: emojiBounce 0.55s ease 0.62s both;
        }

        .quiz-result-text {
          animation: textFade 0.45s ease 0.9s both;
        }
      `}</style>

      <div className="fixed left-0 top-0 z-30 h-[3px] w-full bg-white/10">
        <div
          className="h-full bg-[#7C3AED] transition-[width] duration-300 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 pb-6 pt-10 sm:max-w-lg">
        {!showResult ? (
          <>
            <div className="mb-8 flex items-center justify-between">
              <Link href="/" className="font-display text-lg font-semibold tracking-tight text-[#7C3AED]">
                CharmIQ
              </Link>
              <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs font-semibold text-white/70">
                {questionIndex + 1}/{QUESTIONS.length}
              </span>
            </div>

            <section
              key={question.id}
              className={`quiz-question flex flex-1 flex-col justify-center ${isMoving ? 'quiz-question-exit' : ''}`}
            >
              <div className="mb-8">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl border border-[#7C3AED]/30 bg-[#7C3AED]/10 text-4xl shadow-[0_0_35px_rgba(124,58,237,0.18)]">
                  {question.emoji}
                </div>
                <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
                  {question.title}
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-white/55">{question.subtitle}</p>
              </div>

              <div className="space-y-3">
                {question.options.map((option) => {
                  const isSelected = selected === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => choose(option.id)}
                      className={`flex w-full items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-left text-sm font-semibold transition duration-200 active:scale-[1.02] ${
                        isSelected
                          ? 'border-[#7C3AED]/60 bg-[#7C3AED]/10 text-white shadow-[0_0_30px_rgba(124,58,237,0.12)]'
                          : 'border-white/10 bg-[#111118] text-white/85 hover:border-white/20 hover:bg-white/[0.04]'
                      }`}
                    >
                      <span>{option.label}</span>
                      {isSelected ? (
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#7C3AED] text-sm font-black text-white [animation:checkPop_0.22s_ease_both]">
                          ✓
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="mt-7 min-h-[56px]">
                {selected ? (
                  <button
                    type="button"
                    onClick={continueQuiz}
                    disabled={isMoving}
                    className="w-full rounded-full bg-[#7C3AED] px-6 py-4 text-sm font-extrabold text-white shadow-[0_0_35px_rgba(124,58,237,0.28)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Continue
                  </button>
                ) : null}
              </div>
            </section>

            <div className="flex justify-end pt-4">
              <Link
                href="/signup"
                onClick={() => trackOnboardingSkip()}
                className="text-sm font-semibold text-white/45 transition hover:text-white"
              >
                Skip
              </Link>
            </div>
          </>
        ) : (
          <section className="quiz-result flex flex-1 flex-col justify-center py-8">
            <div className="quiz-result-card rounded-[2rem] border border-[#7C3AED]/30 bg-[#111118] p-6 text-center shadow-[0_0_50px_rgba(124,58,237,0.14)]">
              <div className="quiz-result-emoji text-7xl">{result.emoji}</div>
              <div className="quiz-result-text">
                <p className="mt-6 text-xs font-bold uppercase tracking-[0.22em] text-[#7C3AED]">
                  Your CharmIQ Type
                </p>
                <h1 className="font-display mt-3 text-3xl font-semibold leading-tight tracking-tight text-white">{result.title}</h1>
                <p className="mt-4 text-sm leading-7 text-white/65">{result.description}</p>
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-subtext/60">
              The most advanced AI texting coach on the market
            </p>

            <div className="mt-6">
              <Link
                href="/signup?redirect=upgrade&plan=trial"
                onClick={() => trackOnboardingCta('trial')}
                className="block w-full rounded-full bg-[#7C3AED] px-6 py-4 text-center text-sm font-extrabold text-white shadow-[0_0_40px_rgba(124,58,237,0.3)] transition hover:brightness-110"
              >
                Start My 3-Day Trial — $0.99
              </Link>
              <p className="mt-3 text-center text-xs text-white/45">Then $5.99/week. Cancel anytime.</p>
            </div>

            <Link
              href="/upgrade"
              onClick={() => trackOnboardingCta('plans')}
              className="mt-6 text-center text-sm font-semibold text-white/55 transition hover:text-white"
            >
              Or browse plans →
            </Link>
          </section>
        )}
      </div>
    </main>
  );
}
