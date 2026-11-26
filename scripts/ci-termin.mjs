#!/usr/bin/env node
// Brücke zwischen dem Workflow „Termin ändern“ und scripts/termine.mjs:
// liest die Eingaben aus Umgebungsvariablen und ruft das Werkzeug mit festen
// Argumenten auf (keine Shell, also keine Befehle in Eingaben).

import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const env = (name) => (process.env[name] || '').trim();
const command = env('BEFEHL');
if (!['add', 'move', 'cancel', 'set', 'remove'].includes(command)) {
  console.error('BEFEHL muss add, move, cancel, set oder remove sein.');
  process.exit(1);
}
const args = [command];
if (command !== 'add') {
  if (!env('ID')) {
    console.error('Für diesen Befehl wird die Kennung (id) des Termins gebraucht.');
    process.exit(1);
  }
  args.push(env('ID'));
}
const FLAGS = { DATUM: 'date', UHRZEIT: 'time', TITEL: 'title', UNTERTITEL: 'sub', ORT: 'place', ADRESSE: 'address', LINK: 'link', HINWEIS: 'note' };
for (const [name, flag] of Object.entries(FLAGS)) if (env(name)) args.push(`--${flag}`, env(name));

const tool = join(dirname(fileURLToPath(import.meta.url)), 'termine.mjs');
try {
  execFileSync(process.execPath, [tool, ...args], { stdio: 'inherit' });
  execFileSync(process.execPath, [tool, 'check'], { stdio: 'inherit' });
} catch {
  process.exit(1);
}
