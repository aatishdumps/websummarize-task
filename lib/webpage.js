import { loadBuffer } from "cheerio";

const maxPageBytes = 2 * 1024 * 1024;
const browserUserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
  "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36";
const ignoredTags = new Set(["script", "style", "template", "iframe"]);
const blockTags = new Set([
  "address", "article", "aside", "blockquote", "br", "button", "dd", "details",
  "div", "dt", "figcaption", "figure", "footer", "form", "h1", "h2", "h3", "h4",
  "h5", "h6", "header", "hr", "li", "main", "nav", "option", "p", "pre",
  "section", "summary", "td", "th", "tr",
]);

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function parseWebpageUrl(value) {
  if (typeof value !== "string" || value.length > 2048 || !/^https?:\/\//i.test(value.trim())) {
    throw new RequestError(400, "Enter a valid URL starting with https:// or http://.");
  }

  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new RequestError(400, "Enter a valid webpage URL.");
  }

  if (url.username || url.password || url.port) {
    throw new RequestError(400, "Use a URL without credentials or a nonstandard port.");
  }

  return url;
}

async function readPage(response) {
  if (!response.ok) {
    await response.body?.cancel();
    throw new RequestError(422, `The website returned HTTP ${response.status}. Try another public page.`);
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!/^(?:text\/html|application\/xhtml\+xml)(?:\s*;|$)/i.test(contentType)) {
    await response.body?.cancel();
    throw new RequestError(415, "This URL does not point to an HTML webpage.");
  }
  if (!response.body) throw new RequestError(422, "The webpage contained no readable text.");

  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > maxPageBytes) {
      throw new RequestError(413, "This webpage is too large to summarize.");
    }
    chunks.push(chunk);
  }

  const charset = contentType.match(/;\s*charset\s*=\s*"?([^";\s]+)/i)?.[1];
  return extractText(Buffer.concat(chunks, size), charset);
}

export async function fetchWebpageText(url) {
  const signal = AbortSignal.timeout(8000);

  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal,
      headers: {
        Accept: "text/html, application/xhtml+xml",
        "User-Agent": browserUserAgent,
      },
    });
    return await readPage(response);
  } catch (error) {
    if (error instanceof RequestError) throw error;
    if (signal.aborted) throw new RequestError(504, "The website took too long to respond.");
    throw new RequestError(422, "The website could not be reached. Check the URL and try again.");
  }
}

function readText(root) {
  const text = [];
  const nodes = [root];
  while (nodes.length) {
    const node = nodes.pop();
    if (node === "\n") {
      text.push("\n");
      continue;
    }
    if (node.type === "text") {
      text.push(node.data.replace(/\s+/g, " "));
      continue;
    }

    if (ignoredTags.has(node.name)) continue;

    if (blockTags.has(node.name)) {
      text.push("\n");
      // The stack adds the second newline after processing the element's children.
      nodes.push("\n");
    }
    for (let child = node.lastChild; child; child = child.prev) nodes.push(child);
  }
  return text.join("").replace(/[ \n]+/g, (space) => space.includes("\n") ? "\n" : " ").trim();
}

export function extractText(html, charset) {
  const $ = loadBuffer(html, {
    scriptingEnabled: false,
    encoding: { transportLayerEncodingLabel: charset },
  });
  const body = $("body").get(0);
  const text = body ? readText(body) : "";
  if (!text) throw new RequestError(422, "The webpage contained no readable text.");

  const title = $("head > title").first().text().replace(/\s+/g, " ").trim();
  return title ? `${title}\n\n${text}` : text;
}
