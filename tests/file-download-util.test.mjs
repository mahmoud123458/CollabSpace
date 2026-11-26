import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite;
let api;
let fileDownload;
let originalDocument;
let originalWindow;
let originalDownload;
let originalCreateObjectURL;
let originalRevokeObjectURL;

before(async () => {
  originalDocument = globalThis.document;
  originalWindow = globalThis.window;
  originalCreateObjectURL = URL.createObjectURL;
  originalRevokeObjectURL = URL.revokeObjectURL;
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  ({ api } = await vite.ssrLoadModule('/src/services/api.ts'));
  originalDownload = api.downloadFile;
  fileDownload = await vite.ssrLoadModule('/src/utils/fileDownload.ts');
});

after(async () => {
  globalThis.document = originalDocument;
  globalThis.window = originalWindow;
  api.downloadFile = originalDownload;
  URL.createObjectURL = originalCreateObjectURL;
  URL.revokeObjectURL = originalRevokeObjectURL;
  await vite?.close();
});

test('starts a browser download from an authenticated file blob', async () => {
  let createdLink;
  let downloadedFileId;
  api.downloadFile = async fileId => {
    downloadedFileId = fileId;
    return new Blob(['file content'], { type: 'text/plain' });
  };
  globalThis.document = {
    body: { appendChild: () => {} },
    createElement: tag => {
      assert.equal(tag, 'a');
      createdLink = {
        clickCalled: false,
        click() { this.clickCalled = true; },
        remove() {},
      };
      return createdLink;
    },
  };
  globalThis.window = { setTimeout: callback => callback() };
  URL.createObjectURL = blob => {
    assert.equal(blob.type, 'text/plain');
    return 'blob:test-file';
  };
  URL.revokeObjectURL = url => assert.equal(url, 'blob:test-file');

  await fileDownload.downloadFile(42, 'readme.txt');

  assert.equal(downloadedFileId, 42);
  assert.equal(createdLink.href, 'blob:test-file');
  assert.equal(createdLink.download, 'readme.txt');
  assert.equal(createdLink.clickCalled, true);
});
