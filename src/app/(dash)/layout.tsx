import { redirect } from "next/navigation";
import { getAccess } from "@/lib/auth";
import { overdueCount } from "@/lib/exchange/store";
import { NoAccess } from "@/components/no-access";
import { SideNav } from "@/components/side-nav";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { ReloadRow } from "@/components/refresh-button";
import { TopMenu } from "@/components/top-menu";
import { SEED_APPS, HUB_APP } from "@/lib/seed-apps";
import { HomeButton } from "@/components/home-button";
import { buildNumber, buildLabel } from "@/lib/build-number";

// Never prerender: every page depends on who is asking.
export const dynamic = "force-dynamic";

/** "LOW KHUN KEONG" -> "Low Khun Keong"; an email is left as it is. */
const nameCase = (s: string) =>
  s.includes("@") ? s : s.toLowerCase().split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

/** Two letters for the avatar: first and last word, or the first two of a single word / email. */
function initials(s: string) {
  const words = s.split("@")[0].split(/[\s._-]+/).filter(Boolean);
  const two = words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] ?? "?").slice(0, 2);
  return two.toUpperCase();
}

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  // This check, not the middleware, is what guards the content.
  const access = await getAccess();
  if (access.kind === "signed-out") redirect("/login");
  if (access.kind === "no-access") return <NoAccess email={access.email} />;

  const [exchangeOverdue, build] = await Promise.all([overdueCount(), buildNumber()]);
  const buildText = build ? buildLabel(build) : "test build";
  const buildShort = buildText.replace(/^\d{6}\s+/, "");
  const who = access.staff.full_name?.trim() || access.staff.email;
  const role = access.staff.is_admin ? "Admin" : "Warehouse";

  return (
    <div className="shell shell-top">
      {/* The SEED top navigation (house standard, 2026-11-21; app switcher and account menu GM 2026-12-03,
          same standard as HR): logo, the Warehouse pill that opens the SEED CL apps, build and theme on the left;
          this app's own links in the middle; the account menu at the right end. It spans the side menu. */}
      <header className="tb">
        <div className="tb-left">
          <a className="tb-brand" href="/" aria-label="Warehouse, Overview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="tb-logo" src="/seed-logo.jpg" alt="SEED contact lens" width={64} height={37} />
          </a>
          <TopMenu id="tb-apps-panel"
            className="tb-pill tb-app" panelClass="as-panel" label="Warehouse. Switch to another SEED CL app"
            button={<>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 9.5 12 4l9 5.5V20H3Z" /><path d="M7 20v-7h10v7" /><path d="M7 16.5h10" />
              </svg>
              Warehouse
              <svg className="tb-caret" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
            </>}
          >
            <p className="tm-head">SEED CL apps</p>
            {/* Only the GM and admins see the other SEED CL apps (GM, 2026-12-03); everyone else sees this app and the hub. */}
            {(access.staff.is_admin ? SEED_APPS : SEED_APPS.filter(a => a.key === "warehouse")).map(a => (
              <a key={a.key} className="as-item" href={a.key === "warehouse" ? "/" : a.href} aria-current={a.key === "warehouse" ? "true" : undefined}>
                <span className="as-mark" aria-hidden="true">{a.name.slice(0, 1)}</span>
                <span className="as-text"><span className="as-name">{a.name}</span><span className="as-hint">{a.hint}</span></span>
                {a.key === "warehouse" && <svg className="as-tick" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-label="This app"><path d="m5 12 5 5 9-10" /></svg>}
              </a>
            ))}
            <a className="as-item as-hub" href={HUB_APP.href}>
              <span className="as-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></svg>
              </span>
              <span className="as-text"><span className="as-name">{HUB_APP.name}</span><span className="as-hint">{HUB_APP.hint}</span></span>
            </a>
          </TopMenu>
          {/* On a phone the badge keeps just "build 00215" so it still fits beside the pill;
              the full label is in the account menu too (GM, 2026-12-17). */}
          <span className="tb-build" title={buildText}>
            <span className="tb-build-full">{buildText}</span>
            <span className="tb-build-short">{buildShort}</span>
          </span>
          <ThemeToggle icon />
        </div>
        <nav className="tb-nav" aria-label="Top bar">
          <HomeButton />
        </nav>
        <div className="tb-right">
          <TopMenu id="tb-user-panel"
            className="tb-who" panelClass="um-panel" label={`Signed in as ${nameCase(who)}. Account menu`}
            button={<>
              <span className="tb-avatar" aria-hidden="true">{initials(who)}</span>
              <span className="tb-who-text">
                <span className="tb-name">{nameCase(who)}</span>
                <span className="tb-role">{role}</span>
              </span>
              <svg className="tb-caret" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
            </>}
          >
            <div className="um-who">
              <span className="um-name" title={access.staff.email}>{nameCase(who)}</span>
              <span className="um-role">{role}</span>
              <span className="um-build">Version {buildText}</span>
            </div>
            <ReloadRow />
            <SignOutButton menu className="um-item um-out" />
          </TopMenu>
        </div>
      </header>
      <aside className="sidebar">
        <SideNav exchangeOverdue={exchangeOverdue} />
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
