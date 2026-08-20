const express = require("express");

const upload = require("../middleware/uploadMiddleware");

const {
    createAnalysisJob,
    getJobStatus,
    getJobReport
} = require("../controllers/jobController");

const router = express.Router();


/*
 * Create a new asynchronous analysis job
 *
 * POST /api/jobs/upload
 */

router.post(
    "/upload",
    upload.single("logFile"),
    createAnalysisJob
);


/*
 * Check job status
 *
 * GET /api/jobs/:jobId
 */

router.get(
    "/:jobId",
    getJobStatus
);


/*
 * Get completed report
 *
 * GET /api/jobs/:jobId/report
 */

router.get(
    "/:jobId/report",
    getJobReport
);


module.exports = router;