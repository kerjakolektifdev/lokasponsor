import { describe, expect, it } from "vitest";
import { getFintarEnvironment } from "../../src/features/billing/services/fintar-environment";

describe("Fintar environment configuration", () => {
  it("derives test and live modes from the API key prefix", () => {
    expect(
      getFintarEnvironment("ft_test_example", undefined, "development"),
    ).toBe("test");
    expect(
      getFintarEnvironment("ft_live_example", undefined, "development"),
    ).toBe("live");
    expect(
      getFintarEnvironment(undefined, undefined, "development"),
    ).toBeNull();
  });

  it("rejects test keys in production and preview deployments", () => {
    expect(
      getFintarEnvironment("ft_test_example", "production", "production"),
    ).toBeNull();
    expect(
      getFintarEnvironment("ft_test_example", "preview", "production"),
    ).toBeNull();
    expect(
      getFintarEnvironment("ft_test_example", undefined, "production"),
    ).toBeNull();
    expect(
      getFintarEnvironment("ft_live_example", "production", "production"),
    ).toBe("live");
  });
});
