import { execFileSync } from 'node:child_process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function getGitCommit() {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim() || 'local';
  } catch {
    return 'local';
  }
}

const buildMetadata = {
  version: '1.0.0',
  gitCommit: process.env.VITE_GIT_COMMIT || getGitCommit(),
  buildTime: process.env.VITE_BUILD_DATE || new Date().toISOString()
};

export default defineConfig({
  plugins: [react()],
  define: {
    __INFRAUI_BUILD__: JSON.stringify(buildMetadata)
  },
  server: {
    host: true,
    port: 3000
  },
  preview: {
    host: true,
    port: 3000
  },
  test: {
    globals: true,
    environment: 'jsdom',
    exclude: ['tests/ui/**', 'server/**', 'node_modules/**']
  }
});
