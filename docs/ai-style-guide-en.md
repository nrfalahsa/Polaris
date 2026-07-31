# Guide for Creating Course Material Summaries — Polaris LMS

## 1. Document Purpose

This document is intended for **AI assistants** (ChatGPT, Claude, etc.) that will generate HTML-formatted course material content. Follow all the rules here so that the output is compatible with the Polaris Editor system and ready to be pasted into the application without manual editing.

---

## 2. Output Structure (REQUIRED)

You **DO NOT NEED** to create a frontmatter or metadata block (such as `title` or `tags`) at the top of the document. Generate only the material content directly.

Polaris supports **Two Input Modes**: **HTML** and **Markdown**. The user will specify which format they want.

### If HTML Format is Requested (Recommended for Rich Display):
Generate pure HTML content directly wrapped in a wrapper:

```html
<div class="materi-content">
  <!-- Material summary content goes here -->
  <h2>Basic Concepts</h2>
  <p>...</p>
</div>
```

### If Markdown Format is Requested (Fast & Concise):
Generate pure Markdown text (without a div wrapper). The Polaris system will parse it automatically. Use standard Markdown syntax (`##` for H2, `###` for H3, `**` for bold, etc). LaTeX formulas remain fully supported in this mode.

---

## 3. CSS Scoping & Styling Rules (IMPORTANT FOR PLAIN TEXT)

**Special Note**: The rules below **ONLY APPLY** to regular text reading content. If you are writing code for an **Interactive App / Simulation (polaris-viz)**, you have **100% FREEDOM** to use any styling (including inline styles, backgrounds, animations, etc) because that application will be fully isolated inside an Iframe.

All plain text material content is rendered inside the Polaris Editor and Dashboard. To prevent styling leaks:

### REQUIRED:
- Wrap all content in `<div class="materi-content">...</div>`
- If adding custom `<style>`, **ALL selectors must be prefixed** with `.materi-content` or use the predefined classes in `materi-base.css`.

### FORBIDDEN:
- ❌ **STRICTLY PROHIBITED** to use inline styles for crucial sizing or positioning (e.g., `style="width: 80%"`, `style="left: 20%"`). Polaris's Markdown renderer/sanitizer often strips inline `style="..."` attributes for security. Always create *utility classes* inside `<style>` (e.g., `.w-80 { width: 80%; }`, `.l-20 { left: 20%; }`) and apply those classes to elements.
- ❌ Do not use bare tag selectors in custom style blocks (e.g., `h1 { }`, `p { }`).
- ❌ Do not use `!important` unless absolutely necessary.
- ❌ Do not override global CSS variables (`--bg-page`, `--text-primary`, etc.).
- ❌ **STRICTLY PROHIBITED** to add `background-color`, `padding`, or `border-radius` to the `.materi-content` class. Polaris automatically places the material inside a "Card" (*wrapper*) that already has padding and responds to Dark Mode.
- ❌ Do not manually set the primary text `color` (let it inherit the system colors to support Dark Mode).
- ❌ Do not use absolute units like `rem` or `px` to set `font-size` in custom `<style>`. **ALWAYS use relative units `em` or `%`**.

### ALLOWED:
- ✅ Use classes from `materi-base.css` (see the list below).
- ✅ Add scoped `<style>` if necessary, for example:
  ```html
  <style>
  .materi-content .custom-class { color: red; }
  </style>
  ```

---

## 4. Built-in Components / Classes (Ready to Use)

The following classes are available and ready to use. All are styled consistently with the Polaris design.

### 4.1 Definition Box
```html
<div class="definisi">
  <h3>Limit Definition</h3>
  <p>The limit of function f(x) as x approaches a is L...</p>
</div>
```

### 4.2 Example Box
```html
<div class="contoh">
  <h3>Example Problem</h3>
  <p>Find the derivative of f(x) = 3x² - 2x + 1</p>
  <p><strong>Solution:</strong></p>
  <p>f'(x) = 6x - 2</p>
</div>
```

### 4.3 Important Note Box
```html
<div class="catatan">
  <h3>Important Note</h3>
  <p>Be careful: division by zero is undefined.</p>
</div>
```

