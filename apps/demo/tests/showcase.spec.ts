import { test, expect } from "@playwright/test";

test("互动首页连接中英文博客和关于页面", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "哥斯拉笔记" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "进入博客" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "最近文章" })).toBeVisible();
  const firstPost = page.locator("main a:has(h3)").first();
  const title = await firstPost.getByRole("heading").innerText();
  await firstPost.click();
  await expect(
    page.getByRole("heading", { name: title, level: 1 })
  ).toBeVisible();

  await page.goto("/");
  await expect(page.locator(".links")).toHaveCSS("opacity", "1");
  await page.getByRole("link", { name: "English" }).click();
  await expect(
    page.getByRole("heading", { name: "Godzilla Notes" })
  ).toBeVisible();
  await expect(page.locator(".actions")).toHaveCSS("opacity", "1");
  await page.getByRole("link", { name: "Enter the blog" }).click();
  await expect(page).toHaveURL(/\/en\/blog\/$/);
  await expect(
    page.getByRole("heading", { name: "Recent Posts" })
  ).toBeVisible();

  await page.goto("/en/");
  await expect(page.locator(".actions")).toHaveCSS("opacity", "1");
  await page.getByRole("link", { name: "About me" }).click();
  await expect(page.getByRole("heading", { name: "About" })).toBeVisible();
});

test("网格响应指针或触摸，并遵循减少动态效果设置", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const canvas = page.locator("[data-membrane] canvas");
  await expect(canvas).toBeVisible();
  const viewport = page.viewportSize()!;
  const x = Math.round(viewport.width * 0.23);
  const y = Math.round(viewport.height * 0.24);
  const peakOpacity = () =>
    canvas.evaluate(
      (element: HTMLCanvasElement, { x, y }) => {
        const pixels = element
          .getContext("2d")!
          .getImageData(
            (x - 72) * devicePixelRatio,
            (y - 72) * devicePixelRatio,
            144 * devicePixelRatio,
            144 * devicePixelRatio
          ).data;
        let peak = 0;
        for (let i = 3; i < pixels.length; i += 4)
          peak = Math.max(peak, pixels[i]);
        return peak;
      },
      { x, y }
    );

  await expect.poll(peakOpacity).toBeGreaterThan(0);
  const resting = await peakOpacity();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(canvas).toHaveCSS("animation-name", "canvas-in");
  const touch = isMobile ? await page.context().newCDPSession(page) : undefined;
  if (touch) {
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
  } else {
    await page.mouse.move(x, y);
  }
  try {
    await expect
      .poll(peakOpacity, { intervals: [25, 50, 100] })
      .toBeGreaterThan(resting + 15);
  } finally {
    if (touch)
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(canvas).toHaveCSS("animation-name", "none");
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(peakOpacity).toBeGreaterThan(0);
  const staticOpacity = await peakOpacity();
  if (isMobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await page.evaluate(
    () =>
      new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      )
  );
  expect(await peakOpacity()).toBe(staticOpacity);
});

test("在当前页面切换中英文界面", async ({ page }) => {
  await page.goto("/about/");
  await expect(page.getByRole("heading", { name: "关于" })).toBeVisible();
  await page.getByRole("link", { name: "English", exact: true }).click();
  await expect(page.getByRole("heading", { name: "About" })).toBeVisible();
  await page.getByRole("link", { name: "简体中文", exact: true }).click();
  await expect(page.getByRole("heading", { name: "关于" })).toBeVisible();
});

test("博客目录保留主题、语言和标签入口", async ({ page, isMobile }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/blog/");
  const theme = page.getByRole("button", { name: "切换主题" });
  await expect(theme).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("main h1")).toHaveText("哥斯拉笔记");
  await expect(page.locator("main h3").first()).toBeInViewport();
  await theme.click();
  await expect(theme).toHaveAttribute("aria-pressed", "false");
  if (isMobile) {
    const menu = page.locator("header summary");
    await menu.click();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
    await menu.click();
  }
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/blog\/$/);
  await expect(page.locator("main h1")).toHaveText("Godzilla Notes");
  await expect(page.locator("#theme-btn")).toHaveAttribute(
    "aria-pressed",
    "false"
  );
  await page.locator('main a[href*="/tags/"]').first().click();
  await expect(page).toHaveURL(/\/en\/tags\/[^/]+\/$/);
});

test("目录和正文在默认、浅色和深色模式下保持同一底色", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  const dark = "rgb(8, 8, 10)";
  const light = "rgb(250, 249, 246)";
  const background = async (color: string) => {
    await expect(page.locator("body")).toHaveCSS("background-color", color);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
      "content",
      color
    );
  };
  const post = "/posts/text-to-image-prompt-tips/";
  await page.goto("/blog/");
  await background(dark);
  await page.locator(`main a[href="${post}"]`).click();
  await expect(page).toHaveURL(post);
  await background(dark);
  await page.locator("#theme-btn").click();
  await background(light);
  if (isMobile) await page.locator("header summary").click();
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(`/en${post}`);
  await background(light);
  if (isMobile) await page.locator("header summary").click();
  await page.getByRole("link", { name: "Blog", exact: true }).click();
  await expect(page).toHaveURL("/en/blog/");
  await background(light);
  await page.locator(`main a[href="/en${post}"]`).click();
  await background(light);
  await page.locator("#theme-btn").click();
  await page.reload();
  await background(dark);
});

test("阅读页可以直接读完整段提示词并跳到指定章节", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/posts/text-to-image-prompt-tips/");
  const prompts = page.locator('#article pre[data-language="text"]');
  await expect(prompts.first()).toBeVisible();
  expect(
    await prompts.evaluateAll(blocks =>
      blocks.every(block => block.scrollWidth <= block.clientWidth + 1)
    )
  ).toBe(true);
  const toc = page.locator(isMobile ? ".toc-inline" : ".toc-rail");
  if (isMobile) {
    await toc.locator("summary").click();
  } else {
    await expect(toc.getByRole("link").first()).toHaveAttribute(
      "aria-current",
      "location"
    );
    await page
      .locator("#article img")
      .first()
      .evaluate(image =>
        image.scrollIntoView({ block: "center", behavior: "instant" })
      );
    await expect(toc.getByRole("link").nth(2)).toHaveAttribute(
      "aria-current",
      "location"
    );
  }
  await toc.getByRole("link").nth(1).click();
  await expect(page.locator("#article h2").nth(1)).toBeInViewport();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
});
