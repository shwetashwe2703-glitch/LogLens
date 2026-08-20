const fs = require("fs");

const { parseLogFile } = require("../parser/logParser");
const { detectThreats } = require("../detector/threatDetector");
const {
    createBruteForceTracker
} = require("../detector/bruteForceDetector");
const { lookupIPs } = require("../geoip/geoipService");


async function uploadLog(req, res) {

    let filePath = null;

    try {

        /*
         * Check uploaded file
         */

        if (!req.file) {

            return res.status(400).json({
                success: false,
                message: "Please upload a .log file."
            });

        }

        filePath = req.file.path;

        console.log(
            `Processing: ${req.file.originalname}`
        );


        /*
         * Brute-force tracker
         */

        const bruteForceTracker =
            createBruteForceTracker();


        /*
         * Aggregated analysis
         *
         * We do NOT store every log line.
         */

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
         * Stream and parse the log file
         */

        const parserResult = await parseLogFile(

            filePath,

            async (log) => {

                /*
                 * Record failed login
                 * attempts for brute-force detection.
                 */

                bruteForceTracker.record(log);


                /*
                 * Run signature detection
                 */

                const detected =
                    detectThreats(log);


                /*
                 * Ignore normal log entries.
                 */

                if (!detected.isAttack) {

                    return;

                }


                /*
                 * Process detected attacks
                 */

                for (const attack of detected.attacks) {

                    analysis.totalAttacks++;


                    /*
                     * Severity aggregation
                     */

                    if (attack.severity === "high") {

                        analysis.highSeverity++;

                    }

                    else if (attack.severity === "medium") {

                        analysis.mediumSeverity++;

                    }

                    else {

                        analysis.lowSeverity++;

                    }


                    /*
                     * Attack type aggregation
                     */

                    analysis.attackTypes[attack.type] =
                        (analysis.attackTypes[attack.type] || 0) + 1;


                    /*
                     * Attacker IP aggregation
                     */

                    analysis.attackers[log.ip] =
                        (analysis.attackers[log.ip] || 0) + 1;


                    /*
                     * Timeline aggregation
                     *
                     * Groups attacks by hour.
                     */

                    const hour =
                        log.timestamp.substring(0, 14);


                    analysis.attacksByHour[hour] =
                        (analysis.attacksByHour[hour] || 0) + 1;

                }

            }

        );


        /*
         * Process brute-force attacks
         */

        const bruteForceAttacks =
            bruteForceTracker.getResults();


        for (const attack of bruteForceAttacks) {

            analysis.totalAttacks++;

            analysis.highSeverity++;


            /*
             * Attack type
             */

            analysis.attackTypes[attack.type] =
                (analysis.attackTypes[attack.type] || 0) + 1;


            /*
             * Attacker IP
             */

            analysis.attackers[attack.ip] =
                (analysis.attackers[attack.ip] || 0) + 1;

        }


        /*
         * Find top attackers
         */

        const topAttackers = Object.entries(
            analysis.attackers
        )

            .map(([ip, attacks]) => ({

                ip,
                attacks

            }))

            .sort(
                (a, b) => b.attacks - a.attacks
            )

            .slice(0, 10);


        /*
         * GeoIP lookup
         *
         * Convert attacker IP addresses
         * into geographic information.
         */

        const attackerLocations =
            lookupIPs(
                topAttackers.map(
                    attacker => attacker.ip
                )
            );


        /*
         * Delete temporary uploaded file
         */

        fs.unlink(
            filePath,
            (error) => {

                if (error) {

                    console.error(
                        "Could not delete temporary file:",
                        error.message
                    );

                }

            }
        );


        /*
         * Send final report
         */

        res.status(200).json({

            success: true,

            message:
                "Log file analyzed successfully.",


            /*
             * Parser statistics
             */

            parser: {

                totalLines:
                    parserResult.totalLines,

                parsedLines:
                    parserResult.parsedLines,

                invalidLines:
                    parserResult.invalidLines

            },


            /*
             * Security analysis
             */

            analysis: {

                totalAttacks:
                    analysis.totalAttacks,

                highSeverity:
                    analysis.highSeverity,

                mediumSeverity:
                    analysis.mediumSeverity,

                lowSeverity:
                    analysis.lowSeverity,


                /*
                 * Attack categories
                 */

                attackTypes:
                    analysis.attackTypes,


                /*
                 * Most malicious IPs
                 */

                topAttackers:
                    topAttackers,


                /*
                 * GeoIP information
                 */

                attackerLocations:
                    attackerLocations,


                /*
                 * Attacks over time
                 */

                attacksByHour:
                    analysis.attacksByHour

            }

        });

    }


    catch (error) {

        /*
         * Clean up uploaded file
         * if an error occurs.
         */

        if (filePath) {

            fs.unlink(
                filePath,
                () => {}
            );

        }


        console.error(
            "Analysis error:",
            error
        );


        res.status(500).json({

            success: false,

            message:
                "Failed to analyze log file.",

            error:
                error.message

        });

    }

}


module.exports = {

    uploadLog

};