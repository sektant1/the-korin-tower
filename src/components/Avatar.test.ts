import assert from "node:assert/strict";
import { test } from "node:test";
import { NextIntlClientProvider } from "next-intl";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GuestAvatar } from "./Avatar";

test("renders guest pixel art with at most one SVG node per color", () => {
  const html = renderToStaticMarkup(createElement(
    NextIntlClientProvider,
    {
      locale: "pt",
      timeZone: "UTC",
      messages: { posts: { guest: "Visitante" } },
      children: createElement(GuestAvatar),
    },
  ));

  assert.match(html, /<svg[^>]*viewBox="0 0 20 20"/);
  assert.match(html, /title="Visitante"/);
  assert.equal((html.match(/<(?:rect|path)\b/g) ?? []).length, 8);
});
