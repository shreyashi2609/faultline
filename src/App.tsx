import { Routes, Route, Link, NavLink, useLocation } from "react-router-dom";
import { Suspense, useEffect, useState, type ComponentType } from "react";
import { ThemeToggle } from "./components/ThemeToggle";
import { Home } from "./pages/Home";
import { FAQ } from "./pages/FAQ";
import { Privacy, Terms, Missing } from "./pages/Info";
import Cookies from "./components/Cookies";
import { Contact } from "./components/Contact";
import { PageMeta } from "./components/PageMeta";
import { Analytics } from "@vercel/analytics/react";
import { beforeSend, consent } from "./lib/analytics";

function pagesFor(Lab: ComponentType, Calculator: ComponentType) {
  return [
    ["/", "Home", Home],
    ["/lab", "Lab", Lab],
    ["/calculator", "Calculator", Calculator],
    ["/faq", "FAQ", FAQ],
    ["/privacy", "Privacy", Privacy],
    ["/terms", "Terms", Terms],
  ] as const;
}

function Brand() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2 text-2xl font-semibold tracking-tight"
    >
      <svg
        width="34"
        height="32"
        viewBox="0 0 34 32"
        role="img"
        aria-label="Faultline split F mark"
        fill="currentColor"
      >
        <path d="M1 5h18l-6 7H1zm0 10h10L1 27z" />
        <path
          fill="var(--color-accent)"
          d="M23 5h10v7H17zm-8 10h13v7H16v6H5z"
        />
      </svg>
      Faultline
    </Link>
  );
}

function Breadcrumbs({ title }: { title: string }) {
  return (
    <nav aria-label="Breadcrumb" className="py-7 text-muted">
      <Link to="/">Home</Link> / <span aria-current="page">{title}</span>
    </nav>
  );
}

export function App({
  lab,
  calculator,
}: {
  lab: ComponentType;
  calculator: ComponentType;
}) {
  const pages = pagesFor(lab, calculator);
  const location = useLocation();
  const path = location.pathname.toLowerCase().replace(/\/+$/, "") || "/";
  const title = pages.find((p) => p[0] === path)?.[1] ?? "Page not found";
  const [menu, setMenu] = useState(false);
  const [settings, setSettings] = useState(false);
  const [choice, setChoice] = useState(consent);
  const analyticsRoute = pages.find(([url]) => url === path)?.[0] ?? null;
  useEffect(() => {
    const sync = () => setChoice(consent());
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const sticky = !["/lab", "/calculator"].includes(path);
  useEffect(() => {
    window.scrollTo(0, 0);
    setMenu(false);
  }, [location, title]);
  return (
    <>
      {!import.meta.env.SSR && <PageMeta path={path} />}
      <header
        onKeyDown={(e) => {
          if (e.key === "Escape") setMenu(false);
        }}
      >
        <div className="wrap flex items-center justify-between h-18">
          <Brand />
          <div className="ml-auto flex items-center gap-2 md:gap-8">
            <ThemeToggle />
            <button
              aria-label="Menu"
              aria-expanded={menu}
              className="md:hidden p-2"
              onClick={() => setMenu(!menu)}
            >
              <svg
                role="img"
                aria-label={menu ? "Close navigation" : "Open navigation"}
                width="24"
                height="24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  d={menu ? "M4 4L20 20M4 20L20 4" : "M1 5H23M1 12H23M1 19H23"}
                />
              </svg>
            </button>
            <nav
              aria-label="Main"
              className={(menu ? "flex" : "hidden") + " md:flex"}
            >
              {pages.slice(1, 4).map(([url, label]) => (
                <NavLink key={url} to={url} onClick={() => setMenu(false)}>
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      </header>
      <main className="wrap min-h-[65vh]">
        {path !== "/" && <Breadcrumbs title={title} />}
        <Suspense
          fallback={
            <div className="route-skeleton panel" role="status">
              Loading {title}…
            </div>
          }
        >
          <Routes>
            {pages.map(([url, , Page]) => (
              <Route key={url} path={url} element={<Page />} />
            ))}
            <Route path="*" element={<Missing />} />
          </Routes>
        </Suspense>
      </main>
      <footer className={sticky ? "pb-20 md:pb-0" : ""}>
        <div className="wrap flex flex-wrap justify-between gap-8 py-10">
          <div>
            <Brand />
            <Contact />
          </div>
          <div className="grid grid-cols-2 gap-x-8 gap-y-3">
            {pages.map(([url, label]) => (
              <Link key={url} to={url}>
                {label}
              </Link>
            ))}
            <button
              className="underline text-left col-span-2"
              onClick={() => setSettings(true)}
            >
              Cookie Preferences
            </button>
          </div>
        </div>
      </footer>
      {sticky && (
        <div className="mobile-bar md:hidden">
          <Link className="btn w-full" to="/lab">
            Open Simulator
          </Link>
        </div>
      )}
      <Cookies
        choice={choice}
        setChoice={setChoice}
        settings={settings}
        close={() => setSettings(false)}
        sticky={sticky}
      />
      {import.meta.env.PROD && choice === "accepted" && (
        <Analytics
          route={analyticsRoute}
          path={analyticsRoute}
          beforeSend={beforeSend}
        />
      )}
    </>
  );
}
