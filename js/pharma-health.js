/* Dashboard version: chart titles live in the HTML card headers,
   charts in the same row share a height, and headline numbers are computed
   from the CSV. Responsive details:
   - Every chart is built by a function that takes the width of its card,
     so charts fill half-width and full-width cards instead of a fixed 600px.
   - Charts re-render when the window is resized.
   - Larger fonts everywhere (axis, legend, in-chart text).
   - Legends sit above the plot so half-width charts keep their plot area. */

/* ---------------- CONFIG AESTHETICS ---------------- */

const FONT = "Helvetica Neue, Arial, sans-serif";
const INK = "#222222";
const MUTED = "#5a5a5a";

// In-chart text sizes (labels drawn as text marks), kept in one place
const TEXT = { title: 23, label: 18 };

const aesthetics = {
  font: FONT,
  view: { stroke: null },
  axis: {
    titleFontSize: TEXT.title,
    labelFontSize: TEXT.label,
    titleFontWeight: "bold",
    titleColor: INK,
    labelColor: MUTED,
    titlePadding: 16,
    labelPadding: 8,
    grid: false,
  },
  title: {
    fontSize: TEXT.title,
    subtitleFontSize: TEXT.label,
    fontWeight: "bold",
    color: INK,
    subtitleColor: MUTED,
    anchor: "start",
    offset: 24,
    subtitlePadding: 8,
  },
  legend: {
    orient: "top",
    direction: "horizontal",
    titleFontSize: TEXT.title,
    labelFontSize: TEXT.label,
    titleColor: INK,
    labelColor: MUTED,
    symbolSize: 160,
    rowPadding: 8,
    columnPadding: 20,
    offset: 20,
    titleLimit: 0, // no limit, so titles never clip
    labelLimit: 0,
  },
  header: { labelFontSize: TEXT.label, titleFontSize: TEXT.title },
};

// Charts with a single plot stretch to the card width
const fit = { type: "fit-x", contains: "padding" };

const DATA = { url: "./data/pharma-health.csv" };

/* ---------------- GRAPH 01 ---------------- */

function pharmaGraph01(w) {
  return {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    width: w,
    height: 380,
    autosize: fit,
    data: DATA,
    transform: [
      {
        window: [{ op: "lag", field: "Revenue USD BN", as: "Prev Revenue" }],
        groupby: ["Company Name"],
        sort: [{ field: "Year" }],
      },
      { filter: "isValid(datum['Prev Revenue']) && datum.Year >= 2012" },
      {
        aggregate: [
          { op: "sum", field: "Revenue USD BN", as: "Revenue" },
          { op: "sum", field: "Prev Revenue", as: "Prior Revenue" },
        ],
        groupby: ["Year", "Segment"],
      },
      {
        calculate: "(datum.Revenue / datum['Prior Revenue'] - 1) * 100",
        as: "YoY Change",
      },
    ],
    layer: [
      {
        mark: { type: "rect", color: "#f3f4f6", opacity: 0.5 },
        encoding: {
          x: {
            datum: 2020,
            type: "quantitative",
            scale: { domain: [2012, 2026] },
          },
          x2: { datum: 2023 },
        },
      },
      {
        mark: { type: "rule", color: "#f3f4f6", strokeDash: [4, 4] },
        encoding: { y: { datum: 0 } },
      },
      {
        mark: { type: "line", point: { size: 60 }, strokeWidth: 2.5 },
        encoding: {
          x: {
            field: "Year",
            type: "quantitative",
            // Fewer year labels on narrow cards so they stay level and legible
            axis: {
              format: "d",
              labelAngle: 0,
              tickCount: 14,
              labelOverlap: true,
            },
            title: null,
          },
          y: {
            field: "YoY Change",
            type: "quantitative",
            title: "YoY Revenue Change (%)",
            scale: { padding: 20 },
            axis: { format: ".0f", labelExpr: "datum.value + '%'" },
          },
          color: {
            field: "Segment",
            type: "nominal",
            legend: { columns: 3, title: null },
          },
          tooltip: [
            { field: "Segment" },
            { field: "Year", format: "d" },
            { field: "YoY Change", title: "YoY change (%)", format: ".1f" },
          ],
        },
      },
      {
        mark: {
          type: "text",
          align: "center",
          fontSize: TEXT.label,
          dy: -6,
          color: MUTED,
          fontWeight: "bold",
        },
        encoding: {
          x: { datum: 2021.5, type: "quantitative" },
          y: { datum: -30, type: "quantitative" },
          text: { value: ["COVID-19", "Years"] },
        },
      },
    ],
    config: aesthetics,
  };
}

/* ---------------- GRAPH 02 ---------------- */

