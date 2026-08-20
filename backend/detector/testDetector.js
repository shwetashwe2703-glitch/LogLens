const { detectThreats } = require("./threatDetector");

const testLogs = [

    {
        ip: "192.168.1.10",
        timestamp: "11/Aug/2026:10:00:01 +0530",
        method: "GET",
        path: "/login?id=1' OR 1=1",
        status: 200,
        userAgent: "Mozilla/5.0"
    },

    {
        ip: "10.0.0.5",
        timestamp: "11/Aug/2026:10:05:12 +0530",
        method: "GET",
        path: "/search?q=<script>alert(1)</script>",
        status: 200,
        userAgent: "Mozilla/5.0"
    },

    {
        ip: "172.16.0.8",
        timestamp: "11/Aug/2026:10:10:22 +0530",
        method: "GET",
        path: "/../../etc/passwd",
        status: 200,
        userAgent: "Mozilla/5.0"
    },

    {
        ip: "192.168.1.20",
        timestamp: "11/Aug/2026:10:15:30 +0530",
        method: "GET",
        path: "/index.html",
        status: 200,
        userAgent: "Mozilla/5.0"
    }
];


for (const log of testLogs) {

    const result = detectThreats(log);

    console.log("\nLog:");
    console.log(log.path);

    console.log("Detection:");
    console.log(result.attacks);
}