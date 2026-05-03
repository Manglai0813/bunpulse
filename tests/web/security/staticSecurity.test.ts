import { describe, expect, test } from "bun:test";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const collectSourceFiles = async (directory: string): Promise<string[]> => {
  const entries = await readdir(directory, {
    withFileTypes: true,
  });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return collectSourceFiles(path);
      if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) return [path];
      return [];
    }),
  );

  return files.flat();
};

describe("frontend static security checks", () => {
  test("危険なHTML注入APIを使わない", async () => {
    const files = await collectSourceFiles("apps/web/src");
    const forbiddenPatterns = [
      "dangerouslySetInnerHTML",
      ".innerHTML",
      "document.write",
      "eval(",
      "new Function",
    ];

    for (const file of files) {
      const content = await readFile(file, "utf8");

      for (const pattern of forbiddenPatterns) {
        expect(content.includes(pattern), `${file} should not include ${pattern}`).toBe(false);
      }
    }
  });
});