function pharmaGraph02(w, overflow = 0) {
  // Facets can't auto-fit: guess room for company names and value labels,
  // then renderAll() trims any overflow it measures after the first draw
  const plotW = Math.max(90, w - 190 - overflow);
  return {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    data: DATA,
    transform: [
      {
        calculate:
          "datum.Year >= 2016 && datum.Year <= 2019 ? datum['Operating Income USD BN'] : null",
        as: "Early Income",
      },
      {
        calculate:
          "datum.Year >= 2023 && datum.Year <= 2026 ? datum['Operating Income USD BN'] : null",
        as: "Late Income",
      },
      {
        aggregate: [
          { op: "mean", field: "Early Income", as: "Early Income" },
          { op: "mean", field: "Late Income", as: "Late Income" },
        ],
        groupby: ["Company Name", "Segment"],
      },
      {
        calculate: "datum['Late Income'] - datum['Early Income']",
        as: "Income Change",
      },
    ],
    facet: {
      row: {
        field: "Segment",
        type: "nominal",
        title: null,
        sort: { field: "Income Change", op: "sum", order: "descending" },
        // Segment names above each panel replace the color legend, which
        // was wider than the plot in the narrow card
        header: {
          labelOrient: "top",
          labelAngle: 0,
          labelAnchor: "start",
          labelAlign: "left",
          labelFontSize: TEXT.title,
          labelFontWeight: "bold",
          labelColor: INK,
          labelPadding: 6,
        },
      },
    },
    spacing: 40,
    resolve: { scale: { y: "independent" }, axis: { x: "shared" } },
    spec: {
      width: plotW,
      height: { step: 24 },
      encoding: {
        x: {
          field: "Income Change",
          type: "quantitative",
          // Two-line axis title so it never overhangs the narrow plot
          title: ["Change in Operating Income", "(USD billions)"],
          scale: { domain: [-8, 16] },
          axis: { grid: true, tickCount: 4 },
        },
        y: {
          field: "Company Name",
          type: "nominal",
          title: null,
          sort: { field: "Income Change", order: "descending" },
          axis: { labelLimit: 200 },
        },
      },
      layer: [
        {
          mark: "bar",
          encoding: {
            color: {
              field: "Segment",
              type: "nominal",
              legend: null,
            },
            tooltip: [
              { field: "Company Name", title: "Company" },
              { field: "Segment" },
              {
                field: "Income Change",
                title: "Change (Billion USD)",
                format: "+.2f",
              },
              {
                field: "Early Income",
                title: "Avg 2016–19 (Billion USD)",
                format: ".2f",
              },
              {
                field: "Late Income",
                title: "Avg 2023–26 (Billion USD)",
                format: ".2f",
              },
            ],
          },
        },
        {
          transform: [{ filter: "datum['Income Change'] >= 0" }],
          mark: {
            type: "text",
            align: "left",
            dx: 4,
            fontSize: TEXT.label,
            color: INK,
          },
          encoding: {
            text: {
              field: "Income Change",
              type: "quantitative",
              format: "+.1f",
            },
          },
        },
        {
          transform: [{ filter: "datum['Income Change'] < 0" }],
          mark: {
            type: "text",
            align: "right",
            dx: -4,
            fontSize: TEXT.label,
            color: INK,
          },
          encoding: {
            text: {
              field: "Income Change",
              type: "quantitative",
              format: "+.1f",
            },
          },
        },
      ],
    },
    config: aesthetics,
  };
}

/* ---------------- GRAPH 03 ---------------- */

