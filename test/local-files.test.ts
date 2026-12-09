import assert from 'node:assert/strict';
import test from 'node:test';

import { downloadDriveFile } from '../src/download-file.js';
import { uploadImageToDrive } from '../src/utils/driveImageUpload.js';
import {
  LOCAL_FILES_DISABLED_MESSAGE,
  localFilesDenied,
  localFilesDisabled,
} from '../src/utils/localFiles.js';

const ENV = 'GOOGLE_DRIVE_MCP_DISABLE_LOCAL_FILES';

function withEnv(value: string | undefined, fn: () => Promise<void> | void) {
  return async () => {
    const before = process.env[ENV];
    if (value === undefined) delete process.env[ENV];
    else process.env[ENV] = value;
    try {
      await fn();
    } finally {
      if (before === undefined) delete process.env[ENV];
      else process.env[ENV] = before;
    }
  };
}

test('local files are allowed by default', () => {
  assert.equal(localFilesDisabled({}), false);
  assert.equal(localFilesDenied({}), undefined);
});

test('truthy values disable local files, others do not', () => {
  for (const v of ['1', 'true', 'TRUE', ' yes ', 'on']) {
    assert.equal(localFilesDisabled({ [ENV]: v }), true, v);
  }
  for (const v of ['', '0', 'false', 'no', 'off', 'maybe']) {
    assert.equal(localFilesDisabled({ [ENV]: v }), false, v);
  }
  assert.equal(localFilesDenied({ [ENV]: 'true' }), LOCAL_FILES_DISABLED_MESSAGE);
});

// A drive stub that fails the test if the guarded code reaches the API.
const untouchableDrive = new Proxy({}, {
  get() {
    throw new Error('Drive API must not be called when local files are disabled');
  },
});

test('downloadFile refuses before touching Drive or the disk', withEnv('true', async () => {
  await assert.rejects(
    downloadDriveFile(
      untouchableDrive as never,
      { fileId: 'abc', localPath: '/tmp/should-not-be-written' } as never,
      () => {},
    ),
    { message: LOCAL_FILES_DISABLED_MESSAGE },
  );
}));

test('local image upload refuses to read the server filesystem', withEnv('true', async () => {
  const ctx = { getDrive: () => untouchableDrive } as never;
  await assert.rejects(
    uploadImageToDrive(ctx, '/etc/hostname'),
    { message: LOCAL_FILES_DISABLED_MESSAGE },
  );
}));
