# Troubleshooting reference

Diagnosis recipes for common 11ty + Nunjucks failure modes. Each entry: symptom → likely cause → diagnosis → fix.

## Build / dev server issues

### `eleventy --serve` returns 404 for a newly-added page

**Likely causes (in priority order):**

1. The file extension isn't in `templateFormats` — check `.eleventy.js`
2. `permalink: false` in the frontmatter (page is generated but not written)
3. The page is in the wrong `dir.input` — check the project's variant (A vs B)
4. The dev server didn't pick up the new file — try a hard refresh / restart

**Diagnosis:**

```bash
# Confirm the page is in the build output
pnpm build
find out -name "newpage*"

# If found in out/ but 404 from --serve: server didn't reload, restart it
# If not in out/: check templateFormats and dir config
```

```js
// .eleventy.js — verify
return {
  dir: { input: "src/pages", … },              // ← matches your file's location?
  templateFormats: ["njk", "md", "html"],       // ← includes your file's extension?
};
```

### `eleventy --serve` shows old content after edits

**Cause:** Either the dev server didn't reload, or Tailwind hasn't recompiled.

**Diagnosis:**

```bash
# Confirm Tailwind is watching and writing
ls -la src/assets/css/tailwind.css
# Timestamp should update on every CSS-relevant edit

# Check the v3 build watcher's project ignores
git check-ignore -v src/assets/css/tailwind.css
```

