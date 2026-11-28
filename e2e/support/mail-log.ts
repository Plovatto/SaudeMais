import { readFile } from 'node:fs/promises';

const CONFIRMATION_LINK = /https?:\/\/\S+\/confirmar-email#token=[A-Za-z0-9_-]+/;
const TIMEOUT_MS = 15_000;
const POLL_MS = 250;

interface MailLogLine {
  mail?: { to?: unknown; text?: unknown };
}

function apiLogPath(): string {
  const path = process.env.API_LOG;
  if (!path) throw new Error('Set API_LOG to the API log file to read the e-mails the API writes there');
  return path;
}

function parse(line: string): MailLogLine | null {
  try {
    return JSON.parse(line) as MailLogLine;
  } catch {
    return null;
  }
}

async function readLog(path: string): Promise<string> {
  try {
    return await readFile(path, 'utf8');
  } catch {
    return '';
  }
}

function newestLink(log: string, email: string): string | undefined {
  const mail = log
    .split('\n')
    .reverse()
    .map(parse)
    .find((line) => line?.mail?.to === email)?.mail;
  return typeof mail?.text === 'string' ? mail.text.match(CONFIRMATION_LINK)?.[0] : undefined;
}

export async function confirmationLink(email: string): Promise<string> {
  const path = apiLogPath();
  const deadline = Date.now() + TIMEOUT_MS;
  for (;;) {
    const link = newestLink(await readLog(path), email);
    if (link) return link;
    if (Date.now() > deadline) throw new Error(`No confirmation link for ${email} in ${path}`);
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
}

export async function confirmationToken(email: string): Promise<string> {
  const token = new URLSearchParams(new URL(await confirmationLink(email)).hash.slice(1)).get('token');
  if (!token) throw new Error(`The confirmation link for ${email} has no token`);
  return token;
}
