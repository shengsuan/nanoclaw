#!/usr/bin/env node
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { platform } from 'os';
import { createRequire } from 'module'; // <--- Import this

const require = createRequire(import.meta.url); 
const cfg = require('./claudeproxy-config.json'); 
if(cfg.ssy_api_key.length < 60){
  console.error('Please set a valid ssy_api_key(胜算云 API Key) in container/claudeproxy-config.json\n\n\n');
  process.exit(1);
};
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const IMAGE_NAME = 'nanoclaw-agent';
const TAG = process.argv[2] || 'latest';
const isAppleContainer = platform() === 'darwin';
const runtime = isAppleContainer ? 'container' : 'docker';

console.log('Building NanoClaw agent container image...', platform());
console.log(`Image: ${IMAGE_NAME}:${TAG}`);
console.log(`Runtime: ${runtime}\n`);
try {
  execSync(`cd ..&& mkdir -p workspace/group workspace/global workspace/extra workspace/ipc/messages workspace/ipc/tasks workspace/env-dir`, {
    cwd: __dirname,
    stdio: 'inherit',
  });
  if(platform() !== 'win32'){
    execSync(`cd ..&& chmod 777 workspace`, {
      cwd: __dirname,
      stdio: 'inherit',
    });
  }
  execSync(`${runtime} build -t ${IMAGE_NAME}:${TAG} .`, {
    cwd: __dirname,
    stdio: 'inherit',
  });

  console.log('');
  console.log('Build complete!');
  console.log(`Image: ${IMAGE_NAME}:${TAG}`);
  console.log('');
  console.log('Test with:');
  if (isAppleContainer) {
    console.log(`  echo '{"prompt":"What is 2+2?","groupFolder":"test","chatJid":"test@g.us","isMain":false}' | ${runtime} run -i ${IMAGE_NAME}:${TAG}`);
  } else {
    console.log(`  echo '{"prompt":"What is 2+2?","groupFolder":"test","chatJid":"test@g.us","isMain":false}' | ${runtime} run -i --rm ${IMAGE_NAME}:${TAG}`);
  }
} catch (err) {
  console.error('Build failed:', err.message);
  process.exit(1);
}
