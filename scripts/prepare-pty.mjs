import { chmod, stat } from 'node:fs/promises';

if (process.platform === 'darwin') {
  const helper = new URL(
    '../node_modules/node-pty/prebuilds/darwin-' + process.arch + '/spawn-helper',
    import.meta.url,
  );
  try {
    const { mode } = await stat(helper);
    await chmod(helper, mode | 0o100);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