function pharmaGraph03(w) {
  return {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    width: w,
    // Taller rows so this card ends level with Chart 2 beside it
    height: { step: 34 },
    autosize: fit,
    data: DATA,
    transform: [
      { filter: "datum.Year >= 2016" },
      {
        calculate: "datum.Year <= 2019 ? datum['Operating Margin %'] : null",
        as: "Early Margin",
      },
      {
        calculate: "datum.Year >= 2023 ? datum['Operating Margin %'] : null",
        as: "Late Margin",
      },
      {
        joinaggregate: [
          { op: "mean", field: "Early Margin", as: "Early Mean" },
          { op: "mean", field: "Late Margin", as: "Late Mean" },
        ],
        groupby: ["Company Name"],
      },
      {
        calculate: "datum['Late Mean'] - datum['Early Mean']",
        as: "Margin Change",
      },
    ],
    mark: "rect",
    encoding: {
      x: {
        field: "Year",
        type: "ordinal",
        title: null,
        scale: { paddingInner: 0.05 },
        axis: {
          orient: "top",
          labelAngle: 0,
          // Short years ('16) on narrow cards; every other year on phones
          labelFontWeight: {
            condition: {
              test: "datum.value >= 2020 && datum.value <= 2023",
              value: "bold",
            },
            value: "normal",
          },
          labelColor: {
            condition: {
              test: "datum.value >= 2020 && datum.value <= 2023",
              value: INK,
            },
            value: MUTED,
          },
        },
      },
      y: {
        field: "Company Name",
        type: "nominal",
        title: null,
        sort: { field: "Margin Change", op: "mean", order: "ascending" },
        scale: { paddingInner: 0.05 },
      },
      color: {
        field: "Operating Margin %",
        type: "quantitative",
        title: "Operating margin (%)",
        scale: { scheme: "redblue", domain: [-15, 45], domainMid: 0 },
        legend: {
          gradientLength: Math.min(360, w * 0.5),
          gradientThickness: 14,
        },
      },
      tooltip: [
        { field: "Company Name", title: "Company" },
        { field: "Segment" },
        { field: "Year", format: "d" },
        { field: "Operating Margin %", title: "Operating margin (%)" },
        { field: "Margin Change", title: "Margin change (%)", format: "+.1f" },
      ],
    },
    config: aesthetics,
  };
}

/* ---------------- GRAPH 04 ---------------- */

function pharmaGraph04(w) {
  return {
    $schema: "https://vega.github.io/schema/vega-lite/v5.json",
    width: w,
    height: 540,
    autosize: fit,
    layer: [
      {
        data: DATA,
        transform: [
          {
            calculate:
              "datum.Year >= 2016 && datum.Year <= 2019 ? datum['Operating Margin %'] : null",
            as: "Early Margin",
          },
          {
            calculate:
              "datum.Year >= 2023 && datum.Year <= 2026 ? datum['Operating Margin %'] : null",
            as: "Late Margin",
          },
          {
            calculate:
              "datum.Year >= 2016 && datum.Year <= 2019 ? datum['Revenue USD BN'] : null",
            as: "Early Revenue",
          },
          {
            calculate:
              "datum.Year >= 2023 && datum.Year <= 2026 ? datum['Revenue USD BN'] : null",
            as: "Late Revenue",
          },
          {
            aggregate: [
              { op: "mean", field: "Early Margin", as: "Early Margin" },
              { op: "mean", field: "Late Margin", as: "Late Margin" },
              { op: "mean", field: "Early Revenue", as: "Early Revenue" },
              { op: "mean", field: "Late Revenue", as: "Late Revenue" },
            ],
            groupby: ["Company Name", "Segment"],
          },
          {
            calculate: "datum['Late Margin'] - datum['Early Margin']",
            as: "Margin Change",
          },
          {
            calculate:
              "(datum['Late Revenue'] / datum['Early Revenue'] - 1) * 100",
            as: "Revenue Change",
          },
        ],
        encoding: {
          x: {
            field: "Revenue Change",
            type: "quantitative",
            title: "Change in Revenue (Symlog Scale)",
            scale: {
              type: "symlog",
              constant: 10,
              domain: [-100, 5500],
              nice: false,
            },
            axis: {
              values: [-25, 0, 25, 100, 500, 2500],
              format: ",d",
              labelExpr: "datum.label + '%'",
            },
          },
          y: {
            field: "Margin Change",
            type: "quantitative",
            title: "Change in Operating Margin",
            scale: { domain: [-45, 15] },
            axis: {
              labelExpr: "(datum.value > 0 ? '+' : '') + datum.value + '%'",
            },
          },
        },
        layer: [
          {
            mark: {
              type: "point",
              filled: true,
              size: 250,
              opacity: 0.85,
              stroke: "white",
              strokeWidth: 1.5,
            },
            encoding: {
              color: {
                field: "Segment",
                type: "nominal",
                // No legend: this chart sits beside Chart 1, whose legend uses the
                // same segment colors (noted in the card subtitle)
                legend: null,
              },
              tooltip: [
                { field: "Company Name", title: "Company" },
                { field: "Segment" },
                { field: "Margin Change", title: "Margin change (%)" },
                { field: "Early Margin", title: "Margin 2016–19 (%)" },
                { field: "Late Margin", title: "Margin 2023–26 (%)" },
                { field: "Revenue Change", title: "Revenue change (%)" },
              ],
            },
          },
          {
            transform: [{ filter: "abs(datum['Margin Change']) >= 4" }],
            mark: {
              type: "text",
              align: "right",
              dx: -12,
              fontSize: TEXT.label,
              color: INK,
            },
            encoding: { text: { field: "Company Name" } },
          },
        ],
      },
      {
        data: { values: [{}] },
        mark: { type: "rule", color: "#666666", strokeDash: [4, 4] },
        encoding: { x: { datum: 0 } },
      },
      {
        data: { values: [{}] },
        mark: { type: "rule", color: "#666666", strokeDash: [4, 4] },
        encoding: { y: { datum: 0 } },
      },
      {
        data: {
          values: [
            { x: 1500, y: 12, text: ["Revenue ↑", "Margin ↑"] },
            { x: -25, y: 12, text: ["Revenue ↓", "Margin ↑"] },
            { x: 150, y: -36, text: ["Revenue ↑", "Margin ↓"] },
            { x: -25, y: -36, text: ["Revenue ↓", "Margin ↓"] },
          ],
        },
        mark: {
          type: "text",
          color: MUTED,
          fontSize: TEXT.label,
          fontWeight: "bold",
          baseline: "middle",
          lineHeight: 26,
        },
        encoding: {
          x: { field: "x", type: "quantitative" },
          y: { field: "y", type: "quantitative" },
          text: { field: "text" },
        },
      },
    ],
    config: aesthetics,
  };
}

