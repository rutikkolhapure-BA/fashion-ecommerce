const nodemailer = require('nodemailer');
const OTP = require('../models/OTP');

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const getOTPExpiry = () => {
  const minutes = parseInt(process.env.OTP_EXPIRES_IN_MINUTES || '10');
  return new Date(Date.now() + minutes * 60 * 1000);
};

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

const sendEmailOTP = async (email, otp) => {
  const transporter = createTransporter();
  const minutes = process.env.OTP_EXPIRES_IN_MINUTES || '10';

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'Your Fashion Store Login OTP',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #111827;">Fashion Store</h2>
        <p style="color: #374151;">Your one-time password for login is:</p>
        <div style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #6366f1; margin: 24px 0;">${otp}</div>
        <p style="color: #6b7280; font-size: 14px;">This OTP is valid for <strong>${minutes} minutes</strong>. Do not share it with anyone.</p>
        <p style="color: #6b7280; font-size: 12px; margin-top: 24px;">If you did not request this, please ignore this email.</p>
      </div>
    `,
  });
};

const sendSMSOTP = async (mobile, otp) => {
  // Twilio integration — only initialised when credentials are present
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER } = process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
    throw new Error('SMS service not configured. Please set Twilio credentials in .env');
  }

  const twilio = require('twilio')(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
  const minutes = process.env.OTP_EXPIRES_IN_MINUTES || '10';

  await twilio.messages.create({
    body: `Your Fashion Store OTP is: ${otp}. Valid for ${minutes} minutes. Do not share.`,
    from: TWILIO_PHONE_NUMBER,
    to: mobile,
  });
};

/**
 * Generate, persist, and dispatch an OTP.
 * @param {string} identifier - email or mobile
 * @param {'email'|'mobile'} type
 */
const sendOTP = async (identifier, type) => {
  // Invalidate any existing unused OTP for this identifier
  await OTP.deleteMany({ identifier, identifierType: type });

  const otp = generateOTP();

  await OTP.create({
    identifier,
    identifierType: type,
    otp,
    expiresAt: getOTPExpiry(),
  });

  if (type === 'email') {
    await sendEmailOTP(identifier, otp);
  } else {
    await sendSMSOTP(identifier, otp);
  }

  return otp; // returned for dev/test logging; don't expose in production responses
};

/**
 * Verify OTP. Returns true on success; throws on failure.
 */
const verifyOTP = async (identifier, type, candidateOtp) => {
  const record = await OTP.findOne({
    identifier,
    identifierType: type,
    isUsed: false,
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    throw new Error('OTP expired or not found. Please request a new one.');
  }

  record.attempts += 1;

  if (record.attempts > 5) {
    await record.deleteOne();
    throw new Error('Too many failed attempts. Please request a new OTP.');
  }

  if (record.otp !== candidateOtp) {
    await record.save();
    throw new Error('Invalid OTP.');
  }

  await record.deleteOne();
  return true;
};

module.exports = { sendOTP, verifyOTP };
