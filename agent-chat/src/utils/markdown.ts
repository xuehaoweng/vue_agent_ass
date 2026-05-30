function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) return true;
  return /^(https?:|mailto:)/i.test(trimmed);
}

function renderInline(text: string): string {
  const tokens: string[] = [];
  let output = escapeHtml(text);

  output = output.replace(/`([^`]+)`/g, (_, code: string) => {
    const token = `__CODE_${tokens.length}__`;
    tokens.push(`<code>${code}</code>`);
    return token;
  });

  output = output.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    (_, label: string, url: string) => {
      const token = `__LINK_${tokens.length}__`;
      if (isSafeUrl(url)) {
        const safeUrl = escapeHtml(url.trim());
        tokens.push(
          `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${label}</a>`,
        );
      } else {
        tokens.push(label);
      }
      return token;
    },
  );

  output = output
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_]+)__/g, "<strong>$1</strong>")
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "<em>$1</em>")
    .replace(/(?<!_)_([^_\n]+)_(?!_)/g, "<em>$1</em>");

  output = output.replace(/__CODE_(\d+)__/g, (_, idx: string) => tokens[Number(idx)]);
  output = output.replace(/__LINK_(\d+)__/g, (_, idx: string) => tokens[Number(idx)]);

  return output;
}

function renderCells(row: string): string[] {
  return row
    .split("|")
    .map((cell) => cell.trim())
    .filter((cell, index, arr) => {
      if (index === 0 && cell === "") return false;
      if (index === arr.length - 1 && cell === "") return false;
      return true;
    });
}

function normalizeLanguage(info: string): string {
  const lang = info.trim().split(/\s+/)[0] || "";
  return lang.toLowerCase();
}

function renderCodeBlock(code: string, language = ""): string {
  const escaped = escapeHtml(code);
  const encodedCode = encodeURIComponent(code);
  const label = language ? escapeHtml(language) : "plain text";
  const lineCount = code.split("\n").length;
  const maxLineLength = code
    .split("\n")
    .reduce((max, line) => Math.max(max, line.length), 0);
  const defaultMode = lineCount > 8 || maxLineLength > 110 ? "scroll" : "wrap";
  return `
    <div class="code-block" data-code-mode="${defaultMode}" data-code-collapsed="false">
      <div class="code-toolbar">
        <span class="code-language">${label}</span>
        <div class="code-actions">
          <button class="mode-btn" type="button" data-toggle-code>
            <span class="mode-label">${defaultMode === "scroll" ? "Wrap" : "Scroll"}</span>
          </button>
          <button class="collapse-btn" type="button" data-toggle-collapse>
            <span class="collapse-label">Collapse</span>
          </button>
          <button class="copy-btn" type="button" data-copy-code="${encodedCode}">
            <span class="copy-icon" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" width="12" height="12">
                <rect x="5" y="5" width="7" height="7" rx="1.3"/>
                <path d="M4 11V4.8A1.8 1.8 0 0 1 5.8 3h5.2"/>
              </svg>
            </span>
            <span class="copy-label">Copy</span>
          </button>
        </div>
      </div>
      <pre class="code-pre"><code>${escaped}</code></pre>
    </div>
  `;
}

function isHr(line: string): boolean {
  return /^(-{3,}|\*{3,}|_{3,})$/.test(line.trim());
}

function isHeading(line: string): { level: number; text: string } | null {
  const match = /^(#{1,6})\s+(.*)$/.exec(line);
  if (!match) return null;
  return { level: match[1].length, text: match[2] };
}

function isListItem(line: string): { ordered: boolean; text: string } | null {
  const unordered = /^[-*+]\s+(.*)$/.exec(line);
  if (unordered) return { ordered: false, text: unordered[1] };
  const ordered = /^\d+\.\s+(.*)$/.exec(line);
  if (ordered) return { ordered: true, text: ordered[1] };
  return null;
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/.test(line);
}

function parseTable(lines: string[], startIndex: number): { html: string; nextIndex: number } | null {
  const header = lines[startIndex];
  const separator = lines[startIndex + 1];
  if (!header || !separator || !header.includes("|") || !isTableSeparator(separator)) {
    return null;
  }

  const rows: string[][] = [];
  let i = startIndex;
  while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
    rows.push(renderCells(lines[i]));
    i += 1;
  }

  const bodyRows = rows.slice(2);
  const headerCells = rows[0].filter((cell) => cell.length > 0);
  const body = bodyRows
    .map((row) => {
      const cells = row.filter((cell) => cell.length > 0);
      return `<tr>${cells.map((cell) => `<td>${renderInline(cell)}</td>`).join("")}</tr>`;
    })
    .join("");

  return {
    html: `
      <div class="table-wrap">
        <table>
          <thead><tr>${headerCells.map((cell) => `<th>${renderInline(cell)}</th>`).join("")}</tr></thead>
          <tbody>${body}</tbody>
        </table>
      </div>
    `,
    nextIndex: i - 1,
  };
}

export function renderMarkdown(source: string): string {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: string[] = [];
  let paragraph: string[] = [];
  let listType: "ul" | "ol" | null = null;
  let listItems: string[] = [];
  let inCodeBlock = false;
  let codeLines: string[] = [];
  let codeLanguage = "";

  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push(`<p>${renderInline(paragraph.join(" "))}</p>`);
    paragraph = [];
  };

  const flushList = () => {
    if (!listType || !listItems.length) return;
    blocks.push(`<${listType}>${listItems.map((item) => `<li>${item}</li>`).join("")}</${listType}>`);
    listType = null;
    listItems = [];
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (inCodeBlock) {
      if (line.trim().startsWith("```")) {
        blocks.push(renderCodeBlock(codeLines.join("\n"), codeLanguage));
        inCodeBlock = false;
        codeLines = [];
        codeLanguage = "";
      } else {
        codeLines.push(line);
      }
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    if (trimmed.startsWith("```")) {
      flushParagraph();
      flushList();
      inCodeBlock = true;
      codeLines = [];
      codeLanguage = normalizeLanguage(trimmed.slice(3));
      continue;
    }

    const heading = isHeading(line);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push(`<h${heading.level}>${renderInline(heading.text)}</h${heading.level}>`);
      continue;
    }

    if (isHr(line)) {
      flushParagraph();
      flushList();
      blocks.push("<hr />");
      continue;
    }

    const table = parseTable(lines, i);
    if (table) {
      flushParagraph();
      flushList();
      blocks.push(table.html);
      i = table.nextIndex;
      continue;
    }

    const listItem = isListItem(line);
    if (listItem) {
      flushParagraph();
      const nextListType = listItem.ordered ? "ol" : "ul";
      if (listType && listType !== nextListType) {
        flushList();
      }
      listType = nextListType;
      listItems.push(renderInline(listItem.text));
      continue;
    }

    if (/^>\s?(.*)$/.test(line)) {
      flushParagraph();
      flushList();
      blocks.push(`<blockquote>${renderInline(line.replace(/^>\s?/, ""))}</blockquote>`);
      continue;
    }

    if (listType) {
      flushList();
    }
    paragraph.push(line.trim());
  }

  if (inCodeBlock) {
    blocks.push(renderCodeBlock(codeLines.join("\n"), codeLanguage));
  }

  flushParagraph();
  flushList();

  return blocks.join("\n");
}
