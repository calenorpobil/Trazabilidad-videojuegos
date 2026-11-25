// Exporta un Markdown con diagramas Mermaid a PDF, con Chromium: una página por sección (`##`),
// cada diagrama encajado en una página y un pie con el título y el número de página.
//
// Sin argumentos, regenera docs/entregables/diagramas.pdf. Desde la raíz del repositorio:
//
//   npm install --prefix ~/.exportar-pdf playwright@1.59.1
//   npx --prefix ~/.exportar-pdf playwright install chromium
//   NODE_PATH=~/.exportar-pdf/node_modules node docs/herramientas/exportar-pdf.cjs
//
// Con argumentos: node docs/herramientas/exportar-pdf.cjs <entrada.md> <salida.pdf> "<título del pie>"
//
// marked, Mermaid y la hoja de estilo se cargan de jsdelivr, a versión exacta: hace falta red.
// El documento de referencia es siempre el Markdown; el PDF se regenera cuando cambia.
const fs = require('fs');
const { chromium } = require('playwright');

const [
  input = 'docs/entregables/diagramas.md',
  output = 'docs/entregables/diagramas.pdf',
  footerTitle = 'godot-chain · Diagramas',
] = process.argv.slice(2);
const md = fs.readFileSync(input, 'utf8');

const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/github-markdown-css@5.5.1/github-markdown-light.css">
<style>
  body { margin: 0; background: #fff; }
  .markdown-body { font-size: 13px; }
  .markdown-body h2 { break-before: page; }
  .markdown-body hr { display: none; }
  .markdown-body pre.mermaid { background: none; text-align: center; padding: 8px 0; }
  .markdown-body table, .markdown-body pre, .markdown-body svg { break-inside: avoid; }
  /* Cada diagrama cabe en una página: los de secuencia son más altos que una A4. */
  .markdown-body pre.mermaid svg { max-width: 100% !important; max-height: 205mm; height: auto; }
</style></head><body>
<article class="markdown-body" id="doc"></article>
<script src="https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js"></script>
<script>
  const doc = document.getElementById('doc');
  doc.innerHTML = marked.parse(${JSON.stringify(md)});
  // Identificadores de encabezado como los de GitHub, para que el índice enlace.
  for (const h of doc.querySelectorAll('h1,h2,h3,h4')) {
    h.id = h.textContent.trim().toLowerCase().replace(/[^\\p{L}\\p{N}\\s-]/gu, '').replace(/\\s/g, '-');
  }
  for (const code of doc.querySelectorAll('pre > code.language-mermaid')) {
    const pre = code.parentElement;
    pre.className = 'mermaid';
    pre.textContent = code.textContent;
  }
  mermaid.initialize({ startOnLoad: false, theme: 'default' });
  mermaid.run({ querySelector: 'pre.mermaid' }).then(() => { window.__ready = true; });
</script></body></html>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  await page.pdf({
    path: output,
    format: 'A4',
    printBackground: true,
    margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' },
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: `<div style="font-size:7px;color:#666;width:100%;padding:0 16mm;display:flex;justify-content:space-between;font-family:'Segoe UI',sans-serif">
      <span>${footerTitle}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
  });
  await browser.close();
  console.log(`${output} generado desde ${input}`);
})();
