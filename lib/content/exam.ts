// Finals MCQs. `answer` is the 0-based index of the right option. Kept short: you read them under pressure.

export interface ExamQuestion {
  q: string;
  options: [string, string, string, string];
  answer: number;
}

export const EXAM_QUESTIONS: ExamQuestion[] = [
  { q: "Binary of 5?", options: ["101", "110", "111", "100"], answer: 0 },
  { q: "HTML stands for HyperText ___ Language", options: ["Making", "Markup", "Modern", "Main"], answer: 1 },
  { q: "Stack order?", options: ["FIFO", "Random", "LIFO", "Sorted"], answer: 2 },
  { q: "√144 = ?", options: ["11", "14", "13", "12"], answer: 3 },
  { q: "Which one is a database?", options: ["PostgreSQL", "Figma", "Chrome", "Excel"], answer: 0 },
  { q: "CPU stands for Central ___ Unit", options: ["Power", "Processing", "Program", "Print"], answer: 1 },
  { q: "Binary search needs the list to be…", options: ["empty", "short", "sorted", "reversed"], answer: 2 },
  { q: "15% of 200?", options: ["15", "20", "25", "30"], answer: 3 },
  { q: "Speed of light ≈ ? km/s", options: ["300,000", "3,000", "30", "3 million"], answer: 0 },
  { q: "H₂O is…", options: ["salt", "water", "oxygen", "sugar"], answer: 1 },
  { q: "Big-O of binary search?", options: ["O(n)", "O(n²)", "O(log n)", "O(1)"], answer: 2 },
  { q: "Newton's 2nd law: F = ?", options: ["mv", "m/a", "mgh", "ma"], answer: 3 },
  { q: "Git command to save changes locally?", options: ["commit", "push", "clone", "fetch"], answer: 0 },
  { q: "7 × 8 = ?", options: ["54", "56", "58", "64"], answer: 1 },
  { q: "Which is NOT a programming language?", options: ["Python", "Rust", "HTTP", "Go"], answer: 2 },
  { q: "1 byte = ? bits", options: ["2", "4", "16", "8"], answer: 3 },
  { q: "Derivative of x²?", options: ["2x", "x", "x³/3", "2"], answer: 0 },
  { q: "RAM is ___ memory", options: ["permanent", "volatile", "optical", "magnetic"], answer: 1 },
  { q: "Queue order?", options: ["LIFO", "Random", "FIFO", "Sorted"], answer: 2 },
  { q: "Capital of Japan?", options: ["Osaka", "Kyoto", "Seoul", "Tokyo"], answer: 3 },
];
