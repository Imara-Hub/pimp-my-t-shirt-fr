// Deletes the browser tests' build folder before each run, so they never start an old build.
import { rmSync } from 'node:fs';

rmSync(process.env.NEXT_DIST_DIR ?? '.next-e2e', { recursive: true, force: true });
