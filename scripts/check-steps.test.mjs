import { describe, expect, it } from "vitest";

import { checks, stepsFor } from "./check-steps.mjs";

describe("the checks", () => {
  it("cover formatting, lint, types and secrets, for the frontend and the backend", () => {
    const names = checks.map((step) => step.name).join("\n");
    for (const wanted of ["Prettier", "ESLint", "tsc", "ruff format", "ruff check", "ty", "gitleaks"]) {
      expect(names).toContain(wanted);
    }
  });

  it("fail on warnings as well as errors", () => {
    const eslint = checks.find((step) => step.name.includes("ESLint"));
    expect(eslint.args.join(" ")).toContain("--max-warnings 0");
  });

  it("scan both the files and the history for secrets", () => {
    const scans = checks.filter((step) => step.command === "gitleaks").map((step) => step.args[0]);
    expect(scans.sort()).toEqual(["dir", "git"]);
  });

  it("have a name each, so the summary can tell them apart", () => {
    const names = checks.map((step) => step.name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("the tests step", () => {
  it("holds the coverage floor, in the full check and the quick one", () => {
    expect(stepsFor({ quick: false }).tests.args).toContain("--coverage");
    expect(stepsFor({ quick: true }).tests.args).toContain("--coverage");
  });

  it("leaves out the browser tests only in the quick check", () => {
    expect(stepsFor({ quick: false }).tests.args).not.toContain("--unit");
    expect(stepsFor({ quick: true }).tests.args).toContain("--unit");
  });

  it("shows its output as it goes, because it takes a while", () => {
    expect(stepsFor({ quick: false }).tests.live).toBe(true);
  });
});
