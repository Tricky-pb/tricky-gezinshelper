import { beforeEach, describe, expect, it, vi } from "vitest";

const stappen: string[] = [];
let sluitFout: unknown = null;

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/gezin/server", () => ({
  eisGezin: async () => ({
    gezin: { id: "g" },
    supabase: {
      rpc: async (naam: string) => {
        stappen.push(naam);
        return { error: sluitFout };
      },
      from: (tabel: string) => ({
        update: (waarde: object) => ({
          match: () => ({
            select: async () => {
              stappen.push(`${tabel} ${JSON.stringify(waarde)}`);
              return { data: [{ id: "l" }], error: null };
            },
          }),
        }),
      }),
    },
  }),
}));

import { zetSportDoel } from "./acties";

const LID = "00000000-0000-4000-8000-000000000001";

describe("weekdoel aanpassen", () => {
  beforeEach(() => {
    stappen.length = 0;
    sluitFout = null;
  });

  it("sluit eerst de voorbije weken af, zodat die met het oude doel tellen", async () => {
    expect(await zetSportDoel(LID, 5)).toEqual({});
    expect(stappen).toEqual(["streak_afsluiten", 'gezinsleden {"sport_doel":5}']);
  });

  it("past het doel niet aan als het afsluiten mislukt", async () => {
    sluitFout = { message: "weg" };
    expect((await zetSportDoel(LID, 5)).fout).toBeTruthy();
    expect(stappen).toEqual(["streak_afsluiten"]);
  });
});