**Fix:**
- Templates and passthrough-copied files are watched without configuration; `addWatchTarget` is only for files Eleventy neither renders nor copies
- For gitignored CSS, check [watcher behavior by version](eleventy-config-api.md#ignore-and-watch-behavior). On v3, follow `conventions.md` § Asset watch target when the copied file stays stale.
- Kill and restart `pnpm dev`. `--kill-others-on-fail` only stops the sibling process when one exits non-zero; it never restarts anything
- Hard refresh the browser (`Cmd+Shift+R`)

### Build hangs and never exits

**Cause:** Most often an async filter or `_data/*.js` file that returns a Promise that never resolves.

**Diagnosis:**

```bash
# Run with verbose flag
DEBUG=Eleventy* pnpm build 2>&1 | tail -40

# Check for unresolved promises
grep -rE "async.*=>" src/_data/ .eleventy.js
```

**Fix:**
- Add timeouts to fetch calls in `_data/*.js`
- Wrap in `try/catch` and return a fallback value
- Move slow/external IO to a separate build step that writes JSON

### `Cannot find module '@11ty/eleventy'` after install

**Cause:** Lockfile drift or wrong package manager.

**Fix:**

```bash
# Identify package manager
cat package.json | grep packageManager
# pnpm — use pnpm; npm — use npm; bun — use bun

# Inspect the declared and resolved package before reinstalling.
pnpm why @11ty/eleventy
pnpm exec eleventy --version
# Use the existing manager's locked install only after diagnosing a partial install.
pnpm install --frozen-lockfile      # or npm ci / bun install --frozen-lockfile
```

### `EISDIR: illegal operation on a directory` on build

**Cause:** A passthrough copy mapping has `src` pointing to a file but `dest` ending with `/`, or vice versa.

**Fix:** Match `src` type to `dest` type:

```js
// File → file
eleventyConfig.addPassthroughCopy({ "src/robots.txt": "robots.txt" });

// Directory → directory
eleventyConfig.addPassthroughCopy({ "src/assets/css": "assets/css" });
```

---

## Template rendering issues

### Section appearing twice on the page

**Likely causes:**

1. The same `{% include %}` appears in both the page template AND its layout
2. Two layouts in the chain both include the section
3. A `{% for %}` loop is iterating over the wrong data

**Diagnosis:**

```bash
# Search for the section across templates
grep -rE "sections/<section-name>" src/_includes/ src/pages/
```

Trace the layout chain: page → layout1 → layout2 → base. Each layer's `{{ content | safe }}` already includes what the layer below rendered.

**Fix:**
- The section should appear in exactly one place in the chain
- If it's in a layout, it shouldn't be in the pages that use that layout

### Page prints its front matter and has no layout

**Symptom:** the built page shows `--- layout: … ---` as text and the layout shell is missing.

**Cause:** something precedes the opening `---`. Front matter is parsed only when `---` is the first line of the file; a Nunjucks comment or a blank line above it turns the whole block into page content (verified on Eleventy 3.1.8, 2026-11-21).

**Fix:** move the comment below the closing `---`, or delete the leading line. Change nothing else: the layout, config, and directories are not the cause.

### Layout shows the wrong title or another wrong value

Trace the data cascade before editing templates: template front matter beats layout front matter, a layout closer to the content beats its parent layouts, and a `{% set %}` in the page never reaches the layout. See `data-cascade.md` § Common cascade pitfalls.

### Layout shows escaped HTML

**Symptom:** the page displays literal tags such as `&lt;p&gt;…&lt;/p&gt;` (rendered as visible `<p>` text) where the child page body should be.

**Cause:** a layout in the chain outputs `{{ content }}` without `| safe`, so autoescaping HTML-escapes the child's already-rendered body.

**Diagnosis:**

```nunjucks
{# Every layout in the chain — verify #}
<main>{{ content | safe }}</main>      {# ✅ — renders the child body as HTML #}
<main>{{ content }}</main>             {# ❌ — autoescaped, shows as text #}
```

**Fix:** add `| safe` to the `content` output in the offending layout only. Do not mark other values safe to work around it.

### `Cannot read property 'X' of undefined` in template

**Cause:** Plain Nunjucks output is silent for missing chained values: `{{ a.b.c }}` renders empty whether `a` is missing or `a` exists and `b` is missing. This error usually comes from JavaScript you call from the template — a filter, shortcode, global function, macro helper, or test that dereferences a missing value without guarding it.

**Diagnosis:**

```nunjucks
{# Add a debug dump #}
<pre>{{ a | dump(2) }}</pre>
```

**Fix:**

```nunjucks
{# For display fallback, use the default filter #}
{{ a.b.c | default("fallback") }}

{# Before passing values into JS filters/shortcodes, guard explicitly #}
{% if a and a.b %}{{ a.b.c | myFilter }}{% endif %}

{# Or pass a known-safe value with an if expression #}
{{ (a.b.c if a and a.b else "") | myFilter }}
```

### `Unexpected end of file` while parsing

**Cause:** An unclosed block (`{% if %}` without `{% endif %}`, `{% for %}` without `{% endfor %}`, `{% macro %}` without `{% endmacro %}`).

**Diagnosis:**

```bash
# Count open vs end for each block type in the affected file
for kw in if for block macro raw call; do
  open=$(grep -cE "{%[- ]*$kw\b" path/to/file.njk)
  close=$(grep -cE "{%[- ]*end$kw\b" path/to/file.njk)
  [ "$open" != "$close" ] && echo "$kw mismatch: $open / $close"
done
```

**Fix:** Walk every `{% if %}` and `{% for %}` in the file, top to bottom. Count brace nesting line by line. Often the issue is an `{% if %}` block that has an `{% elif %}` but no `{% else %}` mistakenly closed early.

### Macro doesn't see `page` or `site` variables

**Cause:** `{% import %}` doesn't inherit scope. A macro that reads a free variable such as `page` or `site` without receiving it as a parameter gets `undefined`.

**Fix — pass the value explicitly (preferred):**

```nunjucks
{# macros/page-link.njk #}
{% macro pageLink(page) %}<a href="{{ page.url }}">Current page</a>{% endmacro %}
```

```nunjucks
{% from "macros/page-link.njk" import pageLink %}
{{ pageLink(page) }}        {# ✅ — page arrives as an argument #}
```

**Fix — or import the whole context:**

```nunjucks
{% import "macros/page-link.njk" as nav with context %}
{{ nav.pageLink() }}        {# ✅ — only when the macro reads page/site as a free variable #}
```

Passing arguments and importing context are separate valid choices; see `nunjucks-syntax.md` § The `with context` trap.

### Autoescape surprises — something escapes that shouldn't

**Diagnosis:** Identify whether the source string already contains entity-encoded characters.

```nunjucks
{# If `body` contains "Tom &amp; Jerry" already-encoded, autoescape will re-encode it to "Tom &amp;amp; Jerry" #}
{{ body }}                  {# Double-encoded #}
{{ body | safe }}           {# Single-encoded (correct) — but only if upstream is trusted #}
```

**Fix:** Decide whether the source should be encoded once or zero times. Then pick filter accordingly.

### `dump | safe` works in dev, breaks in production

**Cause:** The object contained a string with `</script>` in dev that happened to render fine, but in production the data is different and now breaks JS parsing.

**Fix:** Always use `jsonScript` for `<script>`-embedded data. Never `dump | safe`.

---

## Data cascade issues

### Variable available in `dump` but undefined in a sub-template

**Cause:** Variable is defined at the page level but referenced inside a macro imported without `with context`.

**Fix:** See "Macro doesn't see page or site variables" above.

### `_data/*.js` exports a function, template gets the function not the result

**Cause:** Eleventy calls `module.exports` as a function only if it's the top-level export of a data file. Calling `require()` on the data file from another data file does NOT auto-invoke; the function reference comes back, not the result.

```js
// src/_data/site.js — Eleventy calls this function and uses the return value
module.exports = function () {
  return { baseUrl: "https://example.com" };
};

// src/_data/seoHome.js
const site = require("./site");           // ← `site` is the function, not the result!

// Fix — either invoke it
const siteData = require("./site")();

// Or export site.js as an object:
// site.js → module.exports = { baseUrl: "https://example.com" };
```

### Frontmatter not overriding directory data

**Cause:** Template frontmatter has higher priority than directory data. If it does not appear to win, the keys are differently nested, a template/computed source has higher priority, or the expected data file is not the one Eleventy resolved.

**Diagnosis:**

```nunjucks
<pre>{{ page | dump(2) }}</pre>
<pre>{{ site | dump(2) }}</pre>
```

Dump named context objects; Nunjucks has no `.` whole-context accessor. Two adjacent levels often have similar but not identical keys (`og_image` vs `ogImage`).

### `eleventyComputed` value is `[object Object]`

**Cause:** The computed value is a string-typed Nunjucks expression that evaluates to an object.

```yaml
# ❌
eleventyComputed:
  meta: "{ title: '{{ title }}' }"     # this is a string that looks like an object
```

```js
// ✅ — use a JS function in a .11tydata.js file
// pricing.11tydata.js
module.exports = {
  eleventyComputed: {
    meta: (data) => ({ title: data.title, og: data.ogImage }),
  },
};
```

---

## Tailwind / asset issues

> **Example deployment profile.** This section describes one project's deployment setup, not Eleventy or Nunjucks guidance. Load it only when the user asks for this kind of deployment work or the project already uses this pattern.

### Tailwind classes work in some templates, not others

**Cause:** `@source` directive in `tailwind.input.css` doesn't cover all template directories.

**Fix:**

```css
@import "tailwindcss";
@source "../src/**/*.{njk,md,html,js}";   /* ← cover every template type */
```

### CSS file is generated but classes don't apply

**Cause:** The `<link rel="stylesheet">` in the layout points to the wrong path, or the passthrough copy didn't run.

**Diagnosis:**

```bash
# Open dev server, view-source on a page
# Verify the <link rel="stylesheet" href="..."> path
# curl that URL and confirm it returns CSS, not 404 or HTML
curl -I http://localhost:3000/assets/css/tailwind.css
```

**Fix:**

```nunjucks
{# base.njk — verify path matches the passthrough mapping #}
<link rel="stylesheet" href="/assets/css/tailwind.css" />
```

```js
// .eleventy.js — verify mapping
eleventyConfig.addPassthroughCopy({ "src/assets/css": "assets/css" });
```

### Tailwind compile order race — first page loads styleless

**Cause:** `pnpm dev` started 11ty before Tailwind wrote its first output.

**Fix:**

```json
"dev": "pnpm run build:tailwind && concurrently …"
```

The leading `pnpm run build:tailwind &&` is required — it produces the initial `tailwind.css` synchronously before `concurrently` kicks off the watchers.

---

## Markdown issues

### Shortcodes don't work inside `.md` files

Markdown files are preprocessed by a template engine before Markdown rendering. The default engine is Liquid, and universal shortcodes registered with `addShortcode` already work there. Match the symptom (verified on Eleventy 3.1.8, 2026-11-21):

| Symptom | Cause | Fix |
|---|---|---|
| `{% year %}` appears literally in the output | `markdownTemplateEngine: false` disables preprocessing | Enable the engine the project's other templates use, after applying the Markdown trust rule in `SKILL.md` |
| Liquid error `tag "year" not found` | Registered with `addNunjucksShortcode` while `.md` is preprocessed by Liquid | Register it with the universal `addShortcode` |
| Nunjucks error `parseSignature: expected comma after expression` | Liquid-style space-separated arguments under `markdownTemplateEngine: "njk"` | Separate arguments with commas: `{% greet "a", "b" %}` |
| Shortcode HTML shows as escaped text | The shortcode ran, then a Markdown library set to `html: false` escaped its output | Emit that markup from an `.njk` template or layout; use `html: true` only for trusted authored content |

Do not switch `markdownTemplateEngine` project-wide to fix one page: it changes how every `.md` file is parsed and which template source is executed.

### `<` and `>` in markdown content render as `&lt;` `&gt;` literally

**Diagnosis:** If generated `<p>` and `<strong>` tags appear as visible text, check Nunjucks autoescaping at the [Markdown output](filters.md#rendering-markdown-data). Changing `html` will not fix double escaping. If only raw HTML from the Markdown source is escaped, `markdown-it({ html: false })` is working as intended.

**Fix decision:**
- If the markdown should NEVER contain HTML: keep `html: false` (safer)
- For trusted authored content only: `html: true`
- If only some pages need HTML: keep `html: false` and author those pages as `.njk`; shortcode output inside a `.md` template is escaped by `html: false` too

### Linkify isn't autolinking URLs

**Cause:** `linkify` not enabled.

**Fix:**

```js
const md = markdownIt({ html: false, linkify: true, typographer: true });
```

---

## Deploy issues

### CSP errors flood the console on dev but not prod

**Cause:** CSP `<meta>` is being emitted in dev mode, blocking `eleventy --serve` live-reload scripts.

**Fix:** Omit the production meta policy during `serve`, or provide a development policy that explicitly permits the actual live-reload script and WebSocket endpoints. The build-only pattern is the simpler fallback:

```nunjucks
{% if eleventy.env.runMode == "build" %}
  <meta http-equiv="Content-Security-Policy" content="…" />
{% endif %}
```

### `frame-ancestors` not enforced

**Cause:** Delivered via `<meta>` instead of HTTP header. Per CSP3, `frame-ancestors` from a meta tag is silently ignored.

**Fix:** Set `frame-ancestors` in the enforced `Content-Security-Policy` response header on the existing host, CDN or web server. Preserve other directives and verify the final document response. If the site uses nginx and disallows all framing, for example:

```nginx
add_header Content-Security-Policy "frame-ancestors 'none'" always;
add_header X-Frame-Options "DENY" always;
```

### Pages 404 in production despite being in `out/`

> **Example deployment profile.** This section describes one project's deployment setup, not Eleventy or Nunjucks guidance. Load it only when the user asks for this kind of deployment work or the project already uses this pattern.

**Cause:** nginx `try_files` doesn't match the actual file structure.

**Fix:** For flat-permalink (`permalink: /foo.html`):

```nginx
location / {
  try_files $uri $uri.html $uri/ =404;
}
```

For directory-permalink (`permalink: /foo/index.html`):

```nginx
location / {
  try_files $uri $uri/ =404;
}
```

### Soft-nav swap breaks page-specific scripts

> **Example deployment profile.** This section describes one project's deployment setup, not Eleventy or Nunjucks guidance. Load it only when the user asks for this kind of deployment work or the project already uses this pattern.

**Cause:** Modules attached listeners on initial load; soft-nav swapped the DOM; listeners point to detached nodes.

**Fix:** Hook the lifecycle events:

```js
function init() { /* attach listeners */ }
function destroy() { /* detach listeners */ }
document.addEventListener("site:page-loaded", init);
document.addEventListener("site:before-page-unload", destroy);
```

### `version-banner.js` fires constantly

> **Example deployment profile.** This section describes one project's deployment setup, not Eleventy or Nunjucks guidance. Load it only when the user asks for this kind of deployment work or the project already uses this pattern.

**Diagnosis:** Check the network request, response cache headers, polling interval, and SHA comparison. Same-origin GET requests do not acquire a CORS preflight merely because CSP is enabled. A cross-origin request may additionally need CORS and `connect-src` permission.

**Optional alternative:** Read build metadata on navigation if the product only needs update detection then. This does not detect a deployment while the user remains on the same page:

```nunjucks
<meta name="site-build-sha" content="{{ build.sha }}" />
```

```js
const currentSha = document.querySelector('meta[name="site-build-sha"]').content;
// Compare on each navigation event
```

---

## Performance issues

### Build is slow (>30 seconds for a small site)

**Common culprits:**

1. `markdown-it` plugins — each adds overhead
2. Async filters used in many templates — repeated work or sequential loops can dominate
3. `_data/*.js` doing slow IO on every build
4. Passthrough copy of `node_modules/` or other large directories

**Diagnosis:**

```bash
DEBUG=Eleventy:* pnpm build 2>&1 | grep -E "render|copy" | head -20
```

**Fixes:**
- Move slow IO out of `_data/*.js` into a separate script that writes JSON once
- Replace async filters with computed `_data` where possible
- Audit `addPassthroughCopy` for accidentally-broad globs

### Live reload is slow

**Cause:** 11ty rebuilds the entire site on every change, including unaffected pages.

**Mitigations:**
- Opt in with `eleventy --serve --incremental` or the project’s equivalent config. `--ignore-initial` skips the startup build; it does not disable incremental mode.
- Incremental dependency tracking has limits, including Nunjucks include dependencies. Verify changed layouts/includes and collection consumers, and keep a full build as the publication gate. See [incremental builds](https://www.11ty.dev/docs/usage/incremental/).
- Reduce `addWatchTarget` scope to just the files that actually require rebuilds
- Move large data sets to async-cached files

### Tailwind dev rebuild is slow

> **Example deployment profile.** This section describes one project's deployment setup, not Eleventy or Nunjucks guidance. Load it only when the user asks for this kind of deployment work or the project already uses this pattern.

**Cause:** `@source` globs are too broad, scanning `node_modules/` or `out/`.

**Fix:**

```css
@source "../src/**/*.{njk,md,html,js}";       /* ← specific */
/* NOT: @source "../**/*"; */
```
