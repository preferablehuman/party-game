import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, SkipForward, Trophy, XCircle } from "lucide-react";

import type {
    AnswerEvent,
    AttemptRecord,
    AttemptSummary,
    QuizQuestion,
} from "./types";

import { clampName, randomPlayerName, uuidLike } from "./utils";
import { ensureAnonymousAuth } from "./firebase";
import { submitAttempt } from "./firestore";
import { loadQuestionsFromFirestore } from "./questionsRepo";
import FeedbackModal from "./components/FeedbackModal";

type Stage = "start" | "quiz" | "result" | "error" | "loading";
type FeedbackKind = "correct" | "wrong" | "skip";

const DEFAULT_FEEDBACK = {
    correct: "Correct. Good pick — keep going.",
    wrong: "Wrong answer. Don’t worry, next question.",
    skip: "Question skipped. Moving on.",
};

function correctAnswerText(q: QuizQuestion): string {
    return q.options.find((o) => o.id === q.correctOptionId)?.text ?? q.correctOptionId;
}

// function buildFeedback(q: QuizQuestion, kind: FeedbackKind) {
//   if (kind === "skip") {
//     return {
//       kind,
//       title: "Skipped",
//       message: q.feedbackSkip || DEFAULT_FEEDBACK.skip,
//       secondary: q.explanation,
//     };
//   }

//   if (kind === "correct") {
//     return {
//       kind,
//       title: "Correct",
//       message: q.feedbackCorrect || DEFAULT_FEEDBACK.correct,
//       secondary: q.explanation,
//     };
//   }

//   // wrong (NO correct answer shown)
//   return {
//     kind,
//     title: "Wrong",
//     message: q.feedbackWrong || DEFAULT_FEEDBACK.wrong,
//     secondary: q.explanation,
//   };
// }


function buildFeedback(q: QuizQuestion, kind: FeedbackKind) {
    if (kind === "skip") {
        return {
            kind,
            title: "Skipped",
            message: q.feedbackSkip || DEFAULT_FEEDBACK.skip,
            secondary: q.explanation,
        };
    }

    if (kind === "correct") {
        return {
            kind,
            title: "Correct",
            message: q.feedbackCorrect || DEFAULT_FEEDBACK.correct,
            secondary: q.explanation,
        };
    }

    // wrong
    const ca = correctAnswerText(q);
    const secondary = `Correct answer: ${ca}${q.explanation ? ` • ${q.explanation}` : ""}`;
    return {
        kind,
        title: "Wrong",
        message: q.feedbackWrong || DEFAULT_FEEDBACK.wrong,
        secondary,
    };
}

