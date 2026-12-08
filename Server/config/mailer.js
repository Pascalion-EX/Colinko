import nodemailer from "nodemailer";

let transporter;

function getTransporter() {
  if (transporter) {
    return transporter;
  }

  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.replace(/\s/g, "");

  if (!user || !pass) {
    throw new Error("SMTP_USER and SMTP_PASS are required. Use a Google App Password for SMTP_PASS.");
  }

  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const defaultPort = process.env.SMTP_ENCRYPTION?.trim().toLowerCase() === "ssl" ? 465 : 587;
  const port = Number(process.env.SMTP_PORT?.trim() || defaultPort);

  if (port !== 465 && port !== 587) {
    throw new Error("SMTP_PORT must be 465 for implicit TLS or 587 for STARTTLS.");
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  }, {
    from: process.env.SMTP_FROM?.trim() || user,
  });

  return transporter;
}

export async function sendMail({ to, subject, text, html }) {
  return getTransporter().sendMail({ to, subject, text, html });
}

export async function verifyMailer() {
  return getTransporter().verify();
}
