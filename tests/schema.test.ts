import { ParamsSchema } from "../src/schema";

describe("badge query validation", () => {
  test("parses supported comma-separated badges", () => {
    const result = ParamsSchema.safeParse({
      badges: "nitro_gold,gifting_patron,nitro_gold",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.badges).toEqual(["nitro_gold", "gifting_patron"]);
    }
  });

  test.each(["unknown_badge", "nitro_gold,,gifting_patron", "../nitro_gold"])(
    "rejects unsupported or malformed badges: %s",
    (badges) => {
      const result = ParamsSchema.safeParse({ badges });
      expect(result.success).toBe(false);
    },
  );

  test("does not reflect unsupported input in validation messages", () => {
    const input = '<script>alert("badge")</script>';
    const result = ParamsSchema.safeParse({ badges: input });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.message).join(" ")).not.toContain(input);
      expect(result.error.issues[0].message).toBe(
        "Unsupported badge ID. Use a comma-separated list of allowlisted filename stems.",
      );
    }
  });
});