/* ---------------- RENDER (and re-render on resize) ---------------- */

const charts = [
  ["#pharma-graph-01", pharmaGraph01],
  ["#pharma-graph-02", pharmaGraph02],
  ["#pharma-graph-03", pharmaGraph03],
  ["#pharma-graph-04", pharmaGraph04],
];

const lastWidth = {};

function renderAll() {
  for (const [id, build] of charts) {
    const el = document.querySelector(id);
    const w = Math.floor(el.parentElement.clientWidth);
    if (w && w !== lastWidth[id]) {
      lastWidth[id] = w;
      vegaEmbed(id, build(w), { actions: false }).then((res) => {
        // If a chart drew wider than its card (only the faceted Chart 2 can),
        // redraw it once, narrower by the measured overflow
        const drawn = res.view.container().querySelector("svg, canvas");
        const extra = drawn
          ? Math.ceil(drawn.getBoundingClientRect().width - w)
          : 0;
        if (extra > 0) vegaEmbed(id, build(w, extra), { actions: false });
      });
    }
  }
}

renderAll();

let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(renderAll, 200);
});

/* ---------------- HEADLINE NUMBERS ---------------- */

// Computed from the same CSV so the tiles always match the charts
fetch(DATA.url)
  .then((r) => r.text())
  .then((text) => {
    const [head, ...lines] = text.trim().split("\n");
    const cols = head.split(",");
    const rows = lines.map((l) => {
      const v = l.split(",");
      return Object.fromEntries(cols.map((c, i) => [c, v[i]]));
    });
    const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    const byCo = {};
    const revByYear = {};
    for (const r of rows) {
      const y = +r.Year;
      const rev = +r["Revenue USD BN"];
      revByYear[y] = (revByYear[y] || 0) + rev;
      const p =
        y >= 2016 && y <= 2019 ? "e" : y >= 2023 && y <= 2026 ? "l" : null;
      if (!p) continue;
      const c = (byCo[r["Company Name"]] ||= {
        em: [],
        lm: [],
        er: [],
        lr: [],
      });
      c[p + "m"].push(+r["Operating Margin %"]);
      c[p + "r"].push(rev);
    }
    const cos = Object.values(byCo);
    const n = cos.length;
    const marginDown = cos.filter((c) => mean(c.lm) < mean(c.em)).length;
    const revUp = cos.filter((c) => mean(c.lr) > mean(c.er)).length;
    const growth = cos
      .map((c) => mean(c.lr) / mean(c.er) - 1)
      .sort((a, b) => a - b);
    const median =
      n % 2 ? growth[(n - 1) / 2] : (growth[n / 2 - 1] + growth[n / 2]) / 2;
    // Combined revenue: peak year up to 2023, then the change the year after
    const years = Object.keys(revByYear)
      .map(Number)
      .filter((y) => y <= 2023);
    const peak = years.reduce((a, b) => (revByYear[b] > revByYear[a] ? b : a));
    const drop = revByYear[peak + 1] / revByYear[peak] - 1;

    document.querySelector("#kpi-margin").textContent = `${marginDown} of ${n}`;
    document.querySelector("#kpi-revenue").textContent = `${revUp} of ${n}`;
    document.querySelector("#kpi-median").textContent =
      `${median >= 0 ? "+" : "−"}${Math.abs(Math.round(median * 100))}%`;
    document.querySelector("#kpi-drop").textContent =
      `${drop >= 0 ? "+" : "−"}${Math.abs(drop * 100).toFixed(1)}%`;
    document.querySelector("#kpi-drop-label").textContent =
      `change in combined revenue in ${peak + 1}, after the ${peak} peak`;
  });
