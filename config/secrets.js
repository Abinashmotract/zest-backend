const { SecretsManagerClient, GetSecretValueCommand } = require("@aws-sdk/client-secrets-manager");

let cachedSecrets = null;

const loadSecrets = async () => {
  if (cachedSecrets) {
    console.log("[Secrets] Using cached secrets");
    return cachedSecrets;
  }

  console.log("Fetching secrets from AWS Secrets Manager...");

  const client = new SecretsManagerClient({ region: "eu-north-1" });
  const command = new GetSecretValueCommand({ SecretId: "zest-secrets" });

  const data = await client.send(command);

  const secretString =
    data.SecretString ||
    Buffer.from(data.SecretBinary, "base64").toString("ascii");

  cachedSecrets = JSON.parse(secretString);

  console.log("[Secrets] Secrets loaded and cached successfully");

  return cachedSecrets;
};

const getSecret = (key) => {
  if (!cachedSecrets) {
    console.error("[Secrets] getSecret called before loadSecrets()");
    throw new Error("Secrets not loaded yet");
  }


  return cachedSecrets[key];
};

module.exports = { loadSecrets, getSecret };
