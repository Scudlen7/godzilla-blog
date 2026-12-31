import assert from "node:assert/strict";
import { test } from "node:test";
import { readingTime } from "./readingTime.ts";

test("counts Chinese and English words without requiring spaces", () => {
  assert.equal(readingTime("文章。".repeat(460)), 2);
  assert.equal(readingTime("阅读。".repeat(230) + "blog ".repeat(230)), 2);
  assert.equal(readingTime("blog ".repeat(460)), 2);
});

test("keeps the one-minute minimum and excludes fenced code", () => {
  assert.equal(readingTime(undefined), 1);
  assert.equal(readingTime("```js\n" + "let x = 1;\n".repeat(500) + "```"), 1);
});
