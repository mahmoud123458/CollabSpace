import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceExtensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.css']);
const rootConfigs = ['postcss.config.js', 'tailwind.config.js', 'vite.config.ts'];
const legalNotice = /copyright|all rights reserved|spdx-license-identifier|licensed under/i;

async function collectSourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectSourceFiles(fullPath));
    else if (sourceExtensions.has(path.extname(entry.name))) files.push(fullPath);
  }
  return files;
}

function findComments(source, filename) {
  const extension = path.extname(filename);
  const languageVariant = extension === '.tsx' || extension === '.jsx'
    ? ts.LanguageVariant.JSX
    : ts.LanguageVariant.Standard;
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, languageVariant, source);
  const sourceFile = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, false);
  const comments = new Set();

  while (scanner.scan() !== ts.SyntaxKind.EndOfFileToken) {
    const token = scanner.getToken();
    if (token !== ts.SyntaxKind.SingleLineCommentTrivia && token !== ts.SyntaxKind.MultiLineCommentTrivia) continue;

    const text = scanner.getTokenText();
    if (!legalNotice.test(text)) {
      const { line } = sourceFile.getLineAndCharacterOfPosition(scanner.getTokenPos());
      comments.add(`${path.relative(root, filename)}:${line + 1}: ${text.trim()}`);
    }
  }

  const visit = node => {
    if (ts.isJsxExpression(node)) {
      const expressionText = node.getText(sourceFile);
      const match = /^\{\s*(\/\*[\s\S]*?\*\/)\s*\}$/.exec(expressionText);
      if (match && !legalNotice.test(match[1])) {
        const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
        comments.add(`${path.relative(root, filename)}:${line + 1}: ${match[1].trim()}`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);

  return [...comments];
}

test('project-owned source, tests, and config contain no non-legal comments', async () => {
  const files = [
    ...await collectSourceFiles(path.join(root, 'src')),
    ...await collectSourceFiles(path.join(root, 'tests')),
    ...await Promise.all(rootConfigs.map(filename => path.join(root, filename))),
  ];
  const comments = [];

  for (const filename of files) {
    comments.push(...findComments(await readFile(filename, 'utf8'), filename));
  }

  assert.deepEqual(comments.sort(), []);
});
