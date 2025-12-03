const twilio = require('twilio');
const { getSecrets } = require("../utils/awsSecrets");

let JWT_SECRET, JWT_REFRESH_SECRET, EMAIL_USER, EMAIL_PASS;

(async () => {
  try {
    const secrets = await getSecrets();

    JWT_SECRET = secrets.JWT_SECRET;
    JWT_REFRESH_SECRET = secrets.JWT_REFRESH_SECRET;
    EMAIL_USER = secrets.EMAIL_USER;
    EMAIL_PASS = secrets.EMAIL_PASS;
    TWILIO_ACCOUNT_SID = secrets.TWILIO_ACCOUNT_SID;
    TWILIO_AUTH_TOKEN = secrets.TWILIO_AUTH_TOKEN;
    TWILIO_MESSAGING_SERVICE_SID = secrets.TWILIO_MESSAGING_SERVICE_SID;
  } catch (err) {
  }
})();


const sendSMS = async (to, message) => {
  try {
    const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

    await client.messages.create({
      body: message,
      messagingServiceSid: TWILIO_MESSAGING_SERVICE_SID,
      to: to.startsWith('+') ? to : `+91${to}`,
    });
    console.log('SMS sent successfully');
  } catch (error) {
    console.error('Error sending SMS:', error.message);
  }
};

module.exports = sendSMS;
