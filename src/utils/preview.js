export function detectSnippetType(snippet) {
  if (snippet?.js?.trim()) return 'HTML+CSS+JS';
  if (snippet?.css?.trim()) return 'HTML+CSS';
  return 'HTML';
}

export function getPreviewParts(snippet) {
  if (!snippet) return { html: '', css: '', js: '' };
  if (snippet.previewMode === 'custom') {
    return {
      html: snippet.previewCustomHtml || snippet.html || '',
      css: snippet.previewCustomCss || snippet.css || '',
      js: snippet.previewCustomJs || snippet.js || '',
    };
  }
  return {
    html: snippet.html || '',
    css: snippet.css || '',
    js: snippet.js || '',
  };
}

export function usesTailwind({ html = '', css = '' }) {
  return /@tailwind|@apply|tailwind\.config|class=["'][^"']*\b(?:bg-|text-|rounded-|flex|grid|p-|m-|w-|h-|shadow-)/i.test(
    `${html}\n${css}`
  );
}

export function buildTailwindTag(parts) {
  if (!usesTailwind(parts)) return '';
  return `<script>tailwind = { config: { darkMode: 'class', theme: { extend: {} } } };<\/script>\n<script src="https://cdn.tailwindcss.com"><\/script>`;
}

export function buildCardSrcDoc(parts, options = {}) {
  const runScript = options.runScript ?? true;
  const freezeAnimations = options.freezeAnimations ?? false;
  const scriptTag =
    runScript && parts.js?.trim()
      ? `<script>\n  try { ${parts.js} } catch (e) { console.error(e); }\n<\/script>`
      : '';
  const freezeCss = freezeAnimations
    ? '*, *::before, *::after { animation: none !important; transition: none !important; }'
    : '';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
${buildTailwindTag(parts)}
<style>
  html, body { width: 100%; height: 100%; min-height: 100%; margin: 0; overflow: hidden; }
  body { box-sizing: border-box; display: flex; align-items: center; justify-content: center; }
  body > * { max-width: 100%; }
  ${parts.css || ''}
  ${freezeCss}
</style>
</head>
<body>
${parts.html || ''}
${scriptTag}
</body>
</html>`;
}

export function buildEditorSrcDoc(parts, runScript = true) {
  const scriptTag = runScript && parts.js?.trim() ? `<script>\n${parts.js}\n<\/script>` : '';
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
${buildTailwindTag(parts)}
<style>
${parts.css || ''}
</style>
</head>
<body>
${parts.html || ''}
${scriptTag}
</body>
</html>`;
}

export function buildShowcaseDoc(snippet) {
  const parts = {
    html: snippet?.html || '',
    css: snippet?.css || '',
    js: snippet?.js || '',
  };
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${buildTailwindTag(parts)}
<style>
  html, body { margin: 0; padding: 0; width: 100%; min-height: 100vh; background: #09090b; color: #fff; overflow-x: hidden; }
  .cv-stage-wrap { width: 100%; min-height: 100vh; display: flex; align-items: center; justify-content: center; box-sizing: border-box; }
  @media (min-width: 821px) { .cv-stage-wrap { padding-right: var(--cv-pad-right, 40vw); } }
  ${parts.css}
</style>
</head>
<body>
<div class="cv-stage-wrap">${parts.html}</div>
<script>try { ${parts.js} } catch (e) { console.error(e); }<\/script>
</body>
</html>`;
}

export function buildCombinedHtml(snippet) {
  const html = snippet?.html || '';
  const css = snippet?.css || '';
  const js = snippet?.js || '';
  const title = snippet?.title || 'Đoạn mã';

  if (html.trim().toLowerCase().startsWith('<!doctype')) {
    return html;
  }

  const tailwindTag = buildTailwindTag({ html, css });
  const styleBlock = css.trim() ? `\n  <style>\n${css}\n  </style>` : '';
  const scriptBlock = js.trim() ? `\n  <script>\n${js}\n  <\/script>` : '';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  ${tailwindTag}${styleBlock}
</head>
<body>
${html}${scriptBlock}
</body>
</html>`;
}
