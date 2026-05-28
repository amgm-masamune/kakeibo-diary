import { test as base, expect, type ConsoleMessage } from "@playwright/test";

const test = base.extend({
  page: async ({ page }, use, testInfo) => {
    const errors: { source: "pageerror" | "console"; message: string; stack?: string }[] = [];

    const recordError = (error: { source: "pageerror" | "console"; message: string; stack?: string }): void => {
      errors.push(error);
      void page.close().catch(() => undefined);
    };

    const onPageError = (error: Error): void => {
      recordError({ source: "pageerror", message: error.message, stack: error.stack });
    };

    const onConsole = (message: ConsoleMessage): void => {
      if (message.type() !== "error") return;
      recordError({ source: "console", message: message.text() });
    };

    page.on("pageerror", onPageError);
    page.on("console", onConsole);

    await use(page);

    page.off("pageerror", onPageError);
    page.off("console", onConsole);

    if (errors.length === 0) return;

    const detailText = errors
      .map((error, index) => {
        const header = `#${index + 1} [${error.source}] ${error.message}`;
        return error.stack ? `${header}\n${error.stack}` : header;
      })
      .join("\n\n");

    await testInfo.attach("runtime-errors", {
      body: detailText,
      contentType: "text/plain",
    });

    throw new Error(`Runtime error detected:\n${detailText}`);
  },
});

export { test, expect };
