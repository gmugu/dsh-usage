/**
 * Host-only SMTP transport. Kept separate from notify.js so its provider
 * state/message logic can be tested without a mail library or network.
 */
import nodemailer from 'nodemailer';

export const SMTP_SECURITY = Object.freeze(['tls', 'starttls', 'none']);

const ADDRESS_RE = /^[^\s@<>]+@[^\s@<>]+$/;

function nonEmpty(value) {
  return typeof value === 'string' ? value.trim() : String(value ?? '').trim();
}

/** Read the SMTP-related Config fields without exposing the password. */
export function readSmtpConfig(config = {}) {
  const rawPort = config.smtpPort;
  const port = rawPort == null || rawPort === '' ? 465 : Number(rawPort);
  const rawSecurity = nonEmpty(config.smtpSecurity);
  return {
    host: nonEmpty(config.smtpHost),
    port: Number.isFinite(port) ? port : NaN,
    security: (rawSecurity || 'tls').toLowerCase(),
    username: nonEmpty(config.smtpUsername),
    from: nonEmpty(config.smtpFrom),
    to: nonEmpty(config.smtpTo),
  };
}

/** Split the To field into individual addresses. */
export function parseRecipients(value) {
  return String(value ?? '')
    .split(/[,;]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function parseAddress(value) {
  const text = nonEmpty(value);
  if (!text) return null;
  const angle = text.match(/<([^<>]+)>\s*$/);
  const address = (angle ? angle[1] : text).trim();
  return ADDRESS_RE.test(address) ? address : null;
}

export function isValidMailAddress(value) {
  return parseAddress(value) != null;
}

/**
 * Return a human-readable configuration problem, or null when the saved
 * settings can be used. `password` is the resolved credential value, if any.
 */
export function validateSmtpConfig(smtp, password) {
  if (!smtp || !smtp.host) return 'SMTP 主机未配置';
  if (!Number.isInteger(smtp.port) || smtp.port < 1 || smtp.port > 65535) return 'SMTP 端口无效';
  if (!SMTP_SECURITY.includes(smtp.security)) return 'SMTP 加密方式无效';
  if (!smtp.from) return '发件人未配置';
  if (!parseAddress(smtp.from)) return '发件人地址无效';
  const recipients = parseRecipients(smtp.to);
  if (recipients.length === 0) return '收件人未配置';
  if (recipients.some((recipient) => !parseAddress(recipient))) return '收件人地址无效';
  if (!smtp.username && nonEmpty(password)) return 'SMTP 密码已配置，请填写 SMTP 用户名，或清除密码以使用不认证中继';
  if (smtp.username && !nonEmpty(password)) return 'SMTP 用户名已填写，但密码/授权码未配置';
  return null;
}

export function buildTransportOptions(smtp, password) {
  const options = {
    host: smtp.host,
    port: smtp.port,
    secure: smtp.security === 'tls',
    tls: { rejectUnauthorized: true },
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  };
  if (smtp.security === 'starttls') options.requireTLS = true;
  if (smtp.security === 'none') options.ignoreTLS = true;
  if (smtp.username) {
    options.auth = { user: smtp.username, pass: nonEmpty(password) };
  }
  return options;
}

export function sanitizeMailError(error, secrets = []) {
  let message = String(error?.message || error || 'unknown error')
    .replace(/[\r\n]+/g, ' ')
    .trim();
  for (const secret of secrets) {
    const value = nonEmpty(secret);
    if (value) message = message.split(value).join('[redacted]');
  }
  return message.slice(0, 300);
}

/** Send one plain-text message; return the SMTP acceptance counts. */
export async function sendSmtpMail({ smtp, password, subject, text, createTransport = nodemailer.createTransport }) {
  const problem = validateSmtpConfig(smtp, password);
  if (problem) throw new Error(problem);
  const transporter = createTransport(buildTransportOptions(smtp, password));
  try {
    const info = await transporter.sendMail({
      from: smtp.from,
      to: parseRecipients(smtp.to),
      subject,
      text,
    });
    return {
      accepted: Array.isArray(info?.accepted) ? info.accepted.length : 0,
      rejected: Array.isArray(info?.rejected) ? info.rejected.length : 0,
      messageId: typeof info?.messageId === 'string' ? info.messageId : null,
    };
  } finally {
    if (typeof transporter?.close === 'function') transporter.close();
  }
}
