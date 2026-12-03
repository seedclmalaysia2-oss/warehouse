// The SEED CL family of dashboards, listed by the app switcher at the left of the top bar
// (GM, 2026-12-03). Each app does its own sign-in check; this list only links to them.
export type SeedApp = { key: string; name: string; hint: string; href: string };

export const HUB_APP: SeedApp = { key: "hub", name: "SEED CL HUB", hint: "Every SEED CL app", href: "https://seedclmalaysiastore.com" };

export const SEED_APPS: SeedApp[] = [
  { key: "hr", name: "Human Resources", hint: "People, time, pay", href: "https://hr.seedclmalaysiastore.com" },
  { key: "gm", name: "GM Report", hint: "Monthly report", href: "https://gmdashboard.seedclmalaysiastore.com" },
  { key: "sales", name: "Sales", hint: "Sales performance", href: "https://sales.seedclmalaysiastore.com" },
  { key: "warehouse", name: "Warehouse", hint: "Stock and consignment", href: "https://warehouse.seedclmalaysiastore.com" },
  { key: "account", name: "Account", hint: "Forecasts and cash", href: "https://account.seedclmalaysiastore.com" },
];
