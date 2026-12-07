#!/usr/bin/env node
// Chạy mọi tests/*.test.js. Tự liệt kê file để chạy được trên mọi bản Node ≥ 18, cả Windows (không cần glob).
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const thuMuc = join(dirname(fileURLToPath(import.meta.url)), '..', 'tests');
const files = readdirSync(thuMuc).filter((f) => f.endsWith('.test.js')).sort().map((f) => join(thuMuc, f));
const kq = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
process.exit(kq.status ?? 1);
