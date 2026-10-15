import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

// Dedicated P3 runner: leaves the shared runner/config/dependency graph unchanged.
const output = mkdtempSync(join(tmpdir(), 'ozic-answer-tests-'));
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
      '--jsx',
      'react-jsx',
      '--esModuleInterop',
      '--strict',
      '--skipLibCheck',
      '--types',
      'node,react',
      '--rootDir',
      'src',
      '--outDir',
      output,
      'src/features/answer/index.ts',
      'src/features/chat/protocol.ts',
    ],
    { stdio: 'inherit' },
  );
  if (compile.status !== 0) process.exitCode = compile.status || 1;
  else {
    const files = readdirSync('tests/answer')
      .filter((name) => name.endsWith('.test.cjs'))
      .map((name) => join('tests/answer', name));
    const run = spawnSync(process.execPath, ['--test', ...files], {
      stdio: 'inherit',
      env: {
        ...process.env,
        OZIC_ANSWER_TEST_BUILD_DIR: output,
        NODE_PATH: [resolve('node_modules'), process.env.NODE_PATH]
          .filter(Boolean)
          .join(delimiter),
      },
    });
    process.exitCode = run.status || 0;
    if (run.error || run.signal) process.exitCode = 1;
  }
} finally {
  rmSync(output, { recursive: true, force: true });
}
