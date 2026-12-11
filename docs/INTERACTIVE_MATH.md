# Interactive math in notes

Notes render LaTeX with KaTeX, self-hosted in `assets/vendor/katex/`. Any note can also opt in to **interactive annotations**: coloured parts of a formula that explain themselves on hover, focus or tap, linked to the same idea in the text.

See [interactive-math-example.md](interactive-math-example.md) for a complete example. It lives in `docs/`, which is not published: to start a new article, copy it into `_notes/`, rename it and replace the content.

## Writing math

| You write | You get |
|---|---|
| `$$x_{ij}$$` inside a paragraph | inline formula |
| `$$ ... $$` on its own lines, with blank lines around | display formula |
| `$x$` | inline formula (works, but Kramdown may treat `_` or `*` inside it as Markdown: prefer `$$`) |

## Adding annotations

1. Turn the feature on and define each annotation in the front matter:

   ```yaml
   ---
   title: My note
   interactive_math: true
   annotations:
     distance:
       title: Distance
       description: Length of the arc from node i to node j.
       color: "#bfdbfe"   # optional, any CSS colour; otherwise a palette is used
   ---
   ```

2. In a formula, wrap the part to explain in `\annot{id}{...}`:

   ```latex
   $$ \sum_{i,j} \annot{distance}{d_{ij}} x_{ij} $$
   ```

3. In the text, wrap words (or inline math) in `\annottext{id}{...}`:

   ```markdown
   The \annottext{distance}{distance $$d_{ij}$$} is known in advance.
   ```

The same id can be used any number of times, in formulas and in text: all occurrences light up together.

## Rules

- Ids start with a letter and contain only letters, digits, `-` and `_`.
- The text of `\annottext` may contain one level of braces (enough for `$$d_{ij}$$`), but not deeper nesting.
- `\annottext` inside fenced code blocks is left alone, so you can document the syntax in a note.
- Titles and descriptions are plain text: HTML and Markdown in them are shown literally.

## Mistakes the build reports

`jekyll build` prints an `InteractiveMath:` warning when:

- an id is used but has no definition (it is also shown with a red wavy underline on the page);
- a definition is never used;
- an id is not valid.

## How it works

| File | Role |
|---|---|
| `_plugins/interactive_math.rb` | Turns `\annottext` into `<span data-annot>` before Markdown conversion; checks ids |
| `_layouts/note.html` | Loads KaTeX on every note; loads the annotation CSS/JS and the definitions only when `interactive_math: true` |
| `assets/js/math.js` | Renders the formulas; defines `\annot` as KaTeX's `\htmlData`, trusted only for a valid `annot` id |
| `assets/js/interactive-math.js` | Colours, synchronised highlight, tooltip, keyboard and touch support |
| `assets/css/interactive-math.css` | Styles, including high-contrast mode |
