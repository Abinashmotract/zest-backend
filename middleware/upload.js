const multer = require("multer");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { getSecret } = require("../config/secrets");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, 
});

const s3 = new S3Client({
  region: getSecret("AWS_REGION") || "eu-north-1",
  credentials: {
    accessKeyId: getSecret("AWS_ACCESS_KEY_ID"),
    secretAccessKey: getSecret("AWS_SECRET_ACCESS_KEY"),
  },
});

const S3_BUCKET = getSecret("AWS_S3_BUCKET_NAME");

const uploadToS3 = async (req, res, next) => {
  try {
    if (!req.file) return next();

    const key = `uploads/${Date.now()}-${req.file.originalname}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      })
    );

    req.fileUrl = `https://${S3_BUCKET}.s3.${getSecret("AWS_REGION") || "eu-north-1"}.amazonaws.com/${key}`;

    next();
  } catch (error) {
    console.error("❌ S3 Upload Error:", error);
    return res.status(500).json({
      success: false,
      message: "Error uploading file",
    });
  }
};

module.exports = {
  upload,
  uploadToS3,
};
