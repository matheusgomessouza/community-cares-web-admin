import en from "../../messages/en.json";
import ptBR from "../../messages/pt-BR.json";

function keys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keys(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("messages", () => {
  it("has the same keys in pt-BR and English", () => {
    expect(keys(en).sort()).toEqual(keys(ptBR).sort());
  });

  it("has no empty text", () => {
    for (const messages of [ptBR, en]) {
      expect(JSON.stringify(messages)).not.toMatch(/""/);
    }
  });
});
