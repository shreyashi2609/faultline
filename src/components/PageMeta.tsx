import { Helmet } from "react-helmet-async";
import { createPortal } from "react-dom";
import { questions } from "../pages/FAQ";

const origin = "https://faultline-teal.vercel.app";
const image = origin + "/og-image.png";
const imageAlt =
  "Faultline, Interactive System Design, HLD & LLD Simulator. A diagram shows requests passing through a rate limiter and cache to a database.";
export const metadata = {
  "/": [
    "Faultline | System Design Simulator for Rate Limiting",
    "Explore HLD and LLD with a browser-based system design simulator. Compare four rate limiters under repeatable traffic and estimate Redis capacity.",
  ],
  "/lab": [
    "Rate Limiter Simulator | Interactive System Design Lab",
    "Simulate cache stampedes, retry storms and noisy neighbors. Compare p99 latency and drops, then export Nginx, Redis Lua or FastAPI configurations.",
  ],
  "/calculator": [
    "Redis Capacity Calculator for System Design | Faultline",
    "Estimate peak requests per second, Redis memory, bandwidth and monthly ElastiCache costs. Send the peak workload to the rate limiter simulator.",
  ],
  "/faq": [
    "System Design FAQ | HLD, LLD and Rate Limiting",
    "Prepare for system design interviews with practical answers on HLD vs LLD, cache stampedes, rate limiter trade-offs and atomic Redis updates.",
  ],
  "/privacy": [
    "Privacy Policy | Faultline",
    "Learn how Faultline runs simulations locally, stores your preferences and uses optional cookieless Vercel Web Analytics.",
  ],
  "/terms": [
    "Terms of Use | Faultline",
    "Review the limits of Faultline simulation results, capacity estimates and configuration exports before applying them to production systems.",
  ],
};
const missing = [
  "404 | Page Not Found | Faultline",
  "This Faultline page could not be found. Return to the home page or open the Chaos Lab to simulate a rate limiter.",
];
export function PageMeta({ path }: { path: string }) {
  const known = Object.hasOwn(metadata, path);
  const [title, description] = known
    ? metadata[path as keyof typeof metadata]
    : missing;
  const url = origin + (known ? path : "/404");
  const schema =
    path === "/" || path === "/lab"
      ? {
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          "@id": origin + "/#application",
          name: "Faultline",
          url,
          description,
          image,
          operatingSystem: "Web",
          applicationCategory: "DeveloperApplication",
          keywords:
            "system design, system design simulator, HLD, LLD, rate limiter, distributed systems, circuit breaker, capacity calculator",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          featureList: [
            "Deterministic discrete-event simulator for four rate limiting algorithms",
            "Chaos Mode fault injection with Cache Stampede, Retry Storm and Noisy Neighbor",
            "HLD and LLD coverage of backpressure, circuit breakers and atomic quota updates",
            "Nginx, Redis Lua and FastAPI configuration exports",
            "Redis capacity calculator for memory, traffic and cost",
          ],
        }
      : path === "/faq"
        ? {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: questions.map(([name, text]) => ({
              "@type": "Question",
              name,
              acceptedAnswer: { "@type": "Answer", text },
            })),
          }
        : null;
  const json = schema ? (
    <script type="application/ld+json">
      {JSON.stringify(schema).replaceAll("<", "\\u003c")}
    </script>
  ) : null;
  return (
    <>
      <Helmet>
        <title>{title}</title>
        {path === "/" && (
          <meta
            name="google-site-verification"
            content="jMK_ile4ZYbz0k55qOKdoQGq8b2xecUHOghvDHNlbqU"
          />
        )}
        <meta name="description" content={description} />
        {known ? (
          <link rel="canonical" href={url} />
        ) : (
          <meta name="robots" content="noindex, follow" />
        )}
        <meta property="og:type" content="website" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={image} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={imageAlt} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={image} />
        <meta name="twitter:image:alt" content={imageAlt} />
      </Helmet>
      {import.meta.env.SSR ? json : createPortal(json, document.head)}
    </>
  );
}
