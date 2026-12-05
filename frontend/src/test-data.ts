// One small, consistent set of records for the screen tests, and a stand-in for the
// backend that serves them. Dates are fixed, far from today, so a deal is late or
// not whatever day the tests run.

import { todayIso } from "./lib/dates";
import type {
  ContactDetail,
  ContactRow,
  Dashboard,
  Deal,
  OrganizationDetail,
  OrganizationRow,
  Timeline,
  TimelineEntry,
} from "./crm/queries";
import { META } from "./test-utils";

export const PAST = "2020-03-01";
export const FUTURE = "2099-03-01";

export const ORGANIZATIONS: OrganizationRow[] = [
  {
    id: 1,
    name: "Harbor & Pine",
    website: "https://www.harbor-pine.example",
    industry: "Retail",
    notes: "Long-standing customer.",
    contact_count: 2,
    open_deal_count: 2,
    open_value: 60000,
    last_activity: "2026-10-30T15:20:00Z",
  },
  {
    id: 2,
    name: "Blue Fern",
    website: null,
    industry: null,
    notes: null,
    contact_count: 0,
    open_deal_count: 0,
    open_value: 0,
    last_activity: null,
  },
];

export const CONTACTS: ContactRow[] = [
  {
    id: 1,
    name: "Sam Carter",
    email: "sam@harbor-pine.example",
    phone: "555-0101",
    job_title: "Buyer",
    organization_id: 1,
    organization_name: "Harbor & Pine",
    status: "customer",
    last_activity: "2026-10-30T15:20:00Z",
  },
  {
    id: 2,
    name: "Priya Nair",
    email: null,
    phone: null,
    job_title: null,
    organization_id: 1,
    organization_name: "Harbor & Pine",
    status: "lead",
    last_activity: null,
  },
  {
    id: 3,
    name: "Omar Haddad",
    email: "omar@example.example",
    phone: null,
    job_title: "Owner",
    organization_id: null,
    organization_name: null,
    status: "qualified",
    last_activity: null,
  },
];

function deal(id: number, extra: Partial<Deal>): Deal {
  return {
    id,
    name: `Deal ${id}`,
    organization_id: 1,
    organization_name: "Harbor & Pine",
    main_contact_id: 1,
    main_contact_name: "Sam Carter",
    stage: "new",
    value: 10000,
    probability: 5,
    expected_revenue: 500,
    close_date: FUTURE,
    position: 0,
    ...extra,
  };
}

export const DEALS: Deal[] = [
  deal(1, { name: "Annual support", stage: "proposal", value: 36000, probability: 40, expected_revenue: 14400 }),
  deal(2, { name: "Late renewal", stage: "new", value: 24000, close_date: PAST, expected_revenue: 1200 }),
  deal(3, { name: "Second branch", stage: "new", value: 8000, position: 1, expected_revenue: 400 }),
  deal(4, {
    name: "Training days",
    stage: "negotiation",
    value: 12000,
    probability: 70,
    expected_revenue: 8400,
    main_contact_id: null,
    main_contact_name: null,
  }),
  deal(5, {
    name: "First order",
    stage: "won",
    value: 50000,
    probability: 100,
    expected_revenue: 50000,
    close_date: PAST,
  }),
  deal(6, {
    name: "Old quote",
    stage: "lost",
    value: 9000,
    probability: 0,
    expected_revenue: 0,
    close_date: PAST,
    organization_id: null,
    organization_name: null,
  }),
];

export function activity(id: number, extra: Partial<TimelineEntry> = {}): TimelineEntry {
  return {
    kind: "activity",
    id,
    at: "2026-10-30T15:20:00Z",
    type: "call",
    description: `Call ${id}`,
    follow_up_date: null,
    follow_up_done: false,
    about: { kind: "deal", id: 1, name: "Annual support" },
    ...extra,
  };
}

export const STAGE_CHANGE: TimelineEntry = {
  kind: "stage_change",
  id: 9,
  at: "2026-10-29T10:00:00Z",
  type: null,
  description: "Moved from New to Proposal",
  follow_up_date: null,
  follow_up_done: false,
  about: { kind: "deal", id: 1, name: "Annual support" },
};

export const TIMELINE: Timeline = { entries: [activity(1), STAGE_CHANGE], total: 2 };

