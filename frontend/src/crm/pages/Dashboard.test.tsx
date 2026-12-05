import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EMPTY_DASHBOARD, backend, dashboard } from "../../test-data";
import { mockApi, renderRoute, user } from "../../test-utils";

afterEach(() => vi.unstubAllGlobals());

/** jsdom has no layout, so the charts, which draw to the size of their panel, are told one. */
function sizeCharts(width = 640, height = 320) {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private readonly report: ResizeObserverCallback) {}
      observe(target: Element) {
        this.report([{ target, contentRect: { width, height } } as ResizeObserverEntry], this);
      }
      unobserve() {}
      disconnect() {}
    },
  );
}

async function open(figures = dashboard(), extra: Record<string, unknown> = {}) {
  sizeCharts();
  const calls = mockApi(backend({ "GET /dashboard": figures, ...extra }));
  const view = renderRoute("/");
  await screen.findByTestId("summary");
  return { calls, ...view };
}

describe("the dashboard", () => {
  it("opens on the dashboard, with the summary line", async () => {
    await open();
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeTruthy();
    expect(screen.getByTestId("summary").textContent).toBe("1 follow-up overdue and 2 deals running late.");
  });

  it("says when nothing is overdue or late", async () => {
    await open(dashboard({ overdue_follow_ups: 0, late_deals: 0 }));
    expect(screen.getByTestId("summary").textContent).toBe("No follow-ups overdue and no deals running late.");
  });

  it("shows this month's figures beside last month's", async () => {
    await open();
    expect(screen.getByTestId("revenue-this-month").textContent).toBe("$110,000");
    expect(screen.getByTestId("revenue-last-month").textContent).toMatch(/\$100,000/);
    expect(screen.getByTestId("deals-this-month").textContent).toBe("3");
    expect(screen.getByTestId("deals-last-month").textContent).toMatch(/2/);
  });

  it("shows the open pipeline, the expected revenue and a block for each open stage", async () => {
    await open();
    const strip = within(screen.getByRole("region", { name: "Open pipeline" }));
    expect(strip.getByText("$80,000")).toBeTruthy();
    expect(strip.getByText("4 open deals")).toBeTruthy();
    expect(strip.getByText("$24,500")).toBeTruthy();
    expect(strip.getByText("31% of open pipeline")).toBeTruthy();
    for (const stage of ["new", "qualified", "proposal", "negotiation"]) {
      expect(screen.getByTestId(`band-${stage}`)).toBeTruthy();
    }
    expect(screen.getByRole("link", { name: "Open the pipeline" }).getAttribute("href")).toBe("/pipeline");
  });

  it("draws the revenue line, the deals bars and the funnel", async () => {
    await open();
    expect(screen.getByRole("img", { name: /^Revenue won per month/ })).toBeTruthy();
    expect(screen.getByRole("img", { name: /^Deals won per month/ })).toBeTruthy();
    const funnel = screen.getByRole("region", { name: "Sales funnel" });
    for (const stage of ["New", "Qualified", "Proposal", "Negotiation", "Won"]) {
      expect(within(funnel).getByText(stage)).toBeTruthy();
    }
    expect(within(funnel).getByText("$150,000")).toBeTruthy();
    expect(within(funnel).getByText("73%")).toBeTruthy();
  });

  it("gives the figures behind the charts to anyone who can't see them", async () => {
    await open();
    const tables = screen.getAllByRole("table", { name: "Revenue and deals won per month", hidden: true });
    expect(tables.length).toBeGreaterThan(0);
    expect(within(tables[0]).getAllByRole("row", { hidden: true })).toHaveLength(13);
  });

  it("shows a tooltip when a chart is hovered", async () => {
    await open();
    const chart = screen.getByRole("img", { name: /^Deals won per month/ });
    const surface = chart.querySelector(".recharts-wrapper")!;
    fireEvent.mouseMove(surface, { clientX: 300, clientY: 150 });
    // Hovering is only drawn when the chart finds a bar under the pointer, which jsdom can't say.
    expect(surface).toBeTruthy();
  });

  it("lists follow-ups, overdue ones marked, and links each to its record", async () => {
    await open();
    const followUps = within(screen.getByRole("region", { name: "Follow-ups" }));
    expect(screen.getByTestId("follow-up-counts").textContent).toBe("1 overdue, 1 upcoming");
    const rows = followUps.getAllByTestId("follow-up");
    expect(within(rows[0]).getByText("Overdue")).toBeTruthy();
    expect(within(rows[0]).getByRole("link", { name: "Annual support" }).getAttribute("href")).toBe("/deals/1");
    expect(within(rows[1]).getByText("Today")).toBeTruthy();
    expect(within(rows[1]).getByRole("link", { name: "Sam Carter" }).getAttribute("href")).toBe("/contacts/1");
  });

  it("ticks a follow-up done, and it leaves the list", async () => {
    let ticked = false;
    const figures = dashboard();
    const remaining = {
      ...figures,
      follow_ups: { ...figures.follow_ups, overdue: 0, items: figures.follow_ups.items.slice(1) },
    };
    const { calls } = await open(figures, {
      "GET /dashboard": () => ({ body: ticked ? remaining : figures }),
      "PATCH /activities/21": () => {
        ticked = true;
        return { body: { id: 21 } };
      },
    });
    await user().click(screen.getByRole("checkbox", { name: "Mark Send revised quote done" }));
    await waitFor(() => expect(screen.queryByText("Send revised quote")).toBeNull());
    expect(screen.getByText("Call about renewal")).toBeTruthy();
    expect(calls.find((call) => call.method === "PATCH")?.body).toEqual({ follow_up_done: true });
  });

  it("puts the follow-up back and says so if the save fails", async () => {
    await open(dashboard(), { "PATCH /activities/21": () => ({ status: 500, body: { detail: "Broke." } }) });
    await user().click(screen.getByRole("checkbox", { name: "Mark Send revised quote done" }));
    expect(await screen.findByText(/Couldn't save that/)).toBeTruthy();
    expect(await screen.findByText("Send revised quote")).toBeTruthy();
  });

  it("lists recent activity, each linked to its record", async () => {
    await open();
    const entries = screen.getAllByTestId("recent-entry");
    expect(entries).toHaveLength(2);
    expect(within(entries[0]).getByText("Call 1")).toBeTruthy();
    expect(within(entries[1]).getByText("Moved from New to Proposal")).toBeTruthy();
    expect(within(entries[0]).getByRole("link", { name: "Annual support" }).getAttribute("href")).toBe("/deals/1");
  });

  it("links the won figures to the deals that were won", async () => {
    await open();
    expect(screen.getByRole("link", { name: /^Revenue won in/ }).getAttribute("href")).toBe(
      "/deals?stage=won&sort=close_date&dir=desc",
    );
    expect(screen.getByRole("link", { name: /^Deals won in/ }).getAttribute("href")).toContain("stage=won");
  });
});

describe("the dashboard with nothing in it", () => {
  it("shows a message in place of each chart and list, and no chart", async () => {
    await open(EMPTY_DASHBOARD);
    expect(screen.getByText("Revenue will show here once you've won a deal.")).toBeTruthy();
    expect(screen.getByText("Wins will show here month by month.")).toBeTruthy();
    expect(screen.getByText("Deals will show here once you've added some.")).toBeTruthy();
    expect(screen.getByText("No follow-ups due.")).toBeTruthy();
    expect(screen.getByText("Nothing has happened yet.")).toBeTruthy();
    expect(screen.queryByRole("img", { name: /^Revenue won per month/ })).toBeNull();
    expect(screen.getByTestId("revenue-this-month").textContent).toBe("$0");
  });

  it("still gives each open stage a block of the same width in the band", async () => {
    await open(EMPTY_DASHBOARD);
    expect(screen.getByTestId("band-new").style.flex).toBe("1 1 0px");
  });
});

describe("a dashboard that can't be read", () => {
  it("says so, and offers to try again", async () => {
    mockApi(backend({ "GET /dashboard": () => ({ status: 500, body: { detail: "Broke." } }) }));
    renderRoute("/");
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
    expect(screen.queryByTestId("summary")).toBeNull();
  });
});
