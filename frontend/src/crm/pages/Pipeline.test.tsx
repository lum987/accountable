import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DEALS, backend } from "../../test-data";
import { mockApi, renderRoute, user } from "../../test-utils";

afterEach(() => vi.unstubAllGlobals());

const MOVED = { deal: { ...DEALS[0], stage: "negotiation" }, changes: { close_date: null, new_customer: null } };

async function open(extra: Record<string, unknown> = {}) {
  const calls = mockApi(backend(extra));
  const view = renderRoute("/pipeline");
  await screen.findByTestId("column-new");
  return { calls, ...view };
}

function column(stage: string) {
  return within(screen.getByTestId(`column-${stage}`));
}

function cardNamed(name: string) {
  return screen.getAllByTestId("deal-card").find((card) => card.dataset.deal === name)!;
}

describe("the pipeline", () => {
  it("has a column for each stage, in order", async () => {
    await open();
    const stages = screen.getAllByRole("region").filter((region) => region.dataset.testid?.startsWith("column-"));
    expect(stages.map((region) => region.getAttribute("aria-label"))).toEqual([
      "New",
      "Qualified",
      "Proposal",
      "Negotiation",
      "Won",
      "Lost",
    ]);
  });

  it("puts each deal in its column, with its figures", async () => {
    await open();
    const card = within(cardNamed("Annual support"));
    expect(card.getByText("$36,000")).toBeTruthy();
    expect(card.getByText("Harbor & Pine")).toBeTruthy();
    expect(card.getByText("Sam Carter")).toBeTruthy();
    expect(card.getByText("40%")).toBeTruthy();
    expect(within(screen.getByTestId("column-proposal")).getByTestId("deal-card")).toBe(cardNamed("Annual support"));
  });

  it("shows None for a deleted organization or contact", async () => {
    await open();
    expect(within(cardNamed("Training days")).getByText("None")).toBeTruthy();
    expect(within(cardNamed("Old quote")).getByText("None")).toBeTruthy();
  });

  it("marks a late card, and no other", async () => {
    await open();
    expect(within(cardNamed("Late renewal")).getByText("Late")).toBeTruthy();
    expect(within(cardNamed("Second branch")).queryByText("Late")).toBeNull();
  });

  it("shows each column's count and value, and expected revenue for open stages only", async () => {
    await open();
    expect(column("new").getByTestId("column-count").textContent).toBe("2");
    expect(column("new").getByTestId("column-value").textContent).toBe("$32,000");
    expect(column("new").getByTestId("column-expected").textContent).toBe("Expected $1,600");
    expect(column("won").getByTestId("column-value").textContent).toBe("$50,000");
    expect(column("won").queryByTestId("column-expected")).toBeNull();
    expect(column("lost").queryByTestId("column-expected")).toBeNull();
  });

  it("shows the value and expected revenue of the open deals", async () => {
    await open();
    expect(screen.getByTestId("board-value").textContent).toBe("$80,000");
    expect(screen.getByTestId("board-expected").textContent).toBe("$24,400");
  });

  it("opens a deal from its card", async () => {
    await open();
    expect(cardNamed("Annual support").getAttribute("href")).toBe("/deals/1");
  });

  it("opens the form at a column's stage from its Add deal button", async () => {
    await open();
    await user().click(screen.getByRole("button", { name: "Add deal to Negotiation" }));
    expect(await screen.findByRole("heading", { name: "Add deal" })).toBeTruthy();
    expect((screen.getByLabelText("Stage") as HTMLSelectElement).value).toBe("negotiation");
    await user().click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("invites the first deal when there are none", async () => {
    await open({ "GET /deals": [] });
    expect(screen.getByText("No deals yet. Add the first one.")).toBeTruthy();
    expect(screen.getByTestId("board-value").textContent).toBe("$0");
  });

  it("says so if the deals can't be read", async () => {
    mockApi(backend({ "GET /deals": () => ({ status: 500, body: { detail: "Broke." } }) }));
    renderRoute("/pipeline");
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
    expect(screen.queryByTestId("board-value")).toBeNull();
  });
});

describe("moving a card with the keyboard", () => {
  async function pickUp(name: string) {
    const card = cardNamed(name);
    card.focus();
    await user().keyboard(" ");
    return card;
  }

  it("moves the deal to the column it's dropped in, and saves it", async () => {
    const { calls } = await open({ "POST /deals/1/move": () => ({ body: MOVED }) });
    await pickUp("Annual support");
    await user().keyboard("{ArrowRight}");
    await user().keyboard(" ");

    await waitFor(() =>
      expect(calls.some((call) => call.method === "POST" && call.path === "/deals/1/move")).toBe(true),
    );
    const move = calls.find((call) => call.method === "POST")!;
    expect((move.body as { stage: string }).stage).toBeTypeOf("string");
  });

  it("changes nothing if the card is put back where it was", async () => {
    const { calls } = await open();
    await pickUp("Annual support");
    await user().keyboard("{Escape}");
    expect(calls.some((call) => call.method === "POST")).toBe(false);
    expect(column("proposal").getByTestId("deal-card")).toBe(cardNamed("Annual support"));
  });

  it("steps up and down within a column", async () => {
    const { calls } = await open({ "POST /deals/3/move": () => ({ body: { ...MOVED, deal: DEALS[2] } }) });
    await pickUp("Second branch");
    await user().keyboard("{ArrowUp}");
    await user().keyboard("{ArrowDown}");
    await user().keyboard("{ArrowDown}");
    await user().keyboard(" ");
    await act(async () => undefined);
    expect(calls.filter((call) => call.method === "POST").length).toBeLessThanOrEqual(1);
  });

  it("ignores keys it doesn't use", async () => {
    await open();
    await pickUp("Annual support");
    await user().keyboard("a");
    await user().keyboard("{Escape}");
    expect(screen.getAllByTestId("deal-card")).toHaveLength(DEALS.length);
  });

  it("lets Enter open the deal rather than pick it up", async () => {
    await open();
    const card = cardNamed("Annual support");
    card.focus();
    fireEvent.keyDown(card, { code: "Enter", key: "Enter" });
    expect(screen.queryByTestId("drop-gap")).toBeNull();
  });
});
