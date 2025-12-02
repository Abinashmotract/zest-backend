const twilio = require('twilio');

const sendSMS = async (to, message) => {
  try {
    const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

    await client.messages.create({
      body: message,
      messagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID,
      to: to.startsWith('+') ? to : `+91${to}`,
    });
    console.log('SMS sent successfully');
  } catch (error) {
    console.error('Error sending SMS:', error.message);
  }
};

module.exports = sendSMS;
