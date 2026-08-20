const path = require("path");

const { parseLogFile } = require("./logParser");

const logFile = path.join(
    __dirname,
    "../../sample-logs/demo.log"
);

async function testParser() {

    console.log("Starting LogLens parser...\n");

    const result = await parseLogFile(
        logFile,
        (log) => {
            console.log(log);
        }
    );

    console.log("\nParser Summary:");
    console.log(result);
}

testParser();