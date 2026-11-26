#!/bin/bash
# Lighthouse scores (performance, accessibility, best practices, SEO) for the
# most important pages, phone profile with slow-4G throttling.
# Needs a Chrome: CHROME_PATH=/path/to/chrome bash tests/lighthouse.sh
set -u
cd "$(dirname "$0")/.."
PORT=4178
OUT=tests/.out/lighthouse
mkdir -p "$OUT"
PORT=$PORT node scripts/serve.mjs >/dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT
sleep 1
for page in "" "musikvermittlung/" "unterricht/" "einseiter/"; do
  name=${page%/}
  name=${name:-start}
  npx --yes lighthouse@12 "http://localhost:$PORT/$page" \
    --quiet --chrome-flags="--headless=new" \
    --only-categories=performance,accessibility,best-practices,seo \
    --output=json --output=html --output-path="$OUT/$name" >/dev/null 2>&1
  node -e '
    const r = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    const c = r.categories, a = r.audits;
    const s = (k) => Math.round(c[k].score * 100);
    console.log(process.argv[2].padEnd(18),
      "Performance", s("performance"), "· Accessibility", s("accessibility"),
      "· Best Practices", s("best-practices"), "· SEO", s("seo"),
      "· LCP", a["largest-contentful-paint"].displayValue,
      "· CLS", a["cumulative-layout-shift"].displayValue,
      "· Gewicht", Math.round(a["total-byte-weight"].numericValue / 1024) + " kB");
    for (const k of Object.keys(c)) for (const ref of c[k].auditRefs) {
      const x = a[ref.id];
      if (x.score !== null && x.score < 0.9 && ref.weight > 0) console.log("   -", k + ":", x.title);
    }
  ' "$OUT/$name.report.json" "/$page"
done
