"use strict";
const $ = (s) => document.querySelector(s),
  years = [2020, 2021, 2022, 2023, 2024, 2025],
  paths = {
    home: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    company: "M3 21h18M5 21V3h10v18M15 9h5v12M8 7h4M8 11h4M8 15h4",
    list: "M10 5h11M10 12h11M10 19h11M2 5l2 2 3-4M2 12l2 2 3-4M2 19l2 2 3-4",
    back: "M3 12a9 9 0 1 0 3-6L3 9M3 3v6h6M12 7v6l4 2",
    lab: "M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1zM12 6v15",
    star: "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
    search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
    full: "M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6",
    rise: "M2 17l7-7 5 4 8-9M15 5h7v7",
    down: "M2 6l7 7 5-4 8 9M15 18h7v-7",
    flag: "M5 22V3q4-2 8 0t8 0v10q-4 2-8 0t-8 0",
  };
const icon = (k, c = "currentColor") =>
  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="' +
  c +
  '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>';
const pages = {
  home: "市场概览",
  company: "企业分析",
  list: "重点复核",
  back: "预测复盘",
  lab: "研究方法",
  star: "我的关注",
};
const colors = [
    "#068879",
    "#334f78",
    "#e5a348",
    "#7798b0",
    "#9473ae",
    "#c76b47",
    "#6198c8",
  ],
  [teal, blue, gold, gray] = colors;
const labels = [
  "历史延续",
  "选窗 SVR",
  "Huber",
  "LightGBM",
  "固定 SVR",
  "Ridge",
  "缩尾 Ridge",
  "E10",
  "E13",
  "E15",
  "R3",
  "R5",
  "Huber · 重训",
  "树模型 · 重训",
  "SVR · 重训",
  "岭回归 · 重训",
  "缩尾岭 · 重训",
];
const names = [
  "基期 ROA",
  "上期 ROA",
  "ROA 变动",
  "净利率",
  "毛利率",
  "资产负债率",
  "流动比率",
  "总资产对数",
  "资产周转率",
  "应收账款占比",
  "存货占比",
  "营收增长率",
  "经营现金流资产比",
  "经营现金流收入比",
];
const formula = [
  "归母净利润 / 期初资产",
  "上一年归母净利润 / 其期初资产",
  "基期减上期 ROA",
  "归母净利润 / 营业收入",
  "（收入 − 营业成本）/ 收入",
  "负债 / 总资产",
  "流动资产 / 流动负债",
  "期末总资产（元）的自然对数",
  "营业收入 / 平均总资产",
  "应收账款 / 总资产",
  "存货 / 总资产",
  "营业收入同比增幅",
  "经营现金流净额 / 期初资产",
  "经营现金流净额 / 营业收入",
];
const types = ["盈利延续", "亏损延续", "可能转亏", "可能扭亏"],
  sets = ["P", "PD", "PO", "DO", "PC", "DC", "OC", "F"],
  from = location.hash.slice(1).split("/");
let page = Object.hasOwn(pages, from[0]) ? from[0] : "home",
  Y = years.includes(+from[1]) ? +from[1] : 2025,
  code = /^\d{6}$/.test(from[2]) ? from[2] : "600519",
  rev = ["back", "lab"].includes(page) || from[3] == "r",
  tab = /^[0-3]$/.test(from[4]) ? +from[4] : 0,
  plot = 0,
  metric = 1,
  bits = 7,
  algo = 0,
  filter = "全部",
  sort = "gap",
  desc = true,
  pg = 0,
  budget = 10,
  threshold = 10,
  scope = 0,
  group = "全部",
  model = 1,
  inc = 0,
  compare = "",
  search = "",
  seq = 0,
  loading = false,
  charts = [],
  timer;
const bag = {},
  pool = {},
  memo = {},
  get = (k) => {
    try {
      return localStorage.getItem("roa-" + k) || "";
    } catch {
      return "";
    }
  },
  stars = new Set(get("stars").split(",").filter(Boolean));
function put(k, v) {
  try {
    localStorage.setItem("roa-" + k, v);
  } catch {
    toast("本机存储不可用");
  }
}
const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    ),
  fmt = (v, n = 2) =>
    v == null || !Number.isFinite(+v)
      ? "—"
      : (+v).toLocaleString("en-US", {
          minimumFractionDigits: n,
          maximumFractionDigits: n,
        }),
  pct = (v) => (v == null ? "—" : fmt(v) + "%"),
  num = (v) => fmt(v, 0),
  sign = (v) => (v > 0 ? "+" : "") + fmt(v),
  avg = (a) => a.reduce((s, v) => s + v, 0) / a.length,
  sorted = (a) => a.filter((x) => x != null).sort((a, b) => a - b),
  med = (a) => {
    let x = sorted(a),
      n = x.length;
    return n ? (x[n >> 1] + x[(n - 1) >> 1]) / 2 : null;
  },
  ratio = (n, d) => (d ? pct((100 * n) / d) : "—"),
  abs = Math.abs;
const btn = (s, fn, cls = "") =>
    '<button class="' + cls + '" onclick="' + fn + '">' + s + "</button>",
  row = (a, b) => '<div class="row">' + a + b + "</div>",
  h = (s) => "<h2>" + s + "</h2>",
  note = (s) => '<div class="note">' + s + "</div>",
  card = (s) => '<section class="card">' + s + "</section>",
  pair = (a, b, cl = "pair") => '<div class="' + cl + '">' + a + b + "</div>",
  pill = (s, c = "") => '<span class="tag ' + c + '">' + s + "</span>",
  dot = (c) => '<i class="dot" style="background:' + c + '"></i>',
  jump = (r) =>
    btn(
      esc(r.name) + " <small>" + r.c + "</small>",
      "company('" + r.c + "')",
      "link",
    );
