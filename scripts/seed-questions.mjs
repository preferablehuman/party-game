import admin from "firebase-admin";

const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!serviceAccountPath) {
  console.error("Set GOOGLE_APPLICATION_CREDENTIALS to your serviceAccount.json path");
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.applicationDefault(),
});

const db = admin.firestore();

const questions = [
  {
    id: "q1",
    prompt: "Which HTTP method is typically used to retrieve data?",
    options: [
      { id: "a", text: "GET" },
      { id: "b", text: "POST" },
      { id: "c", text: "PUT" },
      { id: "d", text: "DELETE" },
    ],
    correctOptionId: "a",
    explanation: "GET retrieves data without changing server state.",
    feedbackCorrect: "Correct — GET is the standard method for reads.",
    feedbackWrong: "Wrong — think of the method used for fetching resources.",
    feedbackSkip: "Skipped. Next one.",
    order: 1,
    isActive: true,
  },
  {
    id: "q2",
    prompt: "In Java, which keyword is used to inherit a class?",
    options: [
      { id: "a", text: "implements" },
      { id: "b", text: "extends" },
      { id: "c", text: "inherits" },
      { id: "d", text: "super" },
    ],
    correctOptionId: "b",
    explanation: "`extends` creates class inheritance in Java.",
    feedbackCorrect: "Correct — `extends` is for inheritance.",
    feedbackWrong: "Wrong — `implements` is for interfaces.",
    feedbackSkip: "Skipped. Keep moving.",
    order: 2,
    isActive: true,
  },
  {
    id: "q3",
    prompt: "Which data structure follows FIFO?",
    options: [
      { id: "a", text: "Stack" },
      { id: "b", text: "Queue" },
      { id: "c", text: "Tree" },
      { id: "d", text: "Graph" },
    ],
    correctOptionId: "b",
    explanation: "FIFO = First-In-First-Out, which is a queue.",
    // omit feedback* on purpose to test your app’s default fallback messages
    order: 3,
    isActive: true,
  },
];

async function run() {
  const batch = db.batch();
  for (const q of questions) {
    const ref = db.collection("questions").doc(q.id);
    batch.set(ref, q, { merge: true });
  }
  await batch.commit();
  console.log(`Seeded ${questions.length} questions into collection "questions".`);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
