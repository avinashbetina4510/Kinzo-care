// KinZo Care — WhatsApp sender via Twilio
// No-ops gracefully if env vars are not set (logs to console instead).
// Env vars are read per-call so changes take effect without restart.

async function send(to: string, body: string) {
  const sid   = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from  = process.env.TWILIO_WHATSAPP_FROM ?? "whatsapp:+14155238886";
  const base  = process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? "http://localhost:3000";

  const phone = to.replace(/\D/g, "");
  if (phone.length < 10) {
    console.error(`[whatsapp] invalid phone number: "${to}" — skipping`);
    return;
  }

  if (!sid || !token) {
    console.log(`[whatsapp no-op] to=whatsapp:+${phone}\n${body}`);
    return;
  }

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    {
      method:  "POST",
      headers: {
        Authorization:  `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        From: from,
        To:   `whatsapp:+${phone}`,
        Body: body,
      }).toString(),
    }
  );

  if (!res.ok) {
    const err = await res.text();
    console.error("[whatsapp] send failed:", err);
  }
}

// Re-export base URL for use in messages (resolved at call time, not module load)
function appUrl() {
  return process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? "http://localhost:3000";
}

export async function sendOtpToCustomer(
  phone: string, name: string, ref: string, otp: string
) {
  await send(
    phone,
    `Hi ${name},\n\nYour KinZo Care visit *${ref}* is confirmed!\n\nYour OTP is: *${otp}*\n\nShare this with your connector when they arrive to start the visit.`
  );
}

export async function sendConnectorLink(
  phone: string, name: string, hospital: string, time: string,
  ref: string, token: string
) {
  await send(
    phone,
    `Hi ${name},\n\nYou have a KinZo Care visit assigned:\n\n*${ref}* — ${hospital} at ${time}\n\nYour visit link:\n${appUrl()}/track/${ref}?verify=${token}\n\nOpen this link when you are with the patient.`
  );
}

export async function sendTrackingLink(
  phone: string, name: string, connectorName: string, familyToken: string
) {
  await send(
    phone,
    `Hi ${name},\n\nThe visit has started. *${connectorName}* is accompanying the patient.\n\nTrack live:\n${appUrl()}/family/${familyToken}\n\nThis link updates every 30 seconds.`
  );
}

export async function sendEmergencyAlert(phone: string, message: string) {
  await send(phone, message);
}

export async function sendVisitComplete(phone: string, name: string, familyToken?: string) {
  const feedback = familyToken
    ? `\n\nHow was the visit? Share your feedback:\n${appUrl()}/family/${familyToken}`
    : "";
  await send(
    phone,
    `Hi ${name},\n\nYour KinZo Care visit is complete. The patient is safely home.\n\nThank you for trusting us.${feedback}`
  );
}
