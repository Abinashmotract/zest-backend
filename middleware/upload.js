const multer = require("multer");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { SecretsManagerClient, GetSecretValueCommand } = require("@aws-sdk/client-secrets-manager");

let AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, S3_BUCKET;

(async () => {
  try {
    const client = new SecretsManagerClient({ region: "us-east-1" });
    const command = new GetSecretValueCommand({ SecretId: "zest-secrets" });
    const secretData = await client.send(command);

    const secrets = JSON.parse(secretData.SecretString);

    AWS_ACCESS_KEY_ID = secrets.AWS_ACCESS_KEY_ID;
    AWS_SECRET_ACCESS_KEY = secrets.AWS_SECRET_ACCESS_KEY;
    AWS_REGION = secrets.AWS_REGION || "us-east-1";
    S3_BUCKET = secrets.S3_BUCKET || "invoice-bucket-rtyu";

    console.log("AWS Secrets Loaded for Upload");
  } catch (error) {
    console.error("Failed to load AWS secrets:", error.message);
  }
})();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, 
});

const uploadToS3 = async (req, res, next) => {
  try {
    if (!req.file) return next();

    const s3 = new S3Client({
      region: AWS_REGION,
      credentials: {
        accessKeyId: AWS_ACCESS_KEY_ID,
        secretAccessKey: AWS_SECRET_ACCESS_KEY,
      },
    });

    const Key = `uploads/${Date.now()}-${req.file.originalname}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      })
    );

    req.fileUrl = `https://${S3_BUCKET}.s3.${AWS_REGION}.amazonaws.com/${Key}`;

    next();
  } catch (error) {
    console.error("S3 Upload Error:", error);
    res.status(500).json({ message: "Error uploading file", error });
  }
};

module.exports = {
  upload,
  uploadToS3,
};
