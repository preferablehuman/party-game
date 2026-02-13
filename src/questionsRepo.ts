import { collection, getDocs } from "firebase/firestore";
import { db } from "./firebase";
import type { QuizQuestion } from "./types";

export async function loadQuestionsFromFirestore(): Promise<{ version: string; questions: QuizQuestion[] }> {
  const version = "firestore-v1";

  const snap = await getDocs(collection(db, "questions"));

  let questions: QuizQuestion[] = snap.docs.map((d) => {
    const data = d.data() as any;
    return {
      id: d.id,
      prompt: data.prompt,
      options: data.options ?? [],
      correctOptionId: data.correctOptionId,
      explanation: data.explanation,
      order: data.order,
      isActive: data.isActive,
      feedbackCorrect: data.feedbackCorrect,
      feedbackWrong: data.feedbackWrong,
      feedbackSkip: data.feedbackSkip,
    };
  });

  // default isActive = true if missing
  questions = questions.filter((q) => q.isActive !== false);

  // default order = 999999 if missing
  questions.sort((a, b) => (a.order ?? 999999) - (b.order ?? 999999));

  return { version, questions };
}
