import { useEffect, useRef, useState } from "react";
import { CheckCircle2, XCircle, HelpCircle, RotateCcw } from "lucide-react";
import { supabase } from "../../lib/supabase";

export default function LessonQuizBox({ lessonId, minScore = 70, onPassed }) {
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);

  const onPassedRef = useRef(onPassed);
  onPassedRef.current = onPassed;

  useEffect(() => {
    let isMounted = true;
    const loadQuiz = async () => {
      setLoading(true);
      setAnswers({});
      setSubmitted(false);

      const { data, error } = await supabase
        .from("lesson_quizzes")
        .select("*")
        .eq("lesson_id", lessonId)
        .order("order_index", { ascending: true });

      if (!isMounted) return;
      if (!error && data) {
        setQuestions(data);
        onPassedRef.current?.(data.length === 0);
      } else {
        setQuestions([]);
        onPassedRef.current?.(true);
      }
      setLoading(false);
    };

    if (lessonId) loadQuiz();
    return () => {
      isMounted = false;
    };
  }, [lessonId]);

  if (loading || questions.length === 0) return null;

  const correctCount = questions.filter(
    (q) => answers[q.id] === q.correct_index
  ).length;
  const scorePercent = Math.round((correctCount / questions.length) * 100);
  const passed = scorePercent >= minScore;

  const handleCheckAnswers = () => {
    if (Object.keys(answers).length < questions.length) {
      alert("Jawab semua pertanyaan kuis terlebih dahulu.");
      return;
    }
    setSubmitted(true);
    onPassed?.(passed);
  };

  const handleRetry = () => {
    setAnswers({});
    setSubmitted(false);
    onPassed?.(false);
  };

  return (
    <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-amber-700 dark:text-amber-400" />
          <h2 className="text-xs font-bold uppercase tracking-[0.18em]">
            Kuis Evaluasi Modul ({questions.length} Soal · KKM {minScore}%)
          </h2>
        </div>

        {submitted && (
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              passed
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "bg-red-500/15 text-red-700 dark:text-red-300"
            }`}
          >
            Skor: {scorePercent}% ({passed ? "Lulus" : `Minimal ${minScore}%`})
          </span>
        )}
      </div>

      <div className="mt-5 space-y-6">
        {questions.map((q, qIdx) => {
          const selected = answers[q.id];
          const options = Array.isArray(q.options) ? q.options : [];

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 sm:p-5"
            >
              <p className="text-xs font-bold sm:text-sm">
                {qIdx + 1}. {q.question}
              </p>

              <div className="mt-3 space-y-2">
                {options.map((opt, optIdx) => {
                  const isChosen = selected === optIdx;
                  const isRight = q.correct_index === optIdx;

                  let style =
                    "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-amber-600/40";
                  if (submitted) {
                    if (isRight) {
                      style =
                        "border-emerald-500 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300";
                    } else if (isChosen && !isRight) {
                      style =
                        "border-red-500 bg-red-500/10 text-red-800 dark:text-red-300";
                    }
                  } else if (isChosen) {
                    style =
                      "border-amber-600 bg-amber-500/10 text-amber-900 dark:text-amber-300";
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                      }
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${style}`}
                    >
                      <span>{opt}</span>
                      {submitted && isRight && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      )}
                      {submitted && isChosen && !isRight && (
                        <XCircle className="h-4 w-4 shrink-0 text-red-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              {submitted && q.explanation && (
                <p className="mt-3 rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2 text-[11px] text-[var(--text-secondary)]">
                  <strong>Pembahasan:</strong> {q.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex items-center gap-3">
        {!submitted ? (
          <button
            type="button"
            onClick={handleCheckAnswers}
            className="cursor-pointer rounded-xl bg-amber-700 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-amber-800 dark:bg-amber-400 dark:text-stone-950"
          >
            Periksa Jawaban Kuis
          </button>
        ) : (
          !passed && (
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Ulangi Kuis</span>
            </button>
          )
        )}
      </div>
    </section>
  );
}