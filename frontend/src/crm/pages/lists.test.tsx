import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { backend } from "../../test-data";
import { mockApi, renderRoute, user } from "../../test-utils";

afterEach(() => vi.unstubAllGlobals());

async function openList(address: string, extra: Record<string, unknown> = {}) {
  const calls = mockApi(backend(extra));
  const view = renderRoute(address);
  await screen.findByRole("table");
  return { calls, ...view };
}

function rowFor(name: string) {
  return screen.getByRole("link", { name }).closest("tr")!;
}

describe("Organizations", () => {
  it("lists every organization with its figures", async () => {
    await openList("/organizations");
    const row = within(rowFor("Harbor & Pine"));
    expect(row.getByText("Retail")).toBeTruthy();
    expect(row.getByText("$60,000")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Blue Fern" })).toBeTruthy();
  });

  it("opens the form to add one", async () => {
    await openList("/organizations");
    await user().click(screen.getByRole("button", { name: "Add organization" }));
    expect(await screen.findByRole("dialog")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Add organization" })).toBeTruthy();
  });

  it("opens the form to edit one", async () => {
    await openList("/organizations");
    await user().click(screen.getByRole("button", { name: "Edit Harbor & Pine" }));
    expect(await screen.findByRole("heading", { name: "Edit organization" })).toBeTruthy();
  });

  it("asks before deleting, and says what happens to what's linked", async () => {
    await openList("/organizations");
    await user().click(screen.getByRole("button", { name: "Delete Harbor & Pine" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(await within(dialog).findByText(/2 contacts and 2 deals will stay/)).toBeTruthy();
  });

  it("opens a record from its row", async () => {
    const { router } = await openList("/organizations");
    await user().click(screen.getByRole("link", { name: "Harbor & Pine" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/organizations/1"));
  });
});

describe("Contacts", () => {
  it("lists every contact, with None where the organization was deleted", async () => {
    await openList("/contacts");
    expect(within(rowFor("Omar Haddad")).getByText("None")).toBeTruthy();
    expect(within(rowFor("Sam Carter")).getByText("Customer")).toBeTruthy();
  });

  it("shows how many contacts each status has", async () => {
    await openList("/contacts");
    const filter = screen.getByRole("group", { name: "Filter by status" });
    expect(within(filter).getByRole("button", { name: /All\s*3/ })).toBeTruthy();
    expect(within(filter).getByRole("button", { name: /Lead\s*1/ })).toBeTruthy();
  });

  it("filters by status, and clears the filter", async () => {
    await openList("/contacts");
    const filter = screen.getByRole("group", { name: "Filter by status" });
    await user().click(within(filter).getByRole("button", { name: /Lead/ }));
    await waitFor(() => expect(screen.queryByRole("link", { name: "Sam Carter" })).toBeNull());
    expect(screen.getByRole("link", { name: "Priya Nair" })).toBeTruthy();
    expect(within(filter).getByRole("button", { name: /Lead/ }).getAttribute("aria-pressed")).toBe("true");

    await user().click(within(filter).getByRole("button", { name: /All/ }));
    expect(await screen.findByRole("link", { name: "Sam Carter" })).toBeTruthy();
  });

  it("starts filtered when the address says so", async () => {
    await openList("/contacts?status=customer");
    expect(screen.getByRole("link", { name: "Sam Carter" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Priya Nair" })).toBeNull();
  });

  it("opens the form to add, edit and delete", async () => {
    await openList("/contacts");
    await user().click(screen.getByRole("button", { name: "Add contact" }));
    expect(await screen.findByRole("heading", { name: "Add contact" })).toBeTruthy();
    await user().click(screen.getByRole("button", { name: "Cancel" }));

    await user().click(screen.getByRole("button", { name: "Edit Sam Carter" }));
    expect(await screen.findByRole("heading", { name: "Edit contact" })).toBeTruthy();
    await user().click(screen.getByRole("button", { name: "Cancel" }));

    await user().click(screen.getByRole("button", { name: "Delete Sam Carter" }));
    expect(await screen.findByRole("alertdialog")).toBeTruthy();
  });
});

describe("Deals", () => {
  it("lists every deal with its figures", async () => {
    await openList("/deals");
    const row = within(rowFor("Annual support"));
    expect(row.getByText("$36,000")).toBeTruthy();
    expect(row.getByText("40%")).toBeTruthy();
    expect(row.getByText("$14,400")).toBeTruthy();
  });

  it("marks a late deal, and no other", async () => {
    await openList("/deals");
    expect(within(rowFor("Late renewal")).getByText("Late")).toBeTruthy();
    expect(within(rowFor("Annual support")).queryByText("Late")).toBeNull();
    expect(within(rowFor("First order")).queryByText("Late")).toBeNull();
  });

  it("shows None where the organization or contact was deleted", async () => {
    await openList("/deals");
    expect(within(rowFor("Training days")).getByText("None")).toBeTruthy();
    expect(within(rowFor("Old quote")).getByText("None")).toBeTruthy();
  });

  it("shows only won deals when the address asks for them, and can show every stage again", async () => {
    await openList("/deals?stage=won");
    expect(screen.getByRole("link", { name: "First order" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Annual support" })).toBeNull();

    await user().click(screen.getByRole("button", { name: /every stage/i }));
    expect(await screen.findByRole("link", { name: "Annual support" })).toBeTruthy();
  });

  it("opens the form to add, edit and delete", async () => {
    await openList("/deals");
    await user().click(screen.getByRole("button", { name: "Add deal" }));
    expect(await screen.findByRole("heading", { name: "Add deal" })).toBeTruthy();
    await user().click(screen.getByRole("button", { name: "Cancel" }));

    await user().click(screen.getByRole("button", { name: "Edit Annual support" }));
    expect(await screen.findByRole("heading", { name: "Edit deal" })).toBeTruthy();
    await user().click(screen.getByRole("button", { name: "Cancel" }));

    await user().click(screen.getByRole("button", { name: "Delete Annual support" }));
    expect(await screen.findByRole("alertdialog")).toBeTruthy();
  });
});

describe("a list that can't be read", () => {
  it("says so, and can try again", async () => {
    mockApi(backend({ "GET /contacts": () => ({ status: 500, body: { detail: "Something went wrong." } }) }));
    renderRoute("/contacts");
    expect(await screen.findByText(/Couldn't load this/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