export default function App() {
    const [stage, setStage] = useState<Stage>("loading");
    const [loadError, setLoadError] = useState<string>("");

    const [quizVersion, setQuizVersion] = useState<string>("firestore-v1");
    const [questions, setQuestions] = useState<QuizQuestion[]>([]);

    const [playerName, setPlayerName] = useState<string>("");
    const [sessionId, setSessionId] = useState<string>(uuidLike());

    const [index, setIndex] = useState<number>(0);
    const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
    const [answers, setAnswers] = useState<AnswerEvent[]>([]);
    const [submitting, setSubmitting] = useState<boolean>(false);

    // Feedback modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [feedbackKind, setFeedbackKind] = useState<FeedbackKind>("correct");
    const [feedbackTitle, setFeedbackTitle] = useState("");
    const [feedbackMessage, setFeedbackMessage] = useState("");
    const [feedbackSecondary, setFeedbackSecondary] = useState<string | undefined>(undefined);

    const currentQuestion = questions[index];

    useEffect(() => {
        (async () => {
            try {
                // Anonymous auth is silent; keeps access consistent and lets you tighten reads later if needed.
                await ensureAnonymousAuth();

                const { version, questions } = await loadQuestionsFromFirestore();
                setQuizVersion(version);
                setQuestions(questions);
                setStage("start");
            } catch (e: any) {
                setLoadError(e?.message ?? "Failed to load quiz");
                setStage("error");
            }
        })();
    }, []);

    const summary: AttemptSummary | null = useMemo(() => {
        if (questions.length === 0) return null;
        if (answers.length === 0) return {
            correct: 0,
            incorrect: 0,
            skipped: 0,
            total: questions.length,
            scorePct: 0,
        };

        const correct = answers.filter((a) => a.isCorrect && !a.skipped).length;
        const skipped = answers.filter((a) => a.skipped).length;
        const incorrect = answers.length - correct - skipped;
        const total = questions.length;
        const scorePct = total === 0 ? 0 : Math.round((correct / total) * 100);

        return { correct, incorrect, skipped, total, scorePct };
    }, [answers, questions.length]);

    function startGame() {
        const finalName = clampName(playerName) || randomPlayerName();
        setPlayerName(finalName);

        setSessionId(uuidLike());
        setAnswers([]);
        setIndex(0);
        setSelectedOptionId(null);

        // reset modal state
        setModalOpen(false);
        setFeedbackKind("correct");
        setFeedbackTitle("");
        setFeedbackMessage("");
        setFeedbackSecondary(undefined);

        setStage("quiz");
    }

    function openFeedback(q: QuizQuestion, kind: FeedbackKind) {
        const fb = buildFeedback(q, kind);
        setFeedbackKind(fb.kind);
        setFeedbackTitle(fb.title);
        setFeedbackMessage(fb.message);
        setFeedbackSecondary(fb.secondary);
        setModalOpen(true);
    }

    function submitCurrentAnswerWithFeedback() {
        if (!currentQuestion || !selectedOptionId || modalOpen) return;

        const isCorrect = selectedOptionId === currentQuestion.correctOptionId;

        const event: AnswerEvent = {
            questionId: currentQuestion.id,
            selectedOptionId,
            skipped: false,
            isCorrect,
            answeredAtIso: new Date().toISOString(),
        };

        setAnswers((prev) => [...prev, event]);
        openFeedback(currentQuestion, isCorrect ? "correct" : "wrong");
    }

    function skipCurrentQuestionWithFeedback() {
        if (!currentQuestion || modalOpen) return;

        const event: AnswerEvent = {
            questionId: currentQuestion.id,
            selectedOptionId: null,
            skipped: true,
            isCorrect: false,
            answeredAtIso: new Date().toISOString(),
        };

        setAnswers((prev) => [...prev, event]);
        openFeedback(currentQuestion, "skip");
    }

    function advanceAfterModal() {
        setModalOpen(false);
        setSelectedOptionId(null);

        const next = index + 1;
        if (next >= questions.length) {
            setStage("result");
        } else {
            setIndex(next);
        }
    }

    async function finalizeAndSubmit() {
        if (!summary) return;
        setSubmitting(true);
        try {
            await ensureAnonymousAuth();

            const record: AttemptRecord = {
                quizVersion,
                playerName,
                sessionId,
                createdAtClientIso: new Date().toISOString(),
                summary,
                answers,
            };

            await submitAttempt(record);
        } catch {
            // Submission failure should not break results.
        } finally {
            setSubmitting(false);
        }
    }

    useEffect(() => {
        if (stage === "result") void finalizeAndSubmit();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stage]);

    if (stage === "loading") {
        return (
            <Shell>
                <Card>Loading quiz…</Card>
            </Shell>
        );
    }

    if (stage === "error") {
        return (
            <Shell>
                <Card>
                    <div className="text-lg font-semibold">Could not start</div>
                    <div className="mt-2 text-sm text-slate-600">{loadError}</div>
                    <div className="mt-4 text-sm text-slate-600">
                        Check Firestore has an <code className="px-1 py-0.5 bg-slate-100 rounded">questions</code>{" "}
                        collection and documents with <code className="px-1 py-0.5 bg-slate-100 rounded">isActive=true</code>.
                    </div>
                </Card>
            </Shell>
        );
    }

    if (stage === "start") {
        return (
            <Shell>
                <Card>
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-slate-900 text-white grid place-items-center font-bold">
                            Q
                        </div>
                        <div>
                            <div className="text-xl font-semibold">Quiz Game</div>
                            <div className="text-sm text-slate-600">
                                Answer questions one by one. Feedback pops up after each action.
                            </div>
                        </div>
                    </div>

                    <div className="mt-6">
                        <label className="text-sm font-medium text-slate-700">Your name</label>
                        <input
                            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:ring-2 focus:ring-slate-900"
                            placeholder="Enter name (or leave blank)"
                            value={playerName}
                            onChange={(e) => setPlayerName(e.target.value)}
                        />
                        <div className="mt-2 text-xs text-slate-500">If blank, we’ll assign a random name.</div>
                    </div>

                    <div className="mt-6 flex items-center justify-between">
                        <div className="text-sm text-slate-600">
                            Questions: <span className="font-semibold text-slate-900">{questions.length}</span>
                        </div>
                        <button
                            className="rounded-xl bg-slate-900 px-5 py-3 text-white font-medium hover:bg-slate-800 active:bg-slate-950 disabled:opacity-50"
                            onClick={startGame}
                            disabled={questions.length === 0}
                        >
                            Start
                        </button>
                    </div>
                </Card>
            </Shell>
        );
    }

    if (stage === "quiz") {
        if (!currentQuestion) {
            return (
                <Shell>
                    <Card>No questions available.</Card>
                </Shell>
            );
        }

        const progressPct = Math.round(((index + 1) / questions.length) * 100);

        // Accent styling for modal
        const accent = (() => {
            if (feedbackKind === "correct") {
                return {
                    ring: "ring-green-200",
                    iconBg: "bg-green-600",
                    titleText: "text-green-700",
                    icon: <CheckCircle2 size={20} className="text-white" />,
                };
            }
            if (feedbackKind === "wrong") {
                return {
                    ring: "ring-red-200",
                    iconBg: "bg-red-600",
                    titleText: "text-red-700",
                    icon: <XCircle size={20} className="text-white" />,
                };
            }
            return {
                ring: "ring-amber-200",
                iconBg: "bg-amber-600",
                titleText: "text-amber-700",
                icon: <SkipForward size={20} className="text-white" />,
            };
        })();

        return (
            <Shell>
                <Card>
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <div className="text-sm text-slate-600">
                                Player: <span className="font-semibold text-slate-900">{playerName}</span>
                            </div>
                            <div className="mt-1 text-lg font-semibold">
                                Question {index + 1} of {questions.length}
                            </div>
                        </div>
                        <div className="text-sm text-slate-600">{progressPct}%</div>
                    </div>

                    <div className="mt-3 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-slate-900" style={{ width: `${progressPct}%` }} />
                    </div>

                    <div className="mt-6 text-lg font-semibold text-slate-900">{currentQuestion.prompt}</div>

                    <div className="mt-5 grid gap-3">
                        {currentQuestion.options.map((opt) => {
                            const active = selectedOptionId === opt.id;
                            return (
                                <button
                                    key={opt.id}
                                    className={[
                                        "text-left rounded-xl border px-4 py-3 transition",
                                        active ? "border-slate-900 bg-slate-50" : "border-slate-200 hover:bg-slate-50",
                                    ].join(" ")}
                                    onClick={() => setSelectedOptionId(opt.id)}
                                    disabled={modalOpen}
                                >
                                    <div className="flex items-start gap-3">
                                        <div
                                            className={[
                                                "mt-0.5 h-5 w-5 rounded-full border grid place-items-center",
                                                active ? "border-slate-900" : "border-slate-300",
                                            ].join(" ")}
                                        >
                                            {active ? <div className="h-2.5 w-2.5 rounded-full bg-slate-900" /> : null}
                                        </div>
                                        <div className="text-slate-900">{opt.text}</div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    <div className="mt-6 flex flex-wrap gap-3 justify-end">
                        <button
                            className="rounded-xl border border-slate-200 px-4 py-3 text-slate-700 hover:bg-slate-50 flex items-center gap-2 disabled:opacity-50"
                            onClick={skipCurrentQuestionWithFeedback}
                            disabled={modalOpen}
                        >
                            <SkipForward size={18} />
                            Skip
                        </button>

                        <button
                            className="rounded-xl bg-slate-900 px-5 py-3 text-white font-medium hover:bg-slate-800 active:bg-slate-950 disabled:opacity-50 disabled:cursor-not-allowed"
                            onClick={submitCurrentAnswerWithFeedback}
                            disabled={!selectedOptionId || modalOpen}
                        >
                            Submit
                        </button>
                    </div>

                    <FeedbackModal
                        open={modalOpen}
                        title={
                            <div className="flex items-center gap-3">
                                <div className={`h-10 w-10 rounded-xl ${accent.iconBg} grid place-items-center`}>
                                    {accent.icon}
                                </div>
                                <div className={`text-lg font-semibold ${accent.titleText}`}>{feedbackTitle}</div>
                            </div>
                        }
                        message={feedbackMessage}
                        secondary={feedbackSecondary}
                        buttonText={index + 1 >= questions.length ? "Finish" : "Next"}
                        onNext={advanceAfterModal}
                        ringClassName={accent.ring}
                    />
                </Card>
            </Shell>
        );
    }

    // result
    if (!summary) {
        return (
            <Shell>
                <Card>No results.</Card>
            </Shell>
        );
    }

    return (
        <Shell>
            <Card>
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-slate-900 text-white grid place-items-center">
                        <Trophy size={20} />
                    </div>
                    <div>
                        <div className="text-xl font-semibold">Results</div>
                        <div className="text-sm text-slate-600">
                            Player: <span className="font-semibold text-slate-900">{playerName}</span>
                        </div>
                    </div>
                </div>

                <div className="mt-6 grid gap-3">
                    <StatRow icon={<CheckCircle2 size={18} />} label="Correct" value={summary.correct} />
                    <StatRow icon={<XCircle size={18} />} label="Incorrect" value={summary.incorrect} />
                    <StatRow icon={<SkipForward size={18} />} label="Skipped" value={summary.skipped} />
                </div>

                <div className="mt-6 rounded-xl border border-slate-200 p-4 bg-slate-50">
                    <div className="text-sm text-slate-600">Overall score</div>
                    <div className="mt-1 text-3xl font-bold text-slate-900">{summary.scorePct}%</div>
                    <div className="mt-1 text-sm text-slate-600">
                        {summary.correct} / {summary.total} correct
                    </div>
                </div>

                <div className="mt-6 flex items-center justify-between">
                    <div className="text-xs text-slate-500">{submitting ? "Saving attempt…" : "Attempt saved."}</div>

                    <button
                        className="rounded-xl bg-slate-900 px-5 py-3 text-white font-medium hover:bg-slate-800 active:bg-slate-950"
                        onClick={() => {
                            setPlayerName("");
                            setStage("start");
                        }}
                    >
                        Play again
                    </button>
                </div>
            </Card>
        </Shell>
    );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {children}
        <div className="mt-8 text-center text-xs text-slate-400">
          Built for Vercel • Firestore logging enabled
        </div>
      </div>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
    return <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">{children}</div>;
}

function StatRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
    return (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-slate-700">
                {icon}
                <span className="font-medium">{label}</span>
            </div>
            <div className="text-slate-900 font-semibold">{value}</div>
        </div>
    );
}
