import admin from "firebase-admin";

const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!credPath) {
  console.error("ERROR: Set GOOGLE_APPLICATION_CREDENTIALS to your serviceAccount.json path.");
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.applicationDefault(),
});

const db = admin.firestore();

const questions = [
  {
    id: "q1",
    prompt: "Who is more dramatic?",
    options: [
      { id: "a", text: "Me" },
      { id: "b", text: "You" },
      { id: "c", text: "Equal competition 🎭" }
    ],
    correctOptionId: "b",
    feedbackCorrect: "❤️",
    feedbackWrong:  "Kill you after the test",
    feedbackSkip: "Skipping already? Suspicious 😏",
    order: 1,
    isActive: true
  },
  {
    id: "q2",
    prompt: "Who eats more on date?",
    options: [
      { id: "a", text: "Me" },
      { id: "b", text: "You" },
      { id: "c", text: "Food disappears mysteriously 👀" }
    ],
    correctOptionId: "a",
    feedbackCorrect: "❤️",
    feedbackWrong:  "Kill you after the test",
    feedbackSkip: "Avoiding the truth? 👀",
    order: 2,
    isActive: true
  },
  {
    id: "q3",
    prompt: "Valentine’s gift budget?",
    options: [
      { id: "a", text: "500" },
      { id: "b", text: "1000" },
      { id: "c", text: "5000" },
      { id: "d", text: "“Baby tum hi meri gift ho” (cheap answer 😭)" }
    ],
    correctOptionId: "d",
    feedbackCorrect: "❤️ Smooth operator 😌",
    feedbackWrong:  "Kill you after the test",
    feedbackSkip: "Budget confidential? 😏",
    order: 3,
    isActive: true
  },
  {
    id: "q4",
    prompt: "When I get ready for 2 hours, you say:",
    options: [
      { id: "a", text: "You look nice 🙂" },
      { id: "b", text: "You look beautiful 😍" },
      { id: "c", text: "Worth the wait 😌" },
      { id: "d", text: "Silent stare because speechless 👀" }
    ],
    correctOptionId: "c",
    feedbackCorrect: "❤️ Smart answer.",
    feedbackWrong:  "Kill you after the test",
    feedbackSkip: "Risky move 😬",
    order: 4,
    isActive: true
  },
  {
    id: "q5",
    prompt: "If I steal your fries… you:",
    options: [
      { id: "a", text: "Fight for them 🍟" },
      { id: "b", text: "Order extra" },
      { id: "c", text: "Say 'all yours baby'" },
      { id: "d", text: "Cry inside 😭" }
    ],
    correctOptionId: "c",
    feedbackCorrect: "❤️ That’s the spirit.",
    feedbackWrong:  "Kill you after the test",
    feedbackSkip: "Fries are serious business 😤",
    order: 5,
    isActive: true
  },
  {
    id: "q6",
    prompt: "My mood swings are like:",
    options: [
      { id: "a", text: "Weather forecast 🌦️" },
      { id: "b", text: "Roller coaster 🎢" },
      { id: "c", text: "Netflix drama 🎬" },
      { id: "d", text: "Your fault somehow 😏" }
    ],
    correctOptionId: "d",
    feedbackCorrect: "❤️ You understand.",
    feedbackWrong:  "Kill you after the test",
    feedbackSkip: "Avoiding responsibility? 😌",
    order: 6,
    isActive: true
  },
  {
    id: "q7",
    prompt: "Who loves more?",
    options: [
      { id: "a", text: "Me obviously 💅" },
      { id: "b", text: "You (trying hard)" },
      { id: "c", text: "Equal" },
      { id: "d", text: "Depends who is angry" }
    ],
    correctOptionId: "c",
    feedbackCorrect: "❤️ Balanced love.",
    feedbackWrong:  "Kill you after the test",
    feedbackSkip: "Diplomatic move 😏",
    order: 7,
    isActive: true
  },
  {
    id: "q8",
    prompt: "If I say “Do whatever you want”… you should:",
    options: [
      { id: "a", text: "Do whatever I want 😎" },
      { id: "b", text: "Ask 17 times for confirmation" },
      { id: "c", text: "Sit quietly" },
      { id: "d", text: "Cancel all plans immediately 😌" }
    ],
    correctOptionId: "d",
    feedbackCorrect: "❤️ Survival instincts strong.",
    feedbackWrong:  "Kill you after the test",
    feedbackSkip: "Dangerous territory 😅",
    order: 8,
    isActive: true
  },
  {
    id: "q9",
    prompt: "Your biggest fear in this relationship:",
    options: [
      { id: "a", text: "Losing me 😌" },
      { id: "b", text: "Making me angry 😭" },
      { id: "c", text: "Reading my 'hmm' text" },
      { id: "d", text: "All of the above 💀" }
    ],
    correctOptionId: "d",
    feedbackCorrect: "❤️ Honest answer.",
    feedbackWrong:  "Kill you after the test",
    feedbackSkip: "Hmm suspicious 👀",
    order: 9,
    isActive: true
  },
  {
    id: "q10",
    prompt: "When did I first fall for you?",
    options: [
      { id: "a", text: "15 December 2020" },
      { id: "b", text: "3 January 2021" },
      { id: "c", text: "1 February 2021" },
      { id: "d", text: "I don’t remember" }
    ],
    correctOptionId: "c",
    feedbackCorrect: "❤️ Good memory.",
    feedbackWrong:  "Kill you after the test",
    feedbackSkip: "Memory issues already? 😏",
    order: 10,
    isActive: true
  },
  {
    id: "q11",
    prompt: "What is the gift that I bought on first meet?",
    options: [
      { id: "a", text: "Chocolate" },
      { id: "b", text: "Perfume" },
      { id: "c", text: "Hoodie" },
      { id: "d", text: "Nothing" }
    ],
    correctOptionId: "b",
    feedbackCorrect: "❤️ You remember.",
    feedbackWrong:  "Kill you after the test",
    feedbackSkip: "Selective memory 😌",
    order: 11,
    isActive: true
  },
  {
    id: "q12",
    prompt: "Will you be my valentine?",
    options: [
      { id: "a", text: "Yes" },
      { id: "b", text: "No" }
    ],
    correctOptionId: "a",
    feedbackCorrect: "Yay! You're My Valentine! 💖 Thank you for making my day special!",
    feedbackWrong: "Invalid choice. System has detected you are already my Valentine 😌",
    feedbackSkip: "No skipping this one 😌",
    order: 12,
    isActive: true
  }
];

async function run() {
  const batch = db.batch();

  for (const q of questions) {
    const { id, ...data } = q;
    const ref = db.collection("questions").doc(id);
    batch.set(ref, data, { merge: true });
  }

  await batch.commit();
  console.log(`Seeded ${questions.length} questions into Firestore collection: questions`);
}

run().catch((e) => {
  console.error("Seed failed:", e);
  process.exit(1);
});
