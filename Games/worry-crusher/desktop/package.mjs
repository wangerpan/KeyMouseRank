import vm from 'node:vm';

/**
 * Replace an exact substring that must appear once, without interpreting `$` patterns.
 */
function replaceExactOnce(source, target, replacement, label) {
  const first = source.indexOf(target);
  if (first === -1) {
    throw new Error(`Missing ${label}: ${target}`);
  }
  const second = source.indexOf(target, first + target.length);
  if (second !== -1) {
    throw new Error(`Duplicate ${label}: ${target}`);
  }
  return source.slice(0, first) + replacement + source.slice(first + target.length);
}

/**
 * Match a regex that must occur once and return its single match object.
 */
function matchOnce(source, regex, label) {
  const matches = [...source.matchAll(regex)];
  if (matches.length === 0) {
    throw new Error(`Missing ${label}`);
  }
  if (matches.length > 1) {
    throw new Error(`Duplicate ${label}`);
  }
  return matches[0];
}

/**
 * Rewrite the CSP meta tag content for the desktop host while preserving other directives.
 */
function rewriteCsp(html) {
  const metaMatch = matchOnce(
    html,
    /<meta\b[^>]*\bhttp-equiv\s*=\s*(["'])Content-Security-Policy\1[^>]*>/gi,
    'Content-Security-Policy meta tag'
  );
  const metaTag = metaMatch[0];
  const contentMatch = matchOnce(
    metaTag,
    /\bcontent\s*=\s*(["'])([\s\S]*?)\1/gi,
    'Content-Security-Policy content attribute'
  );

  const directives = contentMatch[2]
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);

  const updates = new Map([
    ['script-src', "script-src 'self'"],
    ['style-src', "style-src 'self' 'unsafe-inline'"],
    ['connect-src', "connect-src 'self' ipc: http://ipc.localhost"],
  ]);
  const seen = new Set();

  const nextDirectives = directives.map((directive) => {
    const name = directive.split(/\s+/, 1)[0].toLowerCase();
    if (seen.has(name)) {
      throw new Error(`Duplicate CSP directive: ${name}`);
    }
    seen.add(name);
    if (!updates.has(name)) {
      return directive;
    }
    return updates.get(name);
  });

  for (const name of ['script-src', 'style-src']) {
    if (!seen.has(name)) {
      throw new Error(`Missing CSP directive: ${name}`);
    }
  }
  if (!seen.has('connect-src')) {
    nextDirectives.push(updates.get('connect-src'));
  }

  const nextContentAttr = `content=${contentMatch[1]}${nextDirectives.join('; ')}${contentMatch[1]}`;
  const nextMetaTag =
    metaTag.slice(0, contentMatch.index) +
    nextContentAttr +
    metaTag.slice(contentMatch.index + contentMatch[0].length);

  return (
    html.slice(0, metaMatch.index) +
    nextMetaTag +
    html.slice(metaMatch.index + metaTag.length)
  );
}

/**
 * Remove the edition suffix from the document `<title>` tag.
 */
function rewriteTitle(html) {
  const titleTagCount = (html.match(/<title\b/gi) ?? []).length;
  if (titleTagCount !== 1) {
    throw new Error(titleTagCount === 0 ? 'Missing <title> tag' : 'Duplicate <title> tag');
  }
  if ((html.match(/<\/title\s*>/gi) ?? []).length !== 1) {
    throw new Error('Malformed <title> tag');
  }
  const titleMatch = matchOnce(html, /<title>([\s\S]*?)<\/title>/gi, '<title> tag');
  const nextTitle = replaceExactOnce(titleMatch[1], ' · 松口气', '', 'title edition suffix');
  return (
    html.slice(0, titleMatch.index) +
    `<title>${nextTitle}</title>` +
    html.slice(titleMatch.index + titleMatch[0].length)
  );
}

/**
 * Split standalone Worry Crusher v6 HTML into desktop-compatible index.html, game.css, and game.js.
 */
export function desktopFiles(html, bridge) {
  if (typeof html !== 'string') {
    throw new TypeError('html must be a string');
  }
  if (typeof bridge !== 'string') {
    throw new TypeError('bridge must be a string');
  }

  if ((html.match(/<script\b/gi) ?? []).length !== 1) throw new Error('Expected one game script');
  if ((html.match(/<\/script\s*>/gi) ?? []).length !== 1) {
    throw new Error('Expected one game script');
  }
  const scriptMatch = matchOnce(html, /<script>([\s\S]*?)<\/script>/g, 'unattributed <script> tag');
  const rawScript = scriptMatch[1];

  let nextHtml =
    html.slice(0, scriptMatch.index) +
    '<script src="game.js"></script>' +
    html.slice(scriptMatch.index + scriptMatch[0].length);

  const styleTagCount = (nextHtml.match(/<style\b/gi) ?? []).length;
  if (styleTagCount !== 1) {
    throw new Error(styleTagCount === 0 ? 'Missing <style> tag' : 'Duplicate <style> tag');
  }
  if ((nextHtml.match(/<\/style\s*>/gi) ?? []).length !== 1) {
    throw new Error('Malformed <style> tag');
  }
  const styleMatch = matchOnce(nextHtml, /<style>([\s\S]*?)<\/style>/g, '<style> tag');
  const gameCss = styleMatch[1];

  nextHtml =
    nextHtml.slice(0, styleMatch.index) +
    '<link rel="stylesheet" href="game.css">' +
    nextHtml.slice(styleMatch.index + styleMatch[0].length);

  nextHtml = rewriteCsp(nextHtml);
  nextHtml = rewriteTitle(nextHtml);

  const gameJs = `${bridge}\n;\n${rawScript}`;

  new vm.Script(gameJs, { filename: 'game.js' });

  return {
    'index.html': nextHtml,
    'game.css': gameCss,
    'game.js': gameJs,
  };
}