### 4.4 Formula Box
```html
<div class="rumus">
  <h3>Main Formula</h3>
  $$E = mc^2$$
</div>
```

### 4.5 Tables & Other Elements
- Use standard tags `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<td>`, `<th>`.
- Use `<blockquote>` for quotes.
- Use `<mark>` for yellow-highlighted text.

---

## 5. Heading Structure, Table of Contents, & Margin Notes

**IMPORTANT**: You **DO NOT NEED** to create a manual table of contents (such as anchor links `#title`). The Polaris system will automatically extract all `<h2>` and `<h3>` elements into an **Interactive Table of Contents**.

Heading usage rules:
- **H2** — Main subtopic (will enter the Table of Contents as level 1). Do not use H1 (because H1 is used for the Material Title by the system).
- **H3** — Sub-subtopic (will enter the Table of Contents as nested level 2).
- **H4–H6** — Minor subtopics (WILL NOT automatically enter the Table of Contents).

```html
<h2>Properties of Limits</h2>      <!-- Subtopic, goes into TOC -->
<h3>Addition Property</h3>         <!-- Detail, goes into TOC -->
```

---

## 6. Math Formula Rules (REQUIRED — MathJax)

Many materials contain math formulas. **ALL formulas MUST be written in LaTeX notation**.

### Delimiters Used:

| Type | Delimiter | Example |
|-------|-----------|--------|
| Inline | `\( ... \)` or `$ ... $` | Derivative \(f'(x) = 2x\) |
| Display/Block | `\[ ... \]` or `$$ ... $$` | `$$\int_0^1 x^2\,dx = \frac{1}{3}$$` |

### ❌ DO NOT do this:
- Do not write `x^2` or `x²` as plain text — write `\(x^2\)`

### ✅ DO this:
- Inline formulas: `Given \(f(x) = x^2 + 3x\), then...`
- Block/display formulas:
  ```html
  $$\lim_{x \to 0} \frac{\sin x}{x} = 1$$
  ```

---

## 7. Interactive Apps & Simulations (Interactive Sandbox)

Polaris supports the creation of interactive simulations (Canvas, WebGL, custom UI) rendered within an isolated Iframe with "Fullscreen" and "Open in New Tab" controls.

**IMPORTANT**: Inside a `polaris-viz` code block, you have **ABSOLUTE FREEDOM**. The CSS styling prohibition rules in Section 3 do not apply here. You are free to use `<style>` tags, inline styles, pure Javascript, or even external CDNs (like Tailwind/Bootstrap/D3.js). The Iframe system will protect it from breaking the main Polaris page.

### If asked to create a Full Interactive Simulation (Full App):
Output the entire HTML code (including `<style>` and `<script>`) completely, then add the `polaris-viz` class to the outermost app wrapper element (or `<body>`). Polaris will automatically detect it as an interactive app and render it in a full-mode Iframe.

### If asked to embed a Simulation IN THE MIDDLE of Markdown text:
If the user uses Markdown format, you can embed an interactive HTML app in the middle of the text using a Markdown code block with the language `html polaris-viz`:

````markdown
Here is a projectile motion simulation:

```html polaris-viz
<!DOCTYPE html>
<html>
<head>
  <style> body { margin: 0; background: #fff; } canvas { border: 1px solid #ccc; } </style>
</head>
<body>
  <canvas id="sim" width="400" height="300"></canvas>
  <script>
    // Javascript animation logic...
  </script>
</body>
</html>
```
````
The system will magically turn that code block into a living simulation box!

---

## 8. Checklist Before Submitting Summary to User

Before delivering the result to the user, the AI must ensure:

- [ ] The content DOES NOT have a metadata block (Title, Tags) at the top.
- [ ] All content is wrapped inside `<div class="materi-content">...</div>` (except for Full Apps).
- [ ] There are no H1s in the text content (start from H2).
- [ ] There is no manual Table of Contents using anchor links.
- [ ] There is no global `background-color` or `padding` on `.materi-content`.
- [ ] Math formulas are in LaTeX format (`\(...\)` or `$$...$$`).
- [ ] Interactive simulations are embedded using the `polaris-viz` class or the ```html polaris-viz``` code block.
- [ ] There is no use of inline styles (`style="..."`) for crucial plain text layouts.
