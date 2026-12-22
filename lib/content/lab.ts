// Lab: 5 lines of code, exactly one has a bug. `bug` is the 0-based line index.
// Easy ones are given in Fest week and with the Study group perk; hard ones in Finals.

export interface LabSnippet {
  lines: [string, string, string, string, string];
  bug: number;
}

export const LAB_EASY: LabSnippet[] = [
  { lines: ["let total = 0;", "for (let i = 0; i < 5; i++) {", "  total += i", "}", "console.log(totl);"], bug: 4 },
  { lines: ["def greet(name):", "    msg = 'hi ' + name", "    return msg", "", "print(greet('bro')"], bug: 4 },
  { lines: ["const nums = [1, 2, 3];", "const sum = nums.reduce((a, b) => a + b, 0);", "if (sum = 6) {", "  console.log('ok');", "}"], bug: 2 },
  { lines: ["x = 10", "y = 0", "if y != 0:", "    print(x / y)", "pritn('done')"], bug: 4 },
  { lines: ["int main() {", "  int a = 5;", "  int b = 7", "  printf(\"%d\", a + b);", "  return 0;"], bug: 2 },
  { lines: ["const user = { name: 'Riya' };", "const greeting = 'hi ' + user.name;", "console.log(greting);", "", "// done"], bug: 2 },
  { lines: ["marks = [80, 90, 70]", "avg = sum(marks) / len(marks)", "if avg > 75", "    print('pass')", "print(avg)"], bug: 2 },
];

export const LAB_HARD: LabSnippet[] = [
  { lines: ["function last(arr) {", "  return arr[arr.length];", "}", "", "last([1, 2, 3]);"], bug: 1 },
  { lines: ["for (let i = 0; i <= arr.length; i++) {", "  total += arr[i];", "}", "const avg = total / arr.length;", "return avg;"], bug: 0 },
  { lines: ["def fact(n):", "    if n == 0:", "        return 1", "    return n * fact(n)", "print(fact(5))"], bug: 3 },
  { lines: ["const a = '5';", "const b = 3;", "const sum = Number(a) + b;", "if (sum === '8') {", "  win();"], bug: 3 },
  { lines: ["nums = [3, 1, 2]", "nums = nums.sort()", "print(nums[0])", "", "# expect 1"], bug: 1 },
  { lines: ["let count = 0;", "button.onclick = () => {", "  count + 1;", "  label.textContent = count;", "};"], bug: 2 },
  { lines: ["def is_even(n):", "    return n % 2 == 1", "", "print(is_even(4))", "# expect True"], bug: 1 },
];
