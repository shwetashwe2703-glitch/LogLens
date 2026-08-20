const signatures = require("../signatures/attackSignatures.json");

function detectSignatureAttacks(log) {

    const searchableText =
        `${log.method} ${log.path} ${log.userAgent}`;

    const attacks = [];

    for (const signature of signatures) {

        for (const pattern of signature.patterns) {

            const regex = new RegExp(pattern, "i");

            if (regex.test(searchableText)) {

                attacks.push({
                    type: signature.type,
                    severity: signature.severity,
                    pattern
                });

                break;
            }
        }
    }

    return attacks;
}


function detectThreats(log) {

    const attacks = detectSignatureAttacks(log);

    return {
        ...log,

        attacks,

        isAttack: attacks.length > 0
    };
}


module.exports = {
    detectThreats
};