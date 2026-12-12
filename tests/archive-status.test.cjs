const {test} = require('node:test');
const {execFileSync} = require('node:child_process');
const path = require('node:path');

test('AGENTS.md matches the indexed papers, topics, solutions and question images', () => {
  execFileSync(process.execPath, ['skills/ju-paper-update/scripts/archive-status.cjs', '--check'], {
    cwd: path.resolve(__dirname, '..')
  });
});
