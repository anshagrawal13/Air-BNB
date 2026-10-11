const fs = require("fs");
const os = require("os");
const path = require("path");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");

cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.CLOUD_API_KEY,
    api_secret: process.env.CLOUD_API_SECRET,
});

let storage;

if (process.env.NODE_ENV === "test") {
    // Automated tests must not call the real Cloudinary service, so uploads go to a
    // temporary folder instead. This branch only runs when NODE_ENV=test.
    storage = multer.diskStorage({
        destination: os.tmpdir(),
        filename: (req, file, cb) => cb(null, `test-upload-${Date.now()}-${path.basename(file.originalname)}`),
    });
} else {
    storage = new CloudinaryStorage({
        cloudinary: cloudinary,
        params: {
            folder: "wanderlust_DEV",
            allowedFormats: ["png", "jpg", "jpeg"],
        },
    });
}

// Only accept real images, and keep each file under 5 MB.
const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (/^image\/(png|jpe?g)$/.test(file.mimetype)) return cb(null, true);
        cb(Object.assign(new Error("Only PNG and JPG images are allowed"), { statusCode: 400 }));
    },
});

// If a request is rejected after its images were already uploaded, remove them again
// so we don't leave unused files behind. Failure to clean up never breaks the response.
async function discardUploads(files) {
    const all = Object.values(files || {}).flat();
    for (const file of all) {
        try {
            if (process.env.NODE_ENV === "test") fs.unlinkSync(file.path);
            else await cloudinary.uploader.destroy(file.filename);
        } catch (e) {
            // ignore
        }
    }
}

module.exports = { cloudinary, storage, upload, discardUploads };
