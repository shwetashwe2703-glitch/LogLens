const fs = require("fs");
const readline = require("readline");

/*
 * LogLens Log Parser
 *
 * Supports:
 * - Apache/Nginx Common Log Format
 * - Apache/Nginx Combined Log Format
 *
 * The file is processed line-by-line using a stream.
 */

// Parse one log line
function parseLogLine(line) {
    const pattern =
        /^(\S+)\s+\S+\s+\S+\s+\[([^\]]+)\]\s+"(\S+)\s+(.+?)\s+HTTP\/[\d.]+"\s+(\d{3})\s+\S+(?:\s+"([^"]*)"\s+"([^"]*)")?$/;

    const match = line.match(pattern);

    if (!match) {
        return null;
    }

    return {
        ip: match[1],
        timestamp: match[2],
        method: match[3],
        path: match[4],
        status: Number(match[5]),
        userAgent: match[7] || ""
    };
}


// Process the entire log file using a stream
async function parseLogFile(filePath, onLog) {

    const fileStream = fs.createReadStream(filePath);

    const readlineInterface = readline.createInterface({
        input: fileStream,
        crlfDelay: Infinity
    });

    let totalLines = 0;
    let parsedLines = 0;
    let invalidLines = 0;

    for await (const line of readlineInterface) {

        totalLines++;

        const parsedLog = parseLogLine(line);

        if (parsedLog) {

            parsedLines++;

            if (onLog) {
                await onLog(parsedLog);
            }

        } else {

            invalidLines++;

        }
    }

    return {
        totalLines,
        parsedLines,
        invalidLines
    };
}


module.exports = {
    parseLogLine,
    parseLogFile
};