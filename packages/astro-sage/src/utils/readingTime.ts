const segmenter = new Intl.Segmenter("zh", { granularity: "word" });

/** Estimated minutes to read prose at ~230 words per minute. */
export function readingTime(markdown: string | undefined): number {
  const prose = (markdown ?? "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/<[^>]+>/g, " ");
  let words = 0;
  for (const segment of segmenter.segment(prose)) {
    if (segment.isWordLike) words++;
  }
  return Math.max(1, Math.round(words / 230));
}
