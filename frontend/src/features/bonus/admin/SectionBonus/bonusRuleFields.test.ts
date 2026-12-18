import { describe, expect, it } from "vitest";
import type { BonusRulesResponse } from "@/features/bonus/types/bonus";
import {
  formatRuleSettings,
  getFieldLabel,
  getRuleFields,
} from "./bonusRuleFields";

const rule = (overrides: Partial<BonusRulesResponse>): BonusRulesResponse => ({
  id: 1,
  bonusType: "WELCOME_BONUS",
  active: true,
  requiredFields: [],
  optionalFields: [],
  ...overrides,
});

describe("bonus rule fields", () => {
  it("lists required and optional fields in a stable order", () => {
    const fields = getRuleFields(
      rule({
        requiredFields: ["moneyRatio"],
        optionalFields: ["maxPointsPerTransaction", "minPointsPerTransaction"],
      }),
    );

    expect(fields).toEqual([
      "moneyRatio",
      "minPointsPerTransaction",
      "maxPointsPerTransaction",
    ]);
  });

  it("names the limit after the thing it limits", () => {
    expect(getFieldLabel("BOOKING_SPEND", "minPointsPerTransaction")).toBe(
      "Min points per booking",
    );
    expect(getFieldLabel("PAYMENT_ACCRUAL", "maxPointsPerTransaction")).toBe(
      "Max points per payment",
    );
    expect(getFieldLabel("WELCOME_BONUS", "points")).toBe("Points awarded");
    expect(getFieldLabel("WELCOME_BONUS", "moneyRatio")).toBe("Points per ₴1");
    expect(getFieldLabel("WELCOME_BONUS", "maxPointsPerTransaction")).toBe(
      "Max points per transaction",
    );
  });

  it("summarises a fixed award", () => {
    expect(
      formatRuleSettings(rule({ requiredFields: ["points"], points: 50 })),
    ).toBe("50 pts");
  });

  it("summarises a ratio with limits", () => {
    expect(
      formatRuleSettings(
        rule({
          bonusType: "PAYMENT_ACCRUAL",
          requiredFields: ["moneyRatio"],
          optionalFields: [
            "minPointsPerTransaction",
            "maxPointsPerTransaction",
          ],
          moneyRatio: "0.5",
          minPointsPerTransaction: 1,
          maxPointsPerTransaction: 100,
        }),
      ),
    ).toBe("0.5 pts per ₴1 · 1–100 pts per payment");
  });

  it("describes half-open and missing limits", () => {
    const base = {
      bonusType: "BOOKING_SPEND" as const,
      optionalFields: ["minPointsPerTransaction" as const],
    };

    expect(
      formatRuleSettings(rule({ ...base, minPointsPerTransaction: 5 })),
    ).toBe("min 5 pts per booking");
    expect(
      formatRuleSettings(rule({ ...base, maxPointsPerTransaction: 9 })),
    ).toBe("max 9 pts per booking");
    expect(formatRuleSettings(rule(base))).toBe("No limits");
  });

  it("reports an unconfigured rule", () => {
    expect(formatRuleSettings(rule({}))).toBe("Not configured");
  });
});
