import { randomBytes, randomInt } from "crypto";

/** 32-char hex secret token (connector / family links) */
export const generateToken = () => randomBytes(16).toString("hex");

/** Cryptographically random 6-digit OTP */
export const generateOtp = () => String(randomInt(100000, 1000000));
