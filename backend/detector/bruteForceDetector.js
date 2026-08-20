const BRUTE_FORCE_THRESHOLD = 5;

function createBruteForceTracker() {

    const failedAttempts = {};

    function record(log) {

        if (log.status !== 401) {
            return;
        }

        failedAttempts[log.ip] =
            (failedAttempts[log.ip] || 0) + 1;
    }

    function getResults() {

        const attacks = [];

        for (const [ip, count] of Object.entries(failedAttempts)) {

            if (count >= BRUTE_FORCE_THRESHOLD) {

                attacks.push({

                    ip,

                    type: "brute_force",

                    severity: "high",

                    failedAttempts: count
                });
            }
        }

        return attacks;
    }

    return {
        record,
        getResults
    };
}

module.exports = {
    createBruteForceTracker,
    BRUTE_FORCE_THRESHOLD
};