export function dashboard(extra: Partial<Dashboard> = {}): Dashboard {
  const months = Array.from({ length: 12 }, (_, index) => ({
    month: `2026-${String(index + 1).padStart(2, "0")}`,
    label: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][index],
    revenue: index * 10000,
    deals: index % 4,
  }));
  return {
    today: todayIso(),
    overdue_follow_ups: 1,
    late_deals: 2,
    revenue_this_month: 110000,
    revenue_last_month: 100000,
    deals_won_this_month: 3,
    deals_won_last_month: 2,
    open_pipeline: 80000,
    open_deals: 4,
    expected_revenue: 24500,
    expected_share: 31,
    months,
    band: [
      { stage: "new", value: 32000, count: 2 },
      { stage: "qualified", value: 0, count: 0 },
      { stage: "proposal", value: 36000, count: 1 },
      { stage: "negotiation", value: 12000, count: 1 },
    ],
    funnel: [
      { stage: "new", value: 150000, carried: null },
      { stage: "qualified", value: 110000, carried: 73 },
      { stage: "proposal", value: 90000, carried: 82 },
      { stage: "negotiation", value: 70000, carried: 78 },
      { stage: "won", value: 50000, carried: 71 },
    ],
    follow_ups: {
      overdue: 1,
      upcoming: 1,
      items: [
        {
          id: 21,
          description: "Send revised quote",
          follow_up_date: PAST,
          overdue: true,
          about: { kind: "deal", id: 1, name: "Annual support" },
        },
        {
          id: 22,
          description: "Call about renewal",
          follow_up_date: todayIso(),
          overdue: false,
          about: { kind: "contact", id: 1, name: "Sam Carter" },
        },
      ],
    },
    recent: [activity(1), STAGE_CHANGE],
    ...extra,
  };
}

export const EMPTY_DASHBOARD: Dashboard = dashboard({
  overdue_follow_ups: 0,
  late_deals: 0,
  revenue_this_month: 0,
  revenue_last_month: 0,
  deals_won_this_month: 0,
  deals_won_last_month: 0,
  open_pipeline: 0,
  open_deals: 0,
  expected_revenue: 0,
  expected_share: 0,
  months: dashboard().months.map((month) => ({ ...month, revenue: 0, deals: 0 })),
  band: dashboard().band.map((stage) => ({ ...stage, value: 0, count: 0 })),
  funnel: dashboard().funnel.map((stage) => ({ ...stage, value: 0, carried: null })),
  follow_ups: { overdue: 0, upcoming: 0, items: [] },
  recent: [],
});

const organizationDetail = (row: OrganizationRow): OrganizationDetail => ({
  id: row.id,
  name: row.name,
  website: row.website,
  industry: row.industry,
  notes: row.notes,
  contacts: CONTACTS.filter((contact) => contact.organization_id === row.id).map((contact) => ({
    id: contact.id,
    name: contact.name,
    job_title: contact.job_title,
    status: contact.status,
  })),
  deals: DEALS.filter((item) => item.organization_id === row.id).map((item) => ({
    id: item.id,
    name: item.name,
    stage: item.stage,
    value: item.value,
    close_date: item.close_date,
  })),
});

const contactDetail = (row: ContactRow): ContactDetail => ({
  ...row,
  deals: DEALS.filter((item) => item.main_contact_id === row.id).map((item) => ({
    id: item.id,
    name: item.name,
    stage: item.stage,
    value: item.value,
    close_date: item.close_date,
  })),
});

/** Every read the app makes, answered from the records above. Pass routes to add or replace some. */
export function backend(extra: Record<string, unknown> = {}): Record<string, unknown> {
  const routes: Record<string, unknown> = {
    "GET /meta": META,
    "GET /organizations": ORGANIZATIONS,
    "GET /contacts": CONTACTS,
    "GET /deals": DEALS,
    "GET /dashboard": dashboard(),
  };
  for (const row of ORGANIZATIONS) {
    routes[`GET /organizations/${row.id}`] = organizationDetail(row);
    routes[`GET /organizations/${row.id}/timeline?limit=50&offset=0`] = TIMELINE;
    routes[`GET /organizations/${row.id}/delete-impact`] = { contacts: row.contact_count, deals: row.open_deal_count };
  }
  for (const row of CONTACTS) {
    routes[`GET /contacts/${row.id}`] = contactDetail(row);
    routes[`GET /contacts/${row.id}/timeline?limit=50&offset=0`] = TIMELINE;
    routes[`GET /contacts/${row.id}/delete-impact`] = { deals: 1, activities: 2 };
  }
  for (const row of DEALS) {
    routes[`GET /deals/${row.id}`] = row;
    routes[`GET /deals/${row.id}/timeline?limit=50&offset=0`] = TIMELINE;
    routes[`GET /deals/${row.id}/delete-impact`] = {
      activities: 3,
      stage_changes: 2,
      won: row.stage === "won",
      value: row.value,
    };
  }
  return { ...routes, ...extra };
}
