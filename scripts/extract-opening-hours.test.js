import assert from "node:assert/strict";
import test from "node:test";

import {
  extractOpeningHoursText,
  extractVenuePage,
} from "./extract-opening-hours.js";

function pageData(connections) {
  return {
    props: {
      pageProps: {
        venue: {
          id: "lipas:40259",
          connections,
        },
      },
    },
  };
}

test("extracts opening-hours text verbatim", () => {
  const text = "Talvikausi:\n– ma 7.00-9.00";
  const result = extractOpeningHoursText(
    pageData([
      {
        sectionType: "OPENING_HOURS",
        name: text,
      },
    ]),
  );

  assert.equal(result, text);
});

test("joins multiple opening-hours connections", () => {
  const result = extractOpeningHoursText(
    pageData([
      {
        sectionType: "OPENING_HOURS",
        name: "Yleisöluistelu:\n– ma 8.00-16.00",
      },
      {
        sectionType: "OPENING_HOURS",
        name: "Huoltotauko 16.00-17.00",
      },
    ]),
  );

  assert.equal(
    result,
    "Yleisöluistelu:\n– ma 8.00-16.00\n\nHuoltotauko 16.00-17.00",
  );
});

test("allows explicitly missing opening hours", () => {
  assert.equal(extractOpeningHoursText(pageData([]), true), null);
});

test("extracts __NEXT_DATA__ and validates the source identity", () => {
  const html =
    '<script id="__NEXT_DATA__" type="application/json">' +
    JSON.stringify(
      pageData([
        {
          sectionType: "OPENING_HOURS",
          name: "Talvikausi:\n– ma 7.00-9.00",
        },
      ]),
    ) +
    "</script>";

  assert.deepEqual(
    extractVenuePage(
      html,
      "https://liikunta.hel.fi/fi/paikat/tprek:40259",
    ),
    {
      sourceId: "lipas:40259",
      openingHoursText: "Talvikausi:\n– ma 7.00-9.00",
    },
  );
});
