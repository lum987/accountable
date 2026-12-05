import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { backend } from "../../test-data";
import { mockApi, renderRoute, user } from "../../test-utils";

afterEach(() => vi.unstubAllGlobals());

const NOT_FOUND = () => ({ status: 404, body: { detail: "Gone." } });

function panel(name: string) {
  return within(screen.getByRole("region", { name }));
}

describe("an organization's page", () => {
  async function open(extra: Record<string, unknown> = {}) {
    const calls = mockApi(backend(extra));
    const view = renderRoute("/organizations/1");
    await screen.findByRole("heading", { name: "Harbor & Pine" });
    return { calls, ...view };
  }

  it("shows its details, notes, contacts, deals and timeline", async () => {
    await open();
    const details = panel("Details");
    expect(details.getByText("Retail")).toBeTruthy();
    expect(details.getByRole("link", { name: "www.harbor-pine.example" }).getAttribute("href")).toBe(
      "https://www.harbor-pine.example",
    );
    expect(details.getByText("Long-standing customer.")).toBeTruthy();
    expect(panel("Contacts").getByRole("link", { name: "Sam Carter" })).toBeTruthy();
    expect(panel("Deals").getByRole("link", { name: "Annual support" })).toBeTruthy();
    expect(await screen.findByText("Call 1")).toBeTruthy();
  });

  it("says so when it has no website, industry, contacts or deals", async () => {
    mockApi(backend());
    renderRoute("/organizations/2");
    await screen.findByRole("heading", { name: "Blue Fern" });
    expect(panel("Details").getAllByText("None")).toHaveLength(2);
    expect(panel("Contacts").getByText("No contacts yet.")).toBeTruthy();
    expect(panel("Deals").getByText("No deals yet.")).toBeTruthy();
  });

  it.each([
    ["Add contact", "Add contact"],
    ["Add deal", "Add deal"],
    ["Edit", "Edit organization"],
  ])("opens the form from %s", async (button, heading) => {
    await open();
    await user().click(screen.getByRole("button", { name: button }));
    expect(await screen.findByRole("heading", { name: heading })).toBeTruthy();
  });

  it("deletes after asking, then goes back to the table", async () => {
    const { calls, router } = await open({
      "DELETE /organizations/1": () => ({ status: 204, body: null }),
    });
    await user().click(screen.getByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog");
    await user().click(await within(dialog).findByRole("button", { name: /^Delete/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/organizations"));
    expect(calls.some((call) => call.method === "DELETE" && call.path === "/organizations/1")).toBe(true);
  });

  it("says it no longer exists when the record is gone", async () => {
    mockApi(backend({ "GET /organizations/1": NOT_FOUND }));
    renderRoute("/organizations/1");
    expect(await screen.findByRole("heading", { name: "This organization no longer exists" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to Organizations" })).toBeTruthy();
  });

  it("says the same for an address that couldn't be a record", async () => {
    mockApi(backend());
    renderRoute("/organizations/abc");
    expect(await screen.findByRole("heading", { name: "This organization no longer exists" })).toBeTruthy();
  });

  it("says so if it can't be read", async () => {
    mockApi(backend({ "GET /organizations/1": () => ({ status: 500, body: { detail: "Broke." } }) }));
    renderRoute("/organizations/1");
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
  });
});

describe("a contact's page", () => {
  async function open(id = 1, extra: Record<string, unknown> = {}) {
    const calls = mockApi(backend(extra));
    const view = renderRoute(`/contacts/${id}`);
    await screen.findByRole("heading", { level: 1 });
    return { calls, ...view };
  }

  it("shows their details, deals and timeline", async () => {
    await open();
    const details = panel("Details");
    expect(details.getByRole("link", { name: "Harbor & Pine" }).getAttribute("href")).toBe("/organizations/1");
    expect(details.getByText("Buyer")).toBeTruthy();
    expect(details.getByText("sam@harbor-pine.example")).toBeTruthy();
    expect(details.getByText("555-0101")).toBeTruthy();
    expect(panel("Deals").getByRole("link", { name: "Annual support" })).toBeTruthy();
    expect(await screen.findByText("Call 1")).toBeTruthy();
  });

  it("shows None for what they don't have, including a deleted organization", async () => {
    await open(3);
    expect(panel("Details").getAllByText("None").length).toBeGreaterThanOrEqual(2);
    expect(panel("Deals").getByText("No deals yet.")).toBeTruthy();
  });

  it("opens the forms to add a deal and to edit", async () => {
    await open();
    await user().click(screen.getByRole("button", { name: "Add deal" }));
    expect(await screen.findByRole("heading", { name: "Add deal" })).toBeTruthy();
    await user().click(screen.getByRole("button", { name: "Cancel" }));
    await user().click(screen.getByRole("button", { name: "Edit" }));
    expect(await screen.findByRole("heading", { name: "Edit contact" })).toBeTruthy();
  });

  it("deletes after asking, then goes back to the table", async () => {
    const { router } = await open(1, { "DELETE /contacts/1": () => ({ status: 204, body: null }) });
    await user().click(screen.getByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog");
    await user().click(await within(dialog).findByRole("button", { name: /^Delete/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/contacts"));
  });

  it("says it no longer exists when the record is gone or can't be one", async () => {
    mockApi(backend({ "GET /contacts/1": NOT_FOUND }));
    renderRoute("/contacts/1");
    expect(await screen.findByRole("heading", { name: "This contact no longer exists" })).toBeTruthy();
  });

  it("says the same for an address that couldn't be a record", async () => {
    mockApi(backend());
    renderRoute("/contacts/0");
    expect(await screen.findByRole("heading", { name: "This contact no longer exists" })).toBeTruthy();
  });
});

describe("a deal's page", () => {
  async function open(id: number, extra: Record<string, unknown> = {}) {
    const calls = mockApi(backend(extra));
    const view = renderRoute(`/deals/${id}`);
    await screen.findByRole("heading", { level: 1 });
    return { calls, ...view };
  }

  it("shows its figures, stage and links, and no Late chip when it isn't late", async () => {
    await open(1);
    const details = panel("Details");
    expect(details.getByText("$36,000")).toBeTruthy();
    expect(details.getByText("40%")).toBeTruthy();
    expect(details.getByText("$14,400")).toBeTruthy();
    expect(details.getByRole("link", { name: "Harbor & Pine" })).toBeTruthy();
    expect(details.getByRole("link", { name: "Sam Carter" })).toBeTruthy();
    expect(screen.queryByText("Late")).toBeNull();
    expect(await screen.findByText("Call 1")).toBeTruthy();
  });

  it("marks a late deal", async () => {
    await open(2);
    expect(screen.getByText("Late")).toBeTruthy();
  });

  it("leaves out expected revenue for a closed deal", async () => {
    await open(5);
    expect(panel("Details").queryByText("Expected revenue")).toBeNull();
  });

  it("shows None for a deleted contact", async () => {
    await open(4);
    expect(panel("Details").getByText("None")).toBeTruthy();
  });

  it("opens the form to edit", async () => {
    await open(1);
    await user().click(screen.getByRole("button", { name: "Edit" }));
    expect(await screen.findByRole("heading", { name: "Edit deal" })).toBeTruthy();
  });

  it("deletes after asking, then goes back to the table", async () => {
    const { router } = await open(1, { "DELETE /deals/1": () => ({ status: 204, body: null }) });
    await user().click(screen.getByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog");
    await user().click(await within(dialog).findByRole("button", { name: /^Delete/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/deals"));
  });

  it("says it no longer exists when the record is gone or can't be one", async () => {
    mockApi(backend({ "GET /deals/1": NOT_FOUND }));
    renderRoute("/deals/1");
    expect(await screen.findByRole("heading", { name: "This deal no longer exists" })).toBeTruthy();
  });
});

describe("an address that matches nothing", () => {
  it("says so, keeps the top bar and links to the dashboard", async () => {
    mockApi(backend());
    renderRoute("/nowhere");
    expect(await screen.findByRole("heading", { name: "This page no longer exists" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to Dashboard" })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Sections" })).toBeTruthy();
  });
});
