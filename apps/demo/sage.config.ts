import { defineSageConfig } from "astro-sage";

export default defineSageConfig({
  site: {
    url: process.env.PAGES_URL ?? "http://localhost:4321/",
    title: "哥斯拉笔记",
    description: "Scudlen 的学习笔记、踩坑记录和技术实验。",
    author: "Scudlen",
    profile: "https://github.com/Scudlen7",
    lang: "zh-cn",
    timezone: "Asia/Shanghai",
  },
  home: {
    intro: "把学过的东西写清楚，才算真的学会了。",
    introEn:
      "I know I’ve learned something when I can explain it clearly in writing.",
  },
  comments: {
    provider: "utterances",
    repo: "Scudlen7/godzilla-blog",
    theme: { dark: "github-dark" },
  },
  socials: [
    {
      name: "github",
      url: "https://github.com/Scudlen7",
      linkTitle: "Scudlen · GitHub",
    },
  ],
  posts: { perPage: 8, perIndex: 6 },
  features: {
    showBackButton: false,
    search: "pagefind",
  },
});
