import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

// Compile only the pure production graph. Tests never load native modules or call a server.
const output = mkdtempSync(join(tmpdir(), 'ozic-chat-tests-'));
try {
  const compile = spawnSync(
    process.execPath,
    [
      'node_modules/typescript/bin/tsc',
      '--ignoreConfig',
      '--target',
      'es2022',
      '--module',
      'commonjs',
      '--moduleResolution',
      'node',
      '--ignoreDeprecations',
      '6.0',
      '--strict',
      '--skipLibCheck',
      '--types',
      'node',
      '--rootDir',
      'src',
      '--outDir',
      output,
      'src/features/chat/session.ts',
      'src/lib/errors/clientErrorReporter.ts',
      'src/features/chat/recovery/store.ts',
      'src/features/chat/stream.ts',
      'src/features/chat/content/presetDocument.ts',
      'src/features/chat/content/pastorProfile.ts',
    ],
    { stdio: 'inherit' },
  );
  if (compile.status !== 0) process.exitCode = compile.status || 1;
  else {
    const files = readdirSync('tests')
      .filter((name) => name.endsWith('.test.cjs'))
      .map((name) => join('tests', name));
    const run = spawnSync(process.execPath, ['--test', ...files], {
      stdio: 'inherit',
      env: { ...process.env, OZIC_TEST_BUILD_DIR: output },
    });
    process.exitCode = run.status || 0;
    if (run.error || run.signal) process.exitCode = 1;
  }
} finally {
  rmSync(output, { recursive: true, force: true });
}

if (!process.exitCode) {
  const answerTests = spawnSync(process.execPath, ['tests/answer/run.mjs'], {
    stdio: 'inherit',
  });
  process.exitCode = answerTests.status || 0;
  if (answerTests.error || answerTests.signal) process.exitCode = 1;
}
