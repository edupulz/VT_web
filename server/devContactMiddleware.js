import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHAR_PATTERN = /^[+\d\s().-]+$/;

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Read SMTP settings from server/mail-config.php (or environment variables) for local Vite dev.
 */
function loadDevMailConfig(rootDir) {
  const configPath = path.join(rootDir, 'server', 'mail-config.php');
  const parsed = {};

  if (fs.existsSync(configPath)) {
    const content = fs.readFileSync(configPath, 'utf8');
    const regex = /'([a-z_]+)'\s*=>\s*(?:'([^']*)'|(\d+))/g;
    let match;
    while ((match = regex.exec(content)) !== null) {
      parsed[match[1]] = match[2] !== undefined ? match[2] : Number(match[3]);
    }
  }

  return {
    smtpHost: process.env.SMTP_HOST || parsed.smtp_host || '',
    smtpPort: Number(process.env.SMTP_PORT || parsed.smtp_port || 465),
    smtpEncryption: String(
      process.env.SMTP_ENCRYPTION || parsed.smtp_encryption || 'ssl'
    ).toLowerCase(),
    smtpUsername: process.env.SMTP_USERNAME || parsed.smtp_username || '',
    smtpPassword: process.env.SMTP_PASSWORD || parsed.smtp_password || '',
    fromEmail: process.env.SMTP_FROM_EMAIL || parsed.from_email || '',
    fromName: process.env.SMTP_FROM_NAME || parsed.from_name || 'VijayanTech',
    recipientEmail: process.env.CONTACT_RECIPIENT_EMAIL || parsed.recipient_email || '',
    siteUrl: process.env.SITE_URL || parsed.site_url || 'https://vijayantech.com/',
  };
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=UTF-8');
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 32768) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function validatePayload(payload) {
  const honeypot = String(payload.website ?? '').trim();
  if (honeypot) {
    return { blocked: true };
  }

  const name = String(payload.name ?? '').trim();
  const company = String(payload.company ?? '').trim();
  const email = String(payload.email ?? '').trim();
  const phone = String(payload.phone ?? '').trim();
  const service = String(payload.service ?? '').trim();
  const budget = String(payload.budget ?? '').trim();
  const message = String(payload.message ?? '').trim();

  const errors = {};
  if (name.length < 2 || name.length > 100 || /[\r\n]/.test(name)) {
    errors.name = 'Please enter a valid full name (2–100 characters).';
  }
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email) || /[\r\n]/.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  const phoneDigits = phone.replace(/\D+/g, '');
  if (
    !phone ||
    phone.length > 30 ||
    !PHONE_CHAR_PATTERN.test(phone) ||
    phoneDigits.length < 7 ||
    phoneDigits.length > 15
  ) {
    errors.phone = 'Please enter a valid phone number (7–15 digits).';
  }
  if (!service) {
    errors.service = 'Please select a service.';
  }
  if (message.length < 10 || message.length > 5000) {
    errors.message = 'Please enter your message (10–5,000 characters).';
  }

  return {
    blocked: false,
    errors,
    data: { name, company, email, phone, service, budget, message },
  };
}