function select(vals, v, fn) {
  return (
    '<select onchange="' +
    fn +
    '">' +
    vals
      .map((a) => {
        let [x, l] = Array.isArray(a) ? a : [a, a];
        return (
          '<option value="' +
          x +
          '" ' +
          (v == x ? "selected" : "") +
          ">" +
          l +
          "</option>"
        );
      })
      .join("") +
    "</select>"
  );
}
function tabs(a, v, k = "tab", cl = "tabs") {
  return (
    '<div class="' +
    cl +
    '">' +
    a
      .map((t, j) => btn(t, k + "=" + j + ";render()", v === j ? "on" : ""))
      .join("") +
    "</div>"
  );
}
function table(head, data) {
  return (
    '<div class="scroll"><table><thead><tr>' +
    head.map((x) => "<th>" + x + "</th>").join("") +
    "</tr></thead><tbody>" +
    data
      .map(
        (r) => "<tr>" + r.map((x) => "<td>" + x + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function toast(s) {
  $("#toast").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 2600);
}
async function load(k) {
  if (!(k in bag))
    bag[k] = await fetch("./data/" + k + ".json").then((r) => {
      if (!r.ok) throw Error(k);
      return r.json();
    });
  return bag[k];
}
async function market(y) {
  if (!pool[y]) {
    let a = (await load(y)).map(([c, name, m, f]) => ({
      c,
      name,
      y,
      m,
      f,
      base: m[0],
      v: m[1],
      gap: abs(m[1] - m[0]),
      change: m[1] - m[0],
      spread: Math.max(...m.slice(1, 4)) - Math.min(...m.slice(1, 4)),
      type: m[0] >= 0 ? (m[1] >= 0 ? 0 : 2) : m[1] < 0 ? 1 : 3,
      cf: f[12] != null && m[0] * f[12] < 0,
      anomaly: abs(m[0]) > 100 || abs(f[3]) > 100 || f[7] < Math.log(1e8),
    }));
    for (let k of ["gap", "spread"])
      a.slice()
        .sort((x, z) => z[k] - x[k] || x.c.localeCompare(z.c))
        .forEach((r, i) => (r[k + "Rank"] = i + 1));
    pool[y] = a;
  }
  return pool[y];
}
function go(p, t = 0) {
  if (p === "home") rev = false;
  page = p;
  tab = t;
  pg = 0;
  search = "";
  if (["back", "lab"].includes(p)) rev = true;
  render();
  scrollTo(0, 0);
}
function mode(r) {
  rev = r;
  if (!r && ["back", "lab"].includes(page)) go("home");
  else if (r && page === "home") go("back");
  else render();
}
function company(c) {
  code = c;
  $("#q").value = "";
  $("#suggest").innerHTML = "";
  go("company");
}
function listing(f = "全部") {
  filter = f;
  sort = "gap";
  desc = true;
  go("list");
}
function star(c) {
  stars.has(c) ? stars.delete(c) : stars.add(c);
  put("stars", [...stars].join(","));
  render();
}
const data = () => pool[Y],
  find = (c, y = Y) => pool[y]?.find((r) => r.c == c),
  yrs = () => years.filter((y) => y <= Y),
  current = () => find(code),
  late = (r) => r.c == "000820" && r.y == 2021;
function download(name, body) {
  let u = URL.createObjectURL(
      new Blob(["\uFEFF", body], { type: "text/plain;charset=utf-8" }),
    ),
    a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 500);
}
function chart(labels, draw, height = 246) {
  let i = charts.push(draw) - 1;
  return (
    '<div class="legend">' +
    labels.map((x, k) => "<span>" + dot(colors[k]) + x + "</span>").join("") +
    '</div><div class="chart"><canvas id="g' +
    i +
    '" style="height:' +
    height +
    'px"></canvas><div class="tip"></div></div>'
  );
}
function paint() {
  charts.forEach((draw, i) => {
    let el = $("#g" + i);
    if (!el) return;
    let W = el.clientWidth,
      H = el.clientHeight,
      d = devicePixelRatio || 1;
    el.width = W * d;
    el.height = H * d;
    let ctx = el.getContext("2d");
    ctx.scale(d, d);
    let tip = el.nextSibling;
    const line = (x, y, a, b, c = "#e5ecef") => {
        ctx.strokeStyle = c;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(a, b);
        ctx.stroke();
      },
      txt = (x, y, s, align = "center") => {
        ctx.font = "11px system-ui";
        ctx.fillStyle = "#698093";
        ctx.textAlign = align;
        ctx.fillText(s, x, y);
      };
    let hit = draw(ctx, W, H, line, txt);
    el.onpointermove = (e) => {
      let p = hit(e.offsetX, e.offsetY);
      tip.textContent = p?.[0] || "";
      tip.style.cssText =
        "display:" +
        (p ? "block" : "none") +
        ";left:" +
        Math.max(0, Math.min(W - 180, e.offsetX + 12)) +
        "px;top:" +
        Math.max(0, e.offsetY - 83) +
        "px";
      el.style.cursor = p?.[1] ? "pointer" : "default";
    };
    el.onclick = (e) => hit(e.offsetX, e.offsetY)?.[1]?.();
    el.onpointerleave = () => (tip.style.display = "none");
  });
}
window.addEventListener("resize", paint);
function lines(xs, ls, series, unit = "", fill = false, height = 235) {
  return chart(
    ls,
    (ctx, w, h, l, t) => {
      let a = series.flat().filter((x) => x != null),
        lo = Math.min(0, ...a),
        hi = Math.max(0.01, ...a),
        X = (i) => 46 + (i * (w - 68)) / Math.max(1, xs.length - 1),
        Y = (v) => h - 27 - ((h - 42) * (v - lo)) / (hi - lo);
      for (let i = 0; i <= 4; i++) {
        let v = lo + ((hi - lo) * i) / 4;
        l(46, Y(v), w - 18, Y(v));
        t(39, Y(v) + 4, fmt(v, hi - lo > 30 ? 0 : 1) + unit, "right");
      }
      xs.forEach((x, i) => {
        if (i % Math.ceil(xs.length / Math.max(3, Math.floor(w / 57))) === 0)
          t(X(i), h - 5, x);
      });
      series.forEach((s, j) => {
        ctx.beginPath();
        let last = false;
        s.forEach((v, i) => {
          if (v != null) {
            last ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v));
          }
          last = v != null;
        });
        ctx.strokeStyle = colors[j];
        ctx.lineWidth = 2.3;
        ctx.stroke();
        if (fill) {
          ctx.lineTo(X(s.length - 1), Y(0));
          ctx.lineTo(X(0), Y(0));
          ctx.closePath();
          let g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, colors[j] + "48");
          g.addColorStop(1, colors[j] + "02");
          ctx.fillStyle = g;
          ctx.fill();
        }
        if (xs.length < 14)
          s.forEach((v, i) => {
            if (v != null) {
              ctx.beginPath();
              ctx.arc(X(i), Y(v), 3.3, 0, 7);
              ctx.fillStyle = colors[j];
              ctx.fill();
            }
          });
      });
      return (x) => {
        let i = Math.round(((x - 46) * (xs.length - 1)) / (w - 68));
        return xs[i] != null
          ? [
              xs[i] +
                "\n" +
                ls
                  .map((n, k) => n + "  " + fmt(series[k][i]) + unit)
                  .join("\n"),
            ]
          : null;
      };
    },
    height,
  );
}
function bars(labels, vs, u = "%", n = 2) {
  let lo = Math.min(0, ...vs),
    hi = Math.max(0, ...vs),
    scale = 100 / (hi - lo || 1);
  return (
    '<div class="bars">' +
    vs
      .map(
        (v, i) =>
          '<div class="bar"><span>' +
          labels[i] +
          '</span><div class="track"><i style="left:' +
          (Math.min(0, v) - lo) * scale +
          "%;width:" +
          abs(v) * scale +
          "%;background:" +
          colors[i % 7] +
          '"></i></div><b>' +
          fmt(v, n) +
          u +
          "</b></div>",
      )
      .join("") +
    "</div>"
  );
}
function kpi(items) {
  return (
    '<div class="metrics">' +
    items
      .map(([label, v, u, sub, k, a], i) => {
        let spark = "";
        if (a?.length > 1) {
          let lo = Math.min(...a),
            hi = Math.max(...a),
            p = a
              .map((x, j) =>
                [
                  (j * 90) / (a.length - 1),
                  32 - (27 * (x - lo)) / (hi - lo || 1),
                ].join(","),
              )
              .join(" ");
          spark =
            '<svg class="spark" viewBox="-2 0 96 41"><title>各年 ' +
            a.map((x) => fmt(x)).join(" / ") +
            '</title><polygon points="0,40 ' +
            p +
            ' 90,40" fill="' +
            colors[i] +
            '12"/><polyline points="' +
            p +
            '" fill="none" stroke="' +
            colors[i] +
            '" stroke-width="2.2"/></svg>';
        }
        return (
          '<div class="card metric"><label>' +
          icon(k || "rise", colors[i]) +
          label +
          "</label><strong>" +
          v +
          "<i>" +
          u +
          "</i></strong><small>" +
          sub +
          "</small>" +
          spark +
          "</div>"
        );
      })
      .join("") +
    "</div>"
  );
}

