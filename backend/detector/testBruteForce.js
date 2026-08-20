const { detectBruteForce } = require("./bruteForceDetector");

const logs = [
    {
        ip: "192.168.1.50",
        status: 401
    },
    {
        ip: "192.168.1.50",
        status: 401
    },
    {
        ip: "192.168.1.50",
        status: 401
    },
    {
        ip: "192.168.1.50",
        status: 401
    },
    {
        ip: "192.168.1.50",
        status: 401
    },
    {
        ip: "192.168.1.100",
        status: 401
    },
    {
        ip: "192.168.1.100",
        status: 200
    }
];

const result = detectBruteForce(logs);

console.log("Brute Force Detection:");
console.log(result);