export function createDevContactMiddleware(rootDir) {
  return async (req, res, next) => {
    const reqPath = (req.url || '').split('?')[0];
    if (reqPath !== '/api/contact.php') {
      next();
      return;
    }

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { success: false, message: 'Method not allowed.' });
      return;
    }

    let payload;
    try {
      payload = await readJsonBody(req);
    } catch (err) {
      const status = err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
      sendJson(res, status, { success: false, message: 'Invalid request payload.' });
      return;
    }

    const validation = validatePayload(payload);
    if (validation.blocked) {
      sendJson(res, 400, { success: false, message: 'Unable to process this submission.' });
      return;
    }
    if (Object.keys(validation.errors).length > 0) {
      sendJson(res, 422, {
        success: false,
        message: 'Please review the highlighted fields and try again.',
        errors: validation.errors,
      });
      return;
    }

    const config = loadDevMailConfig(rootDir);
    if (!config.smtpHost || !config.smtpUsername || !config.smtpPassword || !config.recipientEmail) {
      sendJson(res, 500, {
        success: false,
        message: 'Mail configuration is incomplete in server/mail-config.php.',
      });
      return;
    }

    const { data } = validation;
    const transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpEncryption === 'ssl' || config.smtpPort === 465,
      auth: {
        user: config.smtpUsername,
        pass: config.smtpPassword,
      },
    });

    const safeName = escapeHtml(data.name);
    const safeEmail = escapeHtml(data.email);
    const safePhone = escapeHtml(data.phone);
    const safeService = escapeHtml(data.service);
    const safeMessage = escapeHtml(data.message).replaceAll('\n', '<br />');
    const safeSiteUrl = escapeHtml(config.siteUrl);

    try {
      // 1. Notification email to vijayantech16@gmail.com
      await transporter.sendMail({
        from: `"${config.fromName}" <${config.fromEmail}>`,
        to: config.recipientEmail,
        replyTo: `"${data.name}" <${data.email}>`,
        subject: `New Enquiry (${data.service}) – VijayanTech`,
        text:
          `New enquiry received:\n\n` +
          `Name: ${data.name}\n` +
          `Phone: ${data.phone}\n` +
          `Email: ${data.email}\n` +
          `Service: ${data.service}\n` +
          (data.company ? `Company: ${data.company}\n` : '') +
          (data.budget ? `Budget: ${data.budget}\n` : '') +
          `Message: ${data.message}\n`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #E4E7EC;border-radius:8px;overflow:hidden;">
            <div style="background:#101828;padding:20px 24px;border-bottom:3px solid #2563EB;">
              <h2 style="margin:0;color:#FFFFFF;font-size:18px;">New Customer Enquiry – VijayanTech</h2>
            </div>
            <div style="padding:24px;background:#FFFFFF;color:#101828;font-size:14px;line-height:1.6;">
              <p><strong>Service Interested In:</strong> ${safeService}</p>
              <p><strong>Full Name:</strong> ${safeName}</p>
              <p><strong>Phone Number:</strong> ${safePhone}</p>
              <p><strong>Email Address:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p>
              <p><strong>Details:</strong><br />${safeMessage}</p>
            </div>
          </div>
        `,
      });

      // 2. Greeting / confirmation email to the user
      await transporter.sendMail({
        from: `"${config.fromName}" <${config.fromEmail}>`,
        to: `"${data.name}" <${data.email}>`,
        replyTo: config.recipientEmail,
        subject: 'Thank You for Contacting VijayanTech',
        text:
          `Hello ${data.name},\n\n` +
          `Thank you for contacting VijayanTech! Your enquiry for ${data.service} has been submitted successfully.\n` +
          `Our team will review your request and get in touch with you soon.\n\n` +
          `Best Regards,\nTeam VijayanTech\n${config.siteUrl}\n`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #E4E7EC;border-radius:8px;overflow:hidden;">
            <div style="background:#101828;padding:22px 24px;border-bottom:3px solid #2563EB;">
              <h2 style="margin:0;color:#FFFFFF;font-size:18px;">VIJAYAN<span style="color:#60A5FA;">TECH</span></h2>
            </div>
            <div style="padding:24px;background:#FFFFFF;color:#101828;font-size:14px;line-height:1.65;">
              <p>Hello <strong>${safeName}</strong>,</p>
              <p>Thank you for contacting <strong>VijayanTech</strong>! We have received your enquiry regarding <strong>${safeService}</strong>.</p>
              <p>Our team will review your details and contact you soon.</p>
              <p style="margin-top:20px;">Best Regards,<br /><strong>Team VijayanTech</strong><br /><a href="${safeSiteUrl}" style="color:#2563EB;">${safeSiteUrl}</a></p>
            </div>
          </div>
        `,
      });

      sendJson(res, 200, {
        success: true,
        message: 'Thank you for contacting VijayanTech! Your enquiry has been submitted successfully.',
      });
    } catch (error) {
      console.error('[VijayanTech Dev Contact API] Mail delivery failed:', error);
      sendJson(res, 500, {
        success: false,
        message: 'Unable to send email right now. Please check SMTP credentials or try again later.',
      });
    }
  };
}
