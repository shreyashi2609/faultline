import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server.js";
import { HelmetProvider } from "react-helmet-async";
import { App } from "../src/App";
import Lab from "../src/pages/Lab";
import Calculator from "../src/pages/Calculator";
import { metadata, PageMeta } from "../src/components/PageMeta";

export const routes = [...Object.keys(metadata), "/404"];
export function render(path) {
  return {
    head: renderToStaticMarkup(
      <HelmetProvider>
        <PageMeta path={path} />
      </HelmetProvider>,
    ),
    body: renderToStaticMarkup(
      <StaticRouter location={path}>
        <App lab={Lab} calculator={Calculator} />
      </StaticRouter>,
    ),
  };
}
