import { Link } from "react-router-dom";
import { Contact } from "../components/Contact";

function PolicyContact() {
  return (
    <section className="mt-8 border-t border-line">
      <h2>Contact</h2>
      <Contact />
    </section>
  );
}

export function Privacy() {
  return (
    <article className="copy">
      <h1>Privacy policy</h1>
      <p>
        Faultline runs 100% client-side. Your browser runs the simulations,
        calculates capacity and generates exports. The app collects no email
        addresses, form submissions or other personally identifiable
        information.
      </p>
      <h2>Theme preferences</h2>
      <p>
        Faultline follows your device theme on first visit. If you switch
        themes, your browser saves the choice locally.
      </p>
      <h2>Cookie preferences and analytics</h2>
      <p>
        With your consent, Faultline uses anonymous, cookieless Vercel Web
        Analytics to count pageviews and see which routes are most popular. We
        save your choice in <code>localStorage</code> in your browser.
      </p>
      <p className="mt-4">
        We also count how often people activate a fault, export a configuration
        or snapshot, use the calculator and switch themes. Faultline collects no
        personally identifiable information in these analytics. We exclude query
        strings, URL fragments, input values and export contents.
      </p>
      <p className="mt-4">
        To withdraw consent, open Cookie Preferences in the footer and choose
        Reject. This stops future analytics requests.
      </p>
      <h2>Links and external requests</h2>
      <p>
        Lab links can include a fault, algorithm and request rate. Anyone you
        share a link with can see those settings. When you load a page, the
        hosting provider receives the URL and your IP address. Your browser also
        sends your IP address to Google Fonts when it requests fonts.
      </p>
      <PolicyContact />
    </article>
  );
}
export function Terms() {
  return (
    <article className="copy">
      <h1>Terms of use</h1>
      <p>
        Faultline provides simulation results, capacity estimates and example
        configurations for learning and planning. These outputs carry no
        service-level agreement (SLA) or guarantee of production performance.
      </p>
      <h2>Simulation and capacity estimates</h2>
      <p>
        The simulator models traffic without testing your infrastructure. Actual
        latency, memory use and costs depend on your workload and deployment.
        Run load tests and check current pricing before choosing capacity or
        committing to a service target.
      </p>
      <h2>Configuration exports</h2>
      <p>
        Treat Nginx directives, Redis Lua scripts and FastAPI middleware as
        starting points. Review them against your software versions and test
        them in staging before deploying to production.
      </p>
      <h2>Acceptable use</h2>
      <p>Do not disrupt the service or interfere with other people’s access.</p>
      <PolicyContact />
    </article>
  );
}
export function Missing() {
  return (
    <>
      <h1>404 · Page not found</h1>
      <Link className="btn mr-5" to="/">
        Home
      </Link>
      <Link className="underline" to="/lab">
        Launch Lab
      </Link>
    </>
  );
}
