const fs = require("fs");
const path = require("path");

const { createJob, getJob, updateJob } = require("../jobs/jobStore");
const { parseLogFile } = require("../parser/logParser");
const { detectThreats } = require("../detector/threatDetector");
const {
    createBruteForceTracker
} = require("../detector/bruteForceDetector");
const { lookupIPs } = require("../geoip/geoipService");


/*
 * Analyze uploaded log file.
 *
 * This is the same streaming analysis logic
 * used by the normal upload endpoint.
 */

async function processLogFile(filePath) {

    const bruteForceTracker =
        createBruteForceTracker();


    const analysis = {

        totalAttacks: 0,

        highSeverity: 0,
        mediumSeverity: 0,
        lowSeverity: 0,

        attackTypes: {},

        attackers: {},

        attacksByHour: {}

    };


    /*
     * Stream the log file line-by-line.
     */

    const parserResult = await parseLogFile(

        filePath,

        async (log) => {

            bruteForceTracker.record(log);

            const detected =
                detectThreats(log);


            if (!detected.isAttack) {
                return;
            }


            for (const attack of detected.attacks) {

                analysis.totalAttacks++;


                if (attack.severity === "high") {

                    analysis.highSeverity++;

                }

                else if (attack.severity === "medium") {

                    analysis.mediumSeverity++;

                }

                else {

                    analysis.lowSeverity++;

                }


                analysis.attackTypes[attack.type] =
                    (analysis.attackTypes[attack.type] || 0) + 1;


                analysis.attackers[log.ip] =
                    (analysis.attackers[log.ip] || 0) + 1;


                const hour =
                    log.timestamp.substring(0, 14);


                analysis.attacksByHour[hour] =
                    (analysis.attacksByHour[hour] || 0) + 1;

            }

        }

    );


    /*
     * Brute-force detection
     */

    const bruteForceAttacks =
        bruteForceTracker.getResults();


    for (const attack of bruteForceAttacks) {

        analysis.totalAttacks++;

        analysis.highSeverity++;


        analysis.attackTypes[attack.type] =
            (analysis.attackTypes[attack.type] || 0) + 1;


        analysis.attackers[attack.ip] =
            (analysis.attackers[attack.ip] || 0) + 1;

    }


    /*
     * Top attackers
     */

    const topAttackers =
        Object.entries(analysis.attackers)

            .map(([ip, attacks]) => ({
                ip,
                attacks
            }))

            .sort(
                (a, b) => b.attacks - a.attacks
            )

            .slice(0, 10);


    /*
     * GeoIP
     */

    const attackerLocations =
        lookupIPs(
            topAttackers.map(
                attacker => attacker.ip
            )
        );


    /*
     * Final report
     */

    return {

        parser: {

            totalLines:
                parserResult.totalLines,

            parsedLines:
                parserResult.parsedLines,

            invalidLines:
                parserResult.invalidLines

        },

        analysis: {

            totalAttacks:
                analysis.totalAttacks,

            highSeverity:
                analysis.highSeverity,

            mediumSeverity:
                analysis.mediumSeverity,

            lowSeverity:
                analysis.lowSeverity,

            attackTypes:
                analysis.attackTypes,

            topAttackers,

            attackerLocations,

            attacksByHour:
                analysis.attacksByHour

        }

    };

}


/*
 * POST /api/jobs/upload
 *
 * Upload file and immediately return Job ID.
 */

async function createAnalysisJob(req, res) {

    let filePath = null;

    try {

        if (!req.file) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload a .log file."

            });

        }


        filePath = req.file.path;


        const job =
            createJob();


        /*
         * Return Job ID immediately.
         */

        res.status(202).json({

            success: true,

            message:
                "Log analysis job created.",

            jobId:
                job.jobId,

            status:
                job.status

        });


        /*
         * Process asynchronously.
         */

        setImmediate(async () => {

            try {

                console.log(
                    `Processing job ${job.jobId}`
                );


                const report =
                    await processLogFile(
                        filePath
                    );


                updateJob(
                    job.jobId,
                    {

                        status: "completed",

                        completedAt:
                            new Date().toISOString(),

                        report

                    }
                );


                console.log(
                    `Job ${job.jobId} completed`
                );

            }

            catch (error) {

                console.error(
                    `Job ${job.jobId} failed:`,
                    error
                );


                updateJob(
                    job.jobId,
                    {

                        status: "failed",

                        completedAt:
                            new Date().toISOString(),

                        error:
                            error.message

                    }
                );

            }

            finally {

                /*
                 * Delete temporary file.
                 */

                if (filePath) {

                    fs.unlink(
                        filePath,
                        () => {}
                    );

                }

            }

        });

    }

    catch (error) {

        if (filePath) {

            fs.unlink(
                filePath,
                () => {}
            );

        }


        res.status(500).json({

            success: false,

            message:
                "Could not create analysis job.",

            error:
                error.message

        });

    }

}


/*
 * GET /api/jobs/:jobId
 *
 * Check job status.
 */

function getJobStatus(req, res) {

    const job =
        getJob(req.params.jobId);


    if (!job) {

        return res.status(404).json({

            success: false,

            message:
                "Job not found."

        });

    }


    res.status(200).json({

        success: true,

        jobId:
            job.jobId,

        status:
            job.status,

        createdAt:
            job.createdAt,

        completedAt:
            job.completedAt,

        error:
            job.error

    });

}


/*
 * GET /api/jobs/:jobId/report
 *
 * Get completed analysis report.
 */

function getJobReport(req, res) {

    const job =
        getJob(req.params.jobId);


    if (!job) {

        return res.status(404).json({

            success: false,

            message:
                "Job not found."

        });

    }


    if (job.status === "processing") {

        return res.status(202).json({

            success: false,

            message:
                "Analysis is still processing.",

            jobId:
                job.jobId,

            status:
                job.status

        });

    }


    if (job.status === "failed") {

        return res.status(500).json({

            success: false,

            message:
                "Analysis failed.",

            jobId:
                job.jobId,

            error:
                job.error

        });

    }


    res.status(200).json({

        success: true,

        jobId:
            job.jobId,

        status:
            job.status,

        report:
            job.report

    });

}

async function getDemoReport(req, res) {
    try {
        const filePath = path.join(
            __dirname,
            "../../sample-logs/demo.log"
        );

        const report = await processLogFile(filePath);

        res.json({
            success: true,
            report
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
}


module.exports = {
    createAnalysisJob,
    getJobStatus,
    getJobReport,
    getDemoReport
};