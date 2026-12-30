import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { buildCombinedHtml } from './preview';
import { slugifyFilename } from './format';

function buildReadmeText(snippet) {
  return [
    `Tiêu đề: ${snippet.title}`,
    snippet.description ? `Mô tả: ${snippet.description}` : '',
    snippet.sourceUrl ? `Nguồn: ${snippet.sourceUrl}` : '',
    `Phiên bản: ${snippet.version}`,
    snippet.tags?.length ? `Thẻ: ${snippet.tags.map((t) => '#' + t).join(' ')}` : '',
    `Cập nhật: ${new Date(snippet.updatedAt).toLocaleString('vi-VN')}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export async function downloadSnippetZip(snippet) {
  const zip = new JSZip();
  if (snippet.html?.trim()) zip.file('index.html', snippet.html);
  if (snippet.css?.trim()) zip.file('style.css', snippet.css);
  if (snippet.js?.trim()) zip.file('script.js', snippet.js);
  zip.file('README.txt', buildReadmeText(snippet));
  const blob = await zip.generateAsync({ type: 'blob' });
  saveAs(blob, `${slugifyFilename(snippet.title)}.zip`);
}

export async function downloadSingleRaw(snippet, part) {
  const content = part === 'html' ? snippet.html : part === 'css' ? snippet.css : snippet.js;
  const filename = part === 'html' ? 'index.html' : part === 'css' ? 'style.css' : 'script.js';
  saveAs(new Blob([content || ''], { type: 'text/plain;charset=utf-8' }), filename);
}

export async function downloadSingleZip(snippet, part) {
  const content = part === 'html' ? snippet.html : part === 'css' ? snippet.css : snippet.js;
  const filename = part === 'html' ? 'index.html' : part === 'css' ? 'style.css' : 'script.js';
  const zip = new JSZip();
  zip.file(filename, content || '');
  const blob = await zip.generateAsync({ type: 'blob' });
  saveAs(blob, `${filename}.zip`);
}

export function openInNewTab(snippet) {
  const blob = new Blob([buildCombinedHtml(snippet)], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function exportBackupJson(snippets, categories) {
  const payload = {
    app: 'codevault',
    version: 1,
    exportedAt: Date.now(),
    snippets,
    categories,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  saveAs(blob, `codevault-sao-luu-${new Date().toISOString().slice(0, 10)}.json`);
}

export function parseBackupJson(rawText) {
  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error('Tệp JSON không hợp lệ.');
  }
  if (data.app !== 'codevault' || !Array.isArray(data.snippets) || !Array.isArray(data.categories)) {
    throw new Error('Tệp này không phải là bản sao lưu của CodeVault.');
  }
  for (const snippet of data.snippets) {
    if (typeof snippet.id !== 'string' || typeof snippet.title !== 'string') {
      throw new Error('Bản sao lưu chứa dữ liệu đoạn mã không hợp lệ.');
    }
  }
  return data;
}
