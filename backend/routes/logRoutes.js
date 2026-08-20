const express = require("express");

const upload = require("../middleware/uploadMiddleware");
const { uploadLog } = require("../controllers/logController");

const router = express.Router();

router.post(
    "/upload",
    upload.single("logFile"),
    uploadLog
);

module.exports = router;