function scatter(a) {
  return chart(
    types,
    (ctx, w, h, l, t) => {
      let lim = (v) => Math.min(30, Math.max(-30, v)),
        X = (v) => 35 + ((lim(v) + 30) * (w - 50)) / 60,
        Z = (v) => h - 27 - ((lim(v) + 30) * (h - 45)) / 60;
      for (let v = -30; v <= 30; v += 15) {
        let c = v === 0 ? "#849aa3" : "#edf0f3";
        l(X(v), 18, X(v), h - 27, c);
        l(35, Z(v), w - 15, Z(v), c);
        t(X(v), h - 6, v + "%");
        t(31, Z(v) + 4, v + "%", "right");
      }
      l(35, h - 27, w - 15, 18, blue);
      a.forEach((r) => {
        ctx.beginPath();
        ctx.fillStyle = colors[r.type] + "77";
        ctx.arc(X(r.base), Z(r.v), 2.1, 0, 7);
        ctx.fill();
      });
      return (x, y) => {
        let d = 64,
          b;
        for (let r of a) {
          let e = (X(r.base) - x) ** 2 + (Z(r.v) - y) ** 2;
          if (e < d) {
            d = e;
            b = r;
          }
        }
        return b
          ? [
              b.name + " " + b.c + "\n" + pct(b.base) + " → " + pct(b.v),
              () => company(b.c),
            ]
          : null;
      };
    },
    222,
  );
}
const title = (a, b, c = "") =>
  '<div class="heading"><div><h1>' +
  a +
  "</h1><p>" +
  b +
  '</p></div><div class="actions">' +
  c +
  "</div></div>";
