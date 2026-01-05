const twilio = require("twilio");
const { getSecret } = require("../config/secrets");

const sendSMS = async (to, message) => {
  try {
    const TWILIO_ACCOUNT_SID = await getSecret("TWILIO_ACCOUNT_SID");
    const TWILIO_AUTH_TOKEN = await getSecret("TWILIO_AUTH_TOKEN");
    const TWILIO_MESSAGING_SERVICE_SID = await getSecret("TWILIO_MESSAGING_SERVICE_SID");

    const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

    await client.messages.create({
      body: message,
      messagingServiceSid: TWILIO_MESSAGING_SERVICE_SID,
      to: to.startsWith("+") ? to : `+91${to}`,
    });

    console.log("SMS sent successfully");
  } catch (error) {
    console.error("Error sending SMS:", error.message);
  }
};

module.exports = sendSMS;
