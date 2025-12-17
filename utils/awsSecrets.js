const { SecretsManagerClient, GetSecretValueCommand } = require("@aws-sdk/client-secrets-manager");

const getSecrets = async () => {
  const client = new SecretsManagerClient({
    region: "eu-north-1"
  });

  try {
    const data = await client.send(
      new GetSecretValueCommand({
        SecretId: "zest-secrets"
      })
    );

    const secret =
      data.SecretString ||
      Buffer.from(data.SecretBinary, "base64").toString("ascii");

    return JSON.parse(secret);

  } catch (error) {
    console.error("❌ AWS Secret Load Error:", error);
    throw error;
  }
};

module.exports = { getSecrets };
