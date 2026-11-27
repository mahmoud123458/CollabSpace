import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite;
let aiChatModel;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  if (existsSync(new URL('../src/pages/chat/aiChatModel.ts', import.meta.url))) {
    aiChatModel = await vite.ssrLoadModule('/src/pages/chat/aiChatModel.ts');
  }
});

after(async () => {
  await vite?.close();
});

test('extracts answer, response, and text values from API envelopes', () => {
  assert.ok(aiChatModel, 'AI chat response model should be available');
  assert.equal(aiChatModel.getAIResponseText({ data: { answer: 'Answer' } }), 'Answer');
  assert.equal(aiChatModel.getAIResponseText({ data: { response: 'Response' } }), 'Response');
  assert.equal(aiChatModel.getAIResponseText({ data: { text: 'Text' } }), 'Text');
});

test('returns null for missing or blank answers', () => {
  assert.ok(aiChatModel, 'AI chat response model should be available');
  assert.equal(aiChatModel.getAIResponseText({}), null);
  assert.equal(aiChatModel.getAIResponseText({ data: { answer: '  ' } }), null);
  assert.equal(aiChatModel.getAIResponseText(null), null);
});

test('does not use error messages as successful AI answers', () => {
  assert.ok(aiChatModel, 'AI chat response model should be available');
  assert.equal(aiChatModel.getAIResponseText({ message: 'No AI answer was returned' }), null);
});
