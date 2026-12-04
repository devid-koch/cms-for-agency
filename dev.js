const { spawn } = require('node:child_process');
const path = require('node:path');

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';
const mode = process.argv[2] === 'start' ? 'start' : 'dev';

const services = [
  {
    name: 'backend',
    cwd: path.join(__dirname, 'backend'),
    args: ['run', mode],
    color: '\x1b[36m' // cyan
  },
  {
    name: 'frontend',
    cwd: path.join(__dirname, 'frontend'),
    args: ['run', mode === 'start' ? 'preview' : 'dev'],
    color: '\x1b[35m' // magenta
  }
];

const reset = '\x1b[0m';
const children = [];
let shuttingDown = false;

function prefixLines(stream, label, color, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length > 0) {
        target.write(`${color}[${label}]${reset} ${line}\n`);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`${color}[${label}]${reset} ${buffer}\n`);
    }
  });
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      if (isWin) {
        spawn('taskkill', ['/pid', String(child.pid), '/f', '/t'], { stdio: 'ignore' });
      } else {
        child.kill('SIGTERM');
      }
    }
  }
  setTimeout(() => process.exit(exitCode), 300);
}

for (const svc of services) {
  const child = spawn(npmCmd, svc.args, {
    cwd: svc.cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: isWin
  });

  prefixLines(child.stdout, svc.name, svc.color, process.stdout);
  prefixLines(child.stderr, svc.name, svc.color, process.stderr);

  child.on('exit', (code) => {
    if (!shuttingDown) {
      console.log(`${svc.color}[${svc.name}]${reset} exited with code ${code}`);
      shutdown(code || 0);
    }
  });

  children.push(child);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
