const express = require("express");

const upload = require("../middleware/uploadMiddleware");

const {
    createAnalysisJob,
    getJobStatus,
    getJobReport,
    getDemoReport
} = require("../controllers/jobController");

const router = express.Router();

router.post(
    "/upload",
    upload.single("logFile"),
    createAnalysisJob
);

/*
 * Load demo analysis
 *
 * GET /api/jobs/demo
 */

router.get(
    "/demo",
    getDemoReport
);

router.get(
    "/:jobId",
    getJobStatus
);

router.get(
    "/:jobId/report",
    getJobReport
);

module.exports = router;