function home() {
  let a = data(),
    n = a.length,
    cnt = types.map((_, j) => a.filter((r) => r.type == j).length),
    b = 0;
  let ring = cnt
    .map((v, i) => {
      let z = b;
      b += (v * 360) / n;
      return (
        colors[i] +
        " " +
        z +
        "deg " +
        (b - 0.75) +
        "deg,white " +
        (b - 0.75) +
        "deg " +
        b +
        "deg"
      );
    })
    .join(",");
  let stat = yrs().map((y) => {
      let d = pool[y];
      return [
        d.length,
        med(d.map((r) => r.v)),
        (100 * d.filter((r) => r.change < 0).length) / d.length,
        Math.ceil(d.length * 0.1),
      ];
    }),
    s = stat.at(-1);
  let hist = (k) => {
    let bins = Array(31).fill(0);
    a.forEach((r) => bins[Math.min(30, Math.max(0, Math.round(r[k]) + 12))]++);
    return bins.map((x) => (x * 100) / n);
  };
  return (
    title(
      "市场概览",
      Y + " 财年盈利预测　 /　 信息截止日 " + Y + " 年 4 月 30 日",
      pill("●　" + bag.audit[Y].window + " · 验证选窗 SVR", "pill") +
        btn("查看复核清单　→", "listing()", "primary"),
    ) +
    kpi(
      [
        ["样本公司", num(n), "家", "沪深 A 股", "company"],
        [
          "预测 ROA 中位数",
          fmt(s[1]),
          "%",
          "基期 " + pct(med(a.map((r) => r.base))),
          "rise",
        ],
        [
          "预测下降占比",
          fmt(s[2]),
          "%",
          num(a.filter((r) => r.change < 0).length) + " 家",
          "down",
        ],
        ["重点复核", num(s[3]), "家", "分歧前 10%", "flag"],
      ].map((x, i) => x.concat([stat.map((v) => v[i])])),
    ) +
    pair(
      card(
        row(
          h("资产收益率分布"),
          tabs(["分布", "四象限"], plot, "plot", "seg"),
        ) +
          (plot
            ? scatter(a)
            : lines(
                Array.from({ length: 31 }, (_, i) => i - 12 + "%"),
                ["预测 ROA", "基期 ROA"],
                [hist("v"), hist("base")],
                "%",
                true,
                222,
              )) +
          "<p>" +
          (plot
            ? "横轴为基期，纵轴为预测。超出 ±30% 的点归入边界，点击查看企业。"
            : "横轴为 ROA，纵轴为公司占比。按 1 个百分点分箱，尾部并入两端。") +
          "</p>",
      ) + "",
      card(
        row(h("盈利状态变化"), "<small>公司占比</small>") +
          '<div class="ringwrap"><div class="ring" style="background:conic-gradient(' +
          ring +
          ')"><div class="hole"><b>' +
          num(n) +
          '</b><small>样本企业</small></div></div><div class="ringlist">' +
          types
            .map((x, i) =>
              btn(
                row(
                  "<span>" + dot(colors[i]) + x + "</span>",
                  "<b>" + fmt((cnt[i] * 100) / n, 1) + "%</b>",
                ),
                "listing('" + x + "')",
              ),
            )
            .join("") +
          "</div></div><p>点击分类查看企业清单，ROA 等于零归入非亏损。</p>",
      ),
      "grid",
    ) +
    card(
      row(h("优先复核企业"), btn("查看全部　↗", "listing()", "link")) +
        "<p>按选窗 SVR 与基期 ROA 的绝对差排序。分歧较大时，先核查资产基数和利润来源。</p>" +
        stocks(
          a
            .slice()
            .sort((x, y) => x.gapRank - y.gapRank)
            .slice(0, 6),
        ),
    )
  );
}
function stocks(a, extra = false) {
  const tag = (r) =>
    pill(types[r.type], r.type == 2 ? "warn" : "") +
    (r.anomaly
      ? " " + pill("比率或规模异常", "warn")
      : r.cf
        ? " " + pill("现金流背离", "warn")
        : "");
  return table(
    [
      "企业 / 代码",
      "基期 ROA",
      "预测 ROA",
      "调整 (pp)",
      "模型极差 (pp)",
      "复核提示",
      ...(extra && rev ? ["实际 ROA"] : []),
      "关注",
    ],
    a.map((r) => [
      jump(r),
      pct(r.base),
      "<b>" + pct(r.v) + "</b>",
      '<span class="' +
        (r.change >= 0 ? "pos" : "neg") +
        '">' +
        sign(r.change) +
        "</span>",
      fmt(r.spread),
      tag(r),
      ...(extra && rev ? [pct(r.actual)] : []),
      btn(stars.has(r.c) ? "★" : "☆", "star('" + r.c + "')", "link"),
    ]),
  );
}
function filtered() {
  return data()
    .filter(
      (r) =>
        (page != "star" || stars.has(r.c)) &&
        (!search || match(r, search)) &&
        (filter == "全部" ||
          types[r.type] == filter ||
          {
            "重点 10%": r.gapRank <= Math.ceil(data().length / 10),
            模型分歧: r.spreadRank <= Math.ceil(data().length / 10),
            现金流背离: r.cf,
            比率或规模异常: r.anomaly,
            基期亏损: r.base < 0,
            高负债: r.f[5] >= 50,
          }[filter]),
    )
    .sort(
      (a, b) => (desc ? 1 : -1) * (b[sort] - a[sort]) || a.c.localeCompare(b.c),
    );
}
function exportList() {
  let a = filtered();
  download(
    Y + "复核清单.csv",
    [
      [
        "代码",
        "公司",
        "基期ROA%",
        "预测ROA%",
        "调整pp",
        "模型极差pp",
        "盈亏状态",
        "现金流背离",
        "异常提示",
        ...(rev ? ["实际ROA%"] : []),
      ],
      ...a.map((r) => [
        "'" + r.c,
        r.name,
        r.base,
        r.v,
        r.change,
        r.spread,
        types[r.type],
        r.cf,
        r.anomaly,
        ...(rev ? [r.actual] : []),
      ]),
    ]
      .map((r) =>
        r
          .map(
            (x) =>
              '"' +
              String(x)
                .replace(/^[=+@-](?=[^\d])/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n"),
  );
}
function list() {
  let a = filtered(),
    max = Math.max(0, Math.ceil(a.length / 15) - 1);
  pg = Math.min(pg, max);
  return (
    title(
      pages[page],
      Y +
        " 财年 · " +
        num(a.length) +
        " 家符合条件　/　预测调整与模型极差以百分点计",
      btn("导出 CSV ↓", "exportList()", "primary"),
    ) +
    card(
      row(
        '<div class="flex"><input aria-label="筛选公司" placeholder="在清单内搜索，回车确认" value="' +
          esc(search) +
          '" onchange="search=this.value;pg=0;render()">' +
          select(
            [
              ["gap", "基准分歧"],
              ["spread", "模型极差"],
              ["v", "预测 ROA"],
              ["change", "预测调整"],
              ["base", "基期 ROA"],
            ],
            sort,
            "sort=this.value;pg=0;render()",
          ) +
          btn(desc ? "降序 ↓" : "升序 ↑", "desc=!desc;pg=0;render()") +
          "</div>",
        btn("复核预算模拟 ↗", "go('back',1)", "link"),
      ) +
        '<div class="tabs">' +
        [
          "全部",
          "重点 10%",
          "模型分歧",
          ...types,
          "现金流背离",
          "比率或规模异常",
          "基期亏损",
          "高负债",
        ]
          .map((f) =>
            btn(
              f,
              "filter='" + f + "';pg=0;render()",
              filter === f ? "on" : "",
            ),
          )
          .join("") +
        "</div>" +
        "<p>模型分歧取选窗 SVR、Huber、LightGBM 极差前 10%。现金流背离指利润与经营现金流异号。异常提示指基期 ROA 或净利率绝对值超过 100%，或期末资产低于一亿元。高负债分界为 50%。这些是筛查条件，非信用评级。</p>" +
        (a.length
          ? stocks(a.slice(pg * 15, pg * 15 + 15), true) +
            row(
              "<small>第 " + (pg + 1) + " / " + (max + 1) + " 页</small>",
              '<div class="actions">' +
                btn("上一页", "pg=Math.max(pg-1,0);render()") +
                btn("下一页", "pg++;render()") +
                "</div>",
            )
          : note(
              "暂无匹配企业。关注记录保存在本浏览器，仅展示本年有样本的公司。",
            )),
    ) +
    (page == "star" ? compareView(a.slice(0, 5)) : "")
  );
}
function compareView(a) {
  return a.length
    ? card(
        h("企业横向对照 · 当前前五家") +
          table(
            ["同年指标", ...a.map((r) => jump(r))],
            names.map((t, i) => [t, ...a.map((r) => unit(r.f[i], i))]),
          ),
      )
    : "";
}
const unit = (x, i) =>
  x == null
    ? "—"
    : fmt(x) +
      ([6, 8].includes(i) ? " 倍" : i == 7 ? "" : i == 2 ? " pp" : "%");
function brief(r) {
  let d = r.detail,
    m = r.m.slice(1, 4),
    flags = [];
  if (r.cf)
    flags.push("基期经营现金流与归母利润异号，请检查回款与营运资金占用。");
  if (r.anomaly) flags.push("比率或资产规模触发筛查，请核对利润和资产原值。");
  if (r.f[5] >= 50)
    flags.push("总负债达到资产的一半，请区分经营负债与融资负债。");
  if (r.gapRank <= Math.ceil(data().length / 10))
    flags.push("与历史延续的分歧位列前 10%，建议优先复核。");
  return (
    "选窗 SVR 较基期调整 " +
    sign(r.change) +
    " 个百分点。三种模型" +
    (m.every((x) => x > r.base)
      ? "均预测上升"
      : m.every((x) => x < r.base)
        ? "均预测下降"
        : "对调整方向判断不同") +
    "，预测极差 " +
    fmt(r.spread) +
    " 个百分点。" +
    (flags.join("") || "建议结合利润率、资产周转和现金回收核对预测。")
  );
}
function report() {
  let r = current(),
    d = r.detail;
  download(
    code + "-" + Y + ".md",
    "# " +
      r.name +
      "（" +
      code +
      "）｜" +
      Y +
      " 财年" +
      (rev ? "复盘" : "预测") +
      "\n\n信息截止日 " +
      Y +
      "-04-30 · " +
      bag.audit[Y].window +
      "\n\n" +
      brief(r) +
      "\n\n" +
      r.m.map((v, i) => "- " + labels[i] + " " + pct(v)).join("\n") +
      "\n\n" +
      names.map((s, i) => "- " + s + " " + unit(r.f[i], i)).join("\n") +
      (rev
        ? "\n\n实际 ROA " +
          pct(r.actual) +
          "，选窗误差 " +
          fmt(abs(r.actual - r.v)) +
          " pp"
        : "") +
      "\n\n" +
      (d[4]
        ? "https://static.cninfo.com.cn/finalpage/" + d[4]
        : "无已核对公告链接") +
      "\n\n复核备注\n" +
      get(code + Y + rev) +
      "\n\n历史样本 · 非实时预测",
  );
}
function previousGroup(r) {
  let a = bag["history" + Y][r.base < 0 ? 0 : 1];
  if (!a.length) return "<p>暂无更早可评分的同组预测。</p>";
  return (
    "<p>截至本轮截止日，过去同盈亏组已披露 " +
    num(a.length) +
    " 条记录，选窗 SVR 历史 MAE " +
    fmt(avg(a), 4) +
    " pp。该均值不代表单家企业的误差区间。</p>"
  );
}
function detail() {
  const r = current();
  if (!r)
    return (
      title(code + " · 本年无可评估记录", "请更换年份或搜索公司") +
      card(btn("查看贵州茅台", "company('600519')"))
    );
  const [S, L, A, date, url, prev] = r.detail,
    a = yrs()
      .map((y) => find(code, y))
      .filter(Boolean),
    u = bag.audit[Y],
    t = rev ? "结果复盘" : "历史预测";
  let out =
    title(
      esc(r.name) + "　<small>" + code + "</small>",
      Y + " 年度" + t + "　·　" + (Y - 1) + " 年报　·　利润表披露 " + date,
      btn(stars.has(code) ? "★ 已关注" : "☆ 关注", "star('" + code + "')") +
        (url
          ? '<a target="_blank" rel="noopener" href="https://static.cninfo.com.cn/finalpage/' +
            url +
            '">年报原文 ↗</a>'
          : pill("原文未匹配")) +
        btn("导出简报 ↓", "report()", "primary"),
    ) +
    kpi([
      ["预测 ROA", fmt(r.v), "%", u.window + " · 选窗 SVR"],
      ["基期 ROA", fmt(r.base), "%", Y - 1 + " 财年", "company"],
      [
        "预测调整",
        sign(r.change),
        "pp",
        "分歧排名 " + r.gapRank + " / " + data().length,
        "flag",
      ],
      rev
        ? [
            "实际 ROA",
            fmt(r.actual),
            "%",
            "绝对误差 " + fmt(abs(r.actual - r.v)) + " pp",
            "back",
          ]
        : ["模型极差", fmt(r.spread), "pp", "三种方法", "list"],
    ]) +
    tabs(["预测对照", "财务指标", "信息组合", "现金流与复核"], tab);
  if (tab === 0) {
    let ts = a.map((x) => x.y),
      idx = [1, 0, 2, 3];
    out += pair(
      card(
        h("多模型对照 · ROA") + bars(labels.slice(0, 5), r.m) + note(brief(r)),
      ),
      card(
        h("历年独立预测") +
          lines(
            ts,
            [...idx.map((j) => labels[j]), ...(rev ? ["实际"] : [])],
            [
              ...idx.map((j) => a.map((x) => x.m[j])),
              ...(rev ? [a.map((x) => x.actual)] : []),
            ],
            "%",
          ) +
          "<p>每年 4 月 30 日截止，缺少记录的年份略去。</p>",
      ),
    );
    if (rev)
      out += card(
        h("实际披露 " + r.disclosed + " · " + pct(r.actual)) +
          table(
            ["模型", "预测", "绝对误差 (pp)", "较基准减少 (pp)"],
            r.m.map((x, i) => [
              labels[i],
              pct(x),
              fmt(abs(x - r.actual)),
              sign(abs(r.base - r.actual) - abs(x - r.actual)),
            ]),
          ),
      );
    out += card(
      h("训练记录与相似企业") +
        note(
          "本轮选用 " +
            u.window +
            "，首个训练基期 " +
            u.first +
            " 年，覆盖 " +
            num(+u.n) +
            " 条历史记录。最晚训练标签日 " +
            u.latest +
            "。本公司属于基期" +
            (r.base < 0 ? "亏损" : "非亏损") +
            "、" +
            (r.f[5] >= 50 ? "高" : "低") +
            "负债组。" +
            (rev ? " 可在预测复盘中查看组别表现。" : " 当届实际结果未显示。"),
        ) +
        previousGroup(r) +
        btn(
          "查看同组复盘 →",
          "group='" + (r.base < 0 ? "亏损" : "非亏损") + "';scope=Y;go('back')",
          "link",
        ),
    );
  }
  if (tab === 1)
    out += card(
      h("四个维度 · 十四项财务指标") +
        "<p>上期来自上一预测日快照。分位为本年可评分非缺失样本中不高于该数值的比例，非行业排名。</p>" +
        table(
          ["类别 / 指标", "本期", "上期", "样本中位", "分位", "计算口径"],
          names.map((x, i) => {
            let b = data()
                .map((o) => o.f[i])
                .filter((x) => x != null),
              v = r.f[i];
            return [
              (i < 5
                ? "盈利"
                : i < 8
                  ? "偿债规模"
                  : i < 12
                    ? "营运成长"
                    : "现金流") +
                " · " +
                x,
              unit(v, i),
              unit(prev?.[i], i),
              unit(med(b), i),
              v == null ? "—" : ratio(b.filter((x) => x <= v).length, b.length),
              formula[i],
            ];
          }),
        ),
    );
  if (tab === 2) {
    let vs = algo ? L : S;
    out += pair(
      card(
        h("切换财务信息") +
          tabs(["SVR", "LightGBM"], algo, "algo") +
          "<p>固定 2017 基期起训，五项盈利指标始终保留。</p>" +
          ["偿债与规模", "营运与成长", "经营现金流"]
            .map(
              (s, i) =>
                '<p style="margin:15px 0"><label><input type="checkbox" onchange="bits^=' +
                (1 << i) +
                ';render()" ' +
                (bits & (1 << i) ? "checked" : "") +
                "> " +
                s +
                "</label></p>",
            )
            .join("") +
          note(
            "所选组合预测 <b>" +
              pct(vs[bits]) +
              "</b>，相对仅盈利 " +
              sign(vs[bits] - vs[0]) +
              " pp。" +
              (bits & 4 ? "移除" : "加入") +
              "现金流后为 " +
              pct(vs[bits ^ 4]) +
              "。",
          ),
      ),
      card(
        h("八套输入 · 重新拟合结果") +
          bars(
            [
              "盈利",
              "加偿债",
              "加营运",
              "偿债+营运",
              "加现金流",
              "偿债+现金",
              "营运+现金",
              "全特征",
            ],
            vs,
          ) +
          "<p>每项均含盈利。预测差异反映模型对不同输入的反应，不能解释为因果作用。</p>",
      ),
    );
  }
  if (tab === 3) {
    out += pair(
      card(
        h("利润与现金回收 · 亿元") +
          lines(
            a.map((x) => x.y - 1),
            ["归母净利润", "经营现金流净额"],
            [0, 1].map((j) => a.map((x) => x.detail[2][j])),
          ) +
          note(
            "归母利润与合并现金流归属口径不同。" +
              (r.cf ? "两者本期异号。" : "请结合应收和存货变化核查现金回笼。"),
          ),
      ),
      card(
        h("报表金额 · 亿元") +
          table(
            ["基期项目", "金额"],
            A.map((x, i) => [
              ["归母利润", "经营现金流", "期末资产", "期初资产", "营业收入"][i],
              fmt(x, 4),
            ]),
          ) +
          note(
            "预测 ROA × 基期期末资产，对应归母利润约 " +
              fmt((r.v * A[2]) / 100) +
              " 亿元。",
          ),
      ),
    );
    out += card(
      h("复核记录 · 仅保存在本机") +
        '<textarea rows="4" id="memo" placeholder="记录对利润、资产基数和回款的判断">' +
        esc(get(code + Y + rev)) +
        "</textarea>" +
        btn(
          "保存备注",
          "put(code+Y+rev,$('#memo').value);toast('已保存至本浏览器')",
          "primary",
        ),
    );
  }
  return out;
}

const models = [1, 4, 2, 3, 5, 6, 13, 14, 12, 15, 16],
  modelOptions = models.map((i) => [i, labels[i]]);
function subset(y, k = model) {
  return pool[y].filter((r) => !(k >= 12 && late(r)));
}
function stats(a, k) {
  if (!a.length) return ["—", "—", "—", "—", "—", "—"];
  let e = a.map((r) => abs(r.all[k] - r.actual)),
    b = avg(a.map((r) => abs(r.base - r.actual))),
    m = avg(e);
  return [
    fmt(m, 4),
    fmt(Math.sqrt(avg(e.map((v) => v * v))), 4),
    fmt(b - m, 4),
    ratio(b - m, b),
    ratio(
      a.filter((r) => abs(r.all[k] - r.actual) < abs(r.base - r.actual)).length,
      a.length,
    ),
    num(a.length),
  ];
}
const sh = ["MAE", "RMSE", "改善 (pp)", "相对改善", "胜率", "样本数"];
function simulate(ys) {
  const strategies = [
      "基准分歧",
      "三模型极差",
      "基期亏损优先",
      "资产负债率",
      "历史盈利变动",
      "随机期望",
    ],
    ks = [5, 10, 15, 20, 25, 30];
  let byYear = [],
    sums = Array.from({ length: 6 }, () => ks.map(() => 0)),
    tot = 0,
    N = 0,
    counts = ks.map(() => 0);
  for (let y of ys) {
    let a = subset(y),
      e = (r) => abs(r.all[model] - r.actual),
      bad = new Set(
        threshold
          ? a.filter((r) => e(r) > threshold)
          : a
              .slice()
              .sort((l, r) => e(r) - e(l) || l.c.localeCompare(r.c))
              .slice(0, Math.ceil(a.length / 10)),
      );
    tot += bad.size;
    N += a.length;
    let others = model === 14 ? [12, 13, 14] : [model, 2, 3];
    let ranks = [
      (r) => abs(r.all[model] - r.base),
      (r) =>
        Math.max(...others.map((j) => r.all[j])) -
        Math.min(...others.map((j) => r.all[j])),
      (r) => -r.base,
      (r) => r.f[5],
      (r) => (r.f[2] == null ? -1 : abs(r.f[2])),
    ];
    let limits = ks.map((k, i) => {
      let n = Math.ceil((a.length * k) / 100);
      counts[i] += n;
      sums[5][i] += (bad.size * n) / a.length;
      return n;
    });
    let prev = sums[0][ks.indexOf(budget)];
    ranks.forEach((f, j) => {
      let b = a
          .map((r) => [f(r), r])
          .sort((x, z) => z[0] - x[0] || x[1].c.localeCompare(z[1].c)),
        hits = 0;
      for (let i = 0; i < limits.at(-1); i++) {
        if (bad.has(b[i][1])) hits++;
        let q = limits.indexOf(i + 1);
        if (q >= 0) sums[j][q] += hits;
      }
    });
    let q = ks.indexOf(budget),
      picked = sums[0][q] - prev;
    byYear.push([
      y,
      num(limits[q]),
      num(bad.size),
      num(picked),
      ratio(picked, bad.size),
      ratio(picked, limits[q]),
    ]);
  }
  let i = ks.indexOf(budget),
    n = counts[i],
    hit = sums[0][i];
  return (
    card(
      row(
        h("人工复核预算"),
        select(
          [
            [5, "误差 > 5 pp"],
            [10, "误差 > 10 pp"],
            [0, "当年误差最高 10%"],
          ],
          threshold,
          "threshold=+this.value;render()",
        ),
      ) +
        '<label>每年复核前 <b id="budget">' +
        budget +
        '%</b><input type="range" min="5" max="30" step="5" value="' +
        budget +
        '" oninput="$(\'#budget\').textContent=this.value+\'%\'" onchange="budget=+this.value;render()"></label><p>按年向上取整，跨年合并分子和分母。模拟在已能评分的样本内进行，实际误差只用于事后检验。</p>',
    ) +
    '<div style="margin-top:18px">' +
    kpi([
      ["复核量", num(n), "条", "共 " + num(N) + " 条", "list"],
      ["命中大误差", num(hit), "条", "共 " + num(tot) + " 条", "flag"],
      ["基准分歧覆盖率", ratio(hit, tot), "", "按绝对分歧降序"],
      [
        "对随机提升",
        sums[5][i] ? fmt(hit / sums[5][i]) : "—",
        "倍",
        "随机为分年度期望",
        "rise",
      ],
    ]) +
    "</div>" +
    pair(
      card(
        h("复核比例与大额误差覆盖率") +
          lines(
            ks.map((v) => v + "%"),
            strategies,
            sums.map((b) => b.map((x) => (tot ? (x * 100) / tot : 0))),
            "%",
          ),
      ),
      card(
        h("不同排序规则 · 前 " + budget + "%") +
          table(
            ["规则", "覆盖率", "名单命中率"],
            sums.map((b, j) => [
              strategies[j],
              ratio(b[i], tot),
              ratio(b[i], n),
            ]),
          ) +
          "<p>亏损优先按 ROA 从小到大，历史变动按绝对值，缺失置后，同分按代码排序。三模型为所选 SVR、Huber 和树模型，样本处理一致。</p>",
      ),
    ) +
    card(
      h("逐年检验 · " + labels[model] + " 与延续基准的分歧排序") +
        table(
          ["财年", "复核数", "大误差数", "命中数", "覆盖率", "名单命中率"],
          byYear,
        ) +
        note(
          (!scope && budget === 10 && threshold === 10
            ? "固定各年入选名单，按公司配对重抽样 4,000 次，覆盖率的条件 95% 区间为 " +
              bag.uncertainty[model].map((v) => pct(v)).join(" 至 ") +
              "。"
            : "") +
            "覆盖率衡量找出了多少大额偏差。历史筛查结果无法证明人工调整一定可以降低误差。",
        ),
    )
  );
}
function back() {
  let ys = scope ? [scope] : years;
  let out =
    title(
      "预测复盘",
      "事后评价 · 包含实际披露结果　/　误差单位为百分点",
      select([[0, "全部六年"], ...years], scope, "scope=+this.value;render()"),
    ) + tabs(["模型表现", "复核预算", "适用边界", "特殊案例"], tab, "tab");
  if (tab == 3)
    return (
      title("特殊案例", "全期复盘 · 统一采用 2017 起点") +
      tabs(["模型表现", "复核预算", "适用边界", "特殊案例"], tab) +
      casePage()
    );
  if (tab == 1 && ![1, 4, 14].includes(model)) model = 1;
  let groupOptions = ["全部", "亏损", "非亏损", "高负债", "低负债"];
  out +=
    '<div class="actions" style="margin-bottom:16px">' +
    select(
      tab == 1 ? [1, 4, 14].map((k) => [k, labels[k]]) : modelOptions,
      model,
      "model=+this.value;render()",
    ) +
    (tab === 0
      ? select(groupOptions, group, "group=this.value;render()")
      : "") +
    pill(model >= 12 ? "剔除重训" : "原样本") +
    "</div>";
  if (tab == 1) return out + simulate(ys);
  let pick = (a, g) =>
      a.filter(
        (r) =>
          g == "全部" ||
          {
            亏损: r.base < 0,
            非亏损: r.base >= 0,
            高负债: r.f[5] >= 50,
            低负债: r.f[5] < 50,
          }[g],
      ),
    a = ys.flatMap((y) => subset(y));
  if (tab == 2)
    return (
      out +
      card(
        h("按基期财务状态分组 · " + labels[model]) +
          table(
            ["企业类型", ...sh],
            groupOptions.map((g) => [g, ...stats(pick(a, g), model)]),
          ) +
          note(
            "按基期 ROA 是否小于零、资产负债率是否达到 50% 分组。每条观测在两个维度中各出现一次。",
          ),
      ) +
      card(
        h("逐年 MAE 改善 · pp") +
          lines(
            ys,
            groupOptions.slice(1),
            groupOptions
              .slice(1)
              .map((g) => ys.map((y) => +stats(pick(subset(y), g), model)[2])),
          ),
      )
    );
  a = pick(a, group);
  let gain = a.map(
      (r) => abs(r.base - r.actual) - abs(r.all[model] - r.actual),
    ),
    wins = gain.filter((v) => v > 0),
    rest = gain.filter((v) => v <= 0);
  return (
    out +
    card(
      h("同一批企业 · " + group) +
        table(
          ["模型", ...sh],
          [0, ...models.filter((k) => k >= 12 == model >= 12)].map((k) => [
            labels[k],
            ...stats(a, k),
          ]),
        ) +
        note(
          "改善 = 基准 MAE − 模型 MAE。胜率按绝对误差严格更小计算，基准自身记为 0。",
        ),
    ) +
    card(
      h(labels[model] + " · 胜负贡献") +
        note(
          "胜出 " +
            num(wins.length) +
            " 次，平均少错 " +
            fmt(avg(wins), 4) +
            " pp。其余 " +
            num(rest.length) +
            " 次，平均多错 " +
            fmt(-avg(rest), 4) +
            " pp。净改善 " +
            fmt(avg(gain), 4) +
            " pp，中位数 " +
            fmt(med(gain), 4) +
            " pp。",
        ) +
        table(
          ["目标财年", ...sh],
          ys.map((y) => [
            y,
            ...stats(
              a.filter((r) => r.y == y),
              model,
            ),
          ]),
        ),
    ) +
    card(
      h("逐条改善分布") +
        bars(
          ["≤ −5", "−5 至 −2", "−2 至 0", "0 至 2", "2 至 5", "> 5"],
          [-5, -2, 0, 2, 5, Infinity].map(
            (b, i, z) =>
              (gain.filter((x) => x <= b && x > (z[i - 1] ?? -Infinity))
                .length *
                100) /
              a.length,
          ),
        ) +
        "<p>区间单位为 pp，左开右闭，正数表示模型更准。</p>",
    )
  );
}
function casePage() {
  let a = years.flatMap((y) => pool[y]),
    b = a.filter((r) => !late(r)),
    c = find("000820", 2021);
  let tableRows = [
    [5, 15],
    [6, 16],
    [2, 12],
    [3, 13],
    [4, 14],
  ].map(([k, j]) => [
    labels[k],
    stats(a, k)[0],
    stats(b, k)[0],
    stats(b, j)[0],
    stats(b, j)[1],
  ]);
  return (
    card(
      h("神雾节能 · 当 ROA 达到 " + pct(c.actual)) +
        note(
          "2021 年预测日已知的期初资产仅 1,342.09 万元。后续披露的归母利润约 19.90 亿元，债务重组收益约 15.58 亿元。特殊收益与小分母共同放大比率。",
        ) +
        table(
          ["时间", "核验事项", "原始公告"],
          [
            ["2021-04-29", "期末资产 13,420,893.22 元", "1209860593", 83],
            [
              "2022-04-30",
              "首次归母利润 1,990,216,791.53 元",
              "1213265199",
              86,
            ],
            ["2023-04-29", "更正后 1,989,652,358.52 元", "1216694720", 2],
          ].map(([d, s, id, p]) => [
            d,
            s,
            '<a target="_blank" rel="noopener" href="https://static.cninfo.com.cn/finalpage/' +
              d +
              "/" +
              id +
              ".PDF#page=" +
              p +
              '">PDF 第 ' +
              p +
              " 页 ↗</a>",
          ]),
        ),
    ) +
    card(
      h("一条标签如何改变模型排名 · 2020–2025 全期") +
        tabs(["原始评分", "仅剔除评分", "剔除并重训"], inc, "inc", "tabs") +
        bars(
          tableRows.map((r) => r[0]),
          tableRows.map((r) => +r[inc + 1]),
          " pp",
          4,
        ) +
        table(
          ["方法", "原始 MAE", "仅剔除 MAE", "重训 MAE", "重训 RMSE"],
          tableRows,
        ) +
        note(
          "只剔除评分保留原预测。重训还从 2022 年开始移除该训练标签。两种处理均评价其余 26,627 条记录。重训后 LightGBM 领先，Huber 对该记录较不敏感。这里使用统一 2017 起点。",
        ) +
        btn("打开公司复盘 →", "Y=2021;company('000820')", "link"),
    )
  );
}
function lab() {
  let { intervals, effects, main, validation } = bag.research,
    idx = Object.fromEntries(main.map((r) => [r[""], r]));
  let out =
    title("研究方法", "历史全样本 · 2010–2024 基期　/　50,505 条公司年度记录") +
    tabs(["研究设计", "信息价值", "变量解释", "训练窗口"], tab);
  if (!tab)
    return (
      out +
      card(
        h("在每年四月底预测当年全年 ROA") +
          note(
            "TuShare Pro 沪深非金融 A 股合并年报。目标 = 全年归母净利润 ÷ 期初总资产。历史延续基准直接使用上一财年相同口径的 ROA。",
          ) +
          table(
            ["时点", "可用信息与操作"],
            [
              ["Y−1 年 4 月底", "保留各窗口对上一届的预测"],
              ["Y 年 4 月底", "按已披露的上一届标签选窗，用可得历史重新拟合"],
              ["Y+1 年报季", "取得实际结果并计算误差"],
            ],
          ) +
          "<p>按历史上市区间、报表公告和训练标签日期匹配。仅覆盖最终有可评分结果的企业，存在样本选择限制。神雾节能恢复首次公告口径。年度按原样本合并，非年度等权。</p>",
      ) +
      card(
        h("同一训练起点 · 2017 基期") +
          table(
            ["方法", "设置", "MAE", "RMSE"],
            [
              ["Ridge", "惩罚 100"],
              ["Clip", "岭回归，输入缩尾 1% / 99%"],
              ["Huber", "缩尾输入，阈值 1.35"],
              ["L", "LightGBM · 100 棵树，学习率 0.035"],
              ["S", "RBF-SVR · C=1，ε=0.03"],
            ].map(([k, t]) => [
              k,
              t,
              fmt(+idx[k + "_F_E17"].mae, 4),
              fmt(+idx[k + "_F_E17"].rmse, 4),
            ]),
          ) +
          note(
            "填补、缩尾、标准化参数仅由训练样本估计，树模型直接处理缺失。Huber 与 SVR 的 MAE 差约 0.0100 pp，配对区间跨零。所有模型均为预计算，平台不在线训练。",
          ),
      )
    );
  if (tab === 1) {
    let gain = (k, x) => {
      let t = intervals.find((r) => r[""] == k + x + (inc == 1 ? "剔除" : ""));
      return (
        fmt(+t.gain, 4) + " [" + fmt(+t.lo, 4) + ", " + fmt(+t.hi, 4) + "]"
      );
    };
    return (
      out +
      card(
        h("八种财务输入 · 原样本 MAE") +
          table(
            ["信息集", "SVR", "LightGBM"],
            sets.map((s, j) => [
              [
                "盈利",
                "加偿债",
                "加营运",
                "加偿债营运",
                "加现金",
                "加偿债现金",
                "加营运现金",
                "完整",
              ][j],
              ...["S", "L"].map((k) => fmt(+idx[k + "_" + s + "_E17"].mae, 4)),
            ]),
          ),
      ) +
      card(
        h("增量改善与配对 95% 区间") +
          tabs(["原样本", "剔除重训"], inc === 1 ? 1 : 0, "inc") +
          table(
            ["变化", "SVR", "LightGBM"],
            ["P-PD", "P-PO", "P-PC", "P-F", "OC-F", "DC-F", "DO-F"].map(
              (x, j) => [
                [
                  "加偿债规模",
                  "加营运成长",
                  "加现金流",
                  "加全部",
                  "恢复偿债规模",
                  "恢复营运成长",
                  "恢复现金流",
                ][j],
                gain("S", x),
                gain("L", x),
              ],
            ),
          ) +
          note(
            "前四行相对五项盈利输入，后三行从完整模型移除一组再恢复。差额为加入前减加入后，单位 pp。按公司配对重抽样 4,000 次，保留跨年记录。区间未控制多重比较。",
          ),
      )
    );
  }
  if (tab === 2)
    return (
      out +
      card(
        h("置换误差增加与线性关联") +
          table(
            ["输入", "SVR", "LightGBM", "OLS 系数"],
            effects.map((x, i) => [
              names[i],
              fmt(+x.S, 4),
              fmt(+x.L, 4),
              x.OLS ? fmt(+x.OLS, 4) : "—",
            ]),
          ) +
          note(
            "每年共同抽取 300 条记录，逐列打乱三次，报告六年等权 MAE 变化。OLS 为缩尾、去年度均值后每标准差的条件关联，去掉线性冗余差额。均不代表因果效应。",
          ),
      )
    );
  let w = ["E10", "E13", "E15", "E17", "R3", "R5"];
  return (
    out +
    card(
      h("SVR 六年合计 MAE · pp") +
        bars(
          [...w, "验证选窗"],
          [...w.map((x) => +idx["S_F_" + x].mae), +idx.Select.mae],
          "",
          4,
        ) +
        note(
          "E 为固定基期起点，R 为最近 3 / 5 个可训练基期。每年按上一届可用标签 MAE 最低者选窗，同分按表列顺序。",
        ),
    ) +
    card(
      h("上一届验证 MAE") +
        table(
          ["预测年", "验证数", ...w, "入选"],
          validation.map((r) => [
            r.year,
            r.n,
            ...w.map((x) => fmt(+r["S_F_" + x], 4)),
            r.chosen.split("_").at(-1),
          ]),
        ),
    )
  );
}

function match(r, q) {
  let norm = (s) => s.normalize("NFKC").toLowerCase().replace(/\s/g, "");
  return norm(r.name + " " + r.c).includes(norm(q));
}
function suggest() {
  let q = $("#q").value.trim(),
    a =
      data()
        ?.filter((r) =>
          !q
            ? ["600519", "000820", "000651", "600031"].includes(r.c)
            : match(r, q),
        )
        .slice(0, 9) || [];
  $("#suggest").innerHTML =
    a.map((r) => jump(r)).join("") ||
    "<p>本年无匹配记录，请核对代码或切换年份。</p>";
}
$("#q").onfocus = $("#q").oninput = suggest;
$("#q").onkeydown = (e) => {
  if (e.key == "Enter") $("#suggest button")?.click();
  if (e.key == "Escape") $("#q").blur();
};
document.addEventListener("click", (e) => {
  if (!e.target.closest("#search")) $("#suggest").innerHTML = "";
});
document.addEventListener("keydown", (e) => {
  if (e.key == "/" && !e.target.closest("input,textarea")) {
    e.preventDefault();
    $("#q").focus();
  }
  if (e.key == "Escape") $("#suggest").innerHTML = "";
});
$("#year").innerHTML = years
  .slice()
  .reverse()
  .map((y) => '<option value="' + y + '">' + y + " 财年</option>")
  .join("");
$("#year").onchange = (e) => {
  Y = +e.target.value;
  scope = Y;
  pg = 0;
  render();
};
$("#full").innerHTML = icon("full");
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement
        .requestFullscreen()
        .catch(() => toast("浏览器暂不支持全屏"));
$("#search").insertAdjacentHTML("afterbegin", icon("search"));
async function render() {
  let ticket = ++seq;
  document.body.classList.toggle("review", rev);
  $("nav").innerHTML = Object.entries(pages)
    .map(
      ([p, s], i) =>
        (i == 0
          ? "<small>分析工作台</small>"
          : i == 3
            ? "<small>研究与验证</small>"
            : i == 5
              ? "<small>个人空间</small>"
              : "") +
        '<a class="' +
        (page == p ? "on" : "") +
        '" href="#' +
        p +
        "\" onclick=\"event.preventDefault();filter='全部';go('" +
        p +
        "')\">" +
        icon(p) +
        s +
        "</a>",
    )
    .join("");
  $("#year").value = Y;
  $("#year").disabled = ["lab", "back"].includes(page);
  $("#year").hidden = $("#year").disabled;
  $("#mode").innerHTML = ["历史预测", "结果复盘"]
    .map((x, i) => btn(x, "mode(" + !!i + ")", rev == !!i ? "on" : ""))
    .join("");
  let hash = "#" + [page, Y, code, rev ? "r" : "p", tab].join("/");
  if (hash !== location.hash) history.pushState(null, "", hash);
  $("#suggest").innerHTML = "";
  if (
    !pool[Y] ||
    (rev && !memo.joined) ||
    (!rev && $("main").dataset.review === "1")
  )
    $("main").innerHTML = "<p>载入年度数据…</p>";
  try {
    await Promise.all([
      load("audit"),
      ...(page === "company" ? [load("history" + Y)] : []),
      ...(rev ? years : yrs()).map(market),
      ...(rev ? [load("actual"), load("uncertainty")] : []),
      ...(page === "lab" ? [load("research")] : []),
      ...(page === "company" ? [load("c" + code.slice(0, 3))] : []),
    ]);
    if (seq != ticket) return;
    if (rev && !memo.joined) {
      let map = new Map(years.flatMap((y) => pool[y].map((r) => [r.c + y, r])));
      for (let [c, y, v, more, d] of bag.actual) {
        let r = map.get(c + y);
        r.actual = v;
        r.all = r.m.concat(more);
        r.disclosed = d;
      }
      memo.joined = true;
    }
    if (page === "company")
      for (let y of yrs()) {
        let r = find(code, y);
        if (r) r.detail = bag["c" + code.slice(0, 3)][code][y];
      }
    charts = [];
    $("main").dataset.review = rev ? "1" : "0";
    $("main").innerHTML = {
      home,
      company: detail,
      list,
      star: list,
      back,
      lab,
    }[page]();
    paint();
  } catch (e) {
    console.error(e);
    $("main").innerHTML = note(
      "暂时无法载入页面。请通过 HTTP 访问，并确认数据文件齐全。 " +
        btn("重试", "location.reload()"),
    );
  }
}
window.onpopstate = () => location.reload();
render();
