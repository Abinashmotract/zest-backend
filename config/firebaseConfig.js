const {
  SecretsManagerClient,
  GetSecretValueCommand,
} = require("@aws-sdk/client-secrets-manager");

const admin = require("firebase-admin");

const secretsManagerClient = new SecretsManagerClient({
  region: "eu-north-1",
});

const getSecret = async (secretName) => {
  const command = new GetSecretValueCommand({ SecretId: secretName });
  const data = await secretsManagerClient.send(command);
  if (!data.SecretString) throw new Error("Secret not found: " + secretName);
  return JSON.parse(data.SecretString);
};

let userApp;
let employeeApp;

const initializeFirebase = async () => {
  const userServiceAccount = await getSecret("zest-firebase");
  userApp = admin.initializeApp(
    {
      credential: admin.credential.cert(userServiceAccount),
    },
    "USER_APP"
  );

  const employeeServiceAccount = await getSecret("zest-employee-firebase");
  employeeApp = admin.initializeApp(
    {
      credential: admin.credential.cert(employeeServiceAccount),
    },
    "EMPLOYEE_APP"
  );

  console.log("Both Firebase Apps Initialized");
};

initializeFirebase().catch((err) => {
  console.error("Firebase initialization failed", err);
});

module.exports = {
  userMessaging: () => userApp.messaging(),
  employeeMessaging: () => employeeApp.messaging(),
};
