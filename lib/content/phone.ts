// Phone messages (local fallback; the AI adds fresh ones in Phase 4).
// Each has 3 replies: one good (bonus energy), one ok, one cringe. Order is shuffled by the panel.

export type ReplyQuality = "good" | "ok" | "cringe";

export interface PhoneMessage {
  from: string;
  text: string;
  replies: { text: string; quality: ReplyQuality }[];
}

export const PHONE_MESSAGES: PhoneMessage[] = [
  { from: "Mom 👩", text: "beta did you eat?", replies: [
    { text: "yes mumma, dal chawal 🍛", quality: "good" },
    { text: "will eat soon", quality: "ok" },
    { text: "seen", quality: "cringe" },
  ] },
  { from: "Mom 👩", text: "call me when free. it's urgent", replies: [
    { text: "calling after class ❤️", quality: "good" },
    { text: "what happened?", quality: "ok" },
    { text: "k", quality: "cringe" },
  ] },
  { from: "Bestie 🫶", text: "canteen in 10? i'm buying", replies: [
    { text: "say less, omw 🏃", quality: "good" },
    { text: "maybe later", quality: "ok" },
    { text: "who is this", quality: "cringe" },
  ] },
  { from: "Bestie 🫶", text: "i failed the quiz 😭", replies: [
    { text: "it's one quiz, we go again 💪", quality: "good" },
    { text: "oof", quality: "ok" },
    { text: "i got full marks lol", quality: "cringe" },
  ] },
  { from: "Group chat 👥", text: "who's doing the ppt??", replies: [
    { text: "i'll do slides 1-5 👍", quality: "good" },
    { text: "not me", quality: "ok" },
    { text: "*leaves group*", quality: "cringe" },
  ] },
  { from: "Group chat 👥", text: "sir said test is tomorrow 💀", replies: [
    { text: "library at 6? let's lock in", quality: "good" },
    { text: "we're so cooked", quality: "ok" },
    { text: "what test", quality: "cringe" },
  ] },
  { from: "Crush 💘", text: "hey, do you have the notes?", replies: [
    { text: "yep, sending now 📄", quality: "good" },
    { text: "some of them", quality: "ok" },
    { text: "notes? i AM the notes 😏", quality: "cringe" },
  ] },
  { from: "Crush 💘", text: "that lecture was so boring lol", replies: [
    { text: "fr, coffee after? ☕", quality: "good" },
    { text: "yeah", quality: "ok" },
    { text: "i actually loved it nerd emoji 🤓", quality: "cringe" },
  ] },
  { from: "Roommate 🛏️", text: "bro did you take my charger", replies: [
    { text: "yes, returning tonight sorry 🙏", quality: "good" },
    { text: "maybe", quality: "ok" },
    { text: "what charger 👀", quality: "cringe" },
  ] },
  { from: "Dad 👨", text: "how are studies going?", replies: [
    { text: "good papa, exams soon 📚", quality: "good" },
    { text: "fine", quality: "ok" },
    { text: "send money pls", quality: "cringe" },
  ] },
  { from: "Senior 🧑‍🎓", text: "want last year's papers?", replies: [
    { text: "yes please, you're a legend 🙌", quality: "good" },
    { text: "sure", quality: "ok" },
    { text: "nah i'm built different", quality: "cringe" },
  ] },
  { from: "Bestie 🫶", text: "rate my outfit 1-10 📸", replies: [
    { text: "11/10 main character fr ✨", quality: "good" },
    { text: "7", quality: "ok" },
    { text: "mid", quality: "cringe" },
  ] },
];
