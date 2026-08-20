const jobs = new Map();

function createJob() {
    const jobId = `LL-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const job = {
        jobId,
        status: "processing",
        createdAt: new Date().toISOString(),
        completedAt: null,
        report: null,
        error: null
    };

    jobs.set(jobId, job);

    return job;
}

function getJob(jobId) {
    return jobs.get(jobId);
}

function updateJob(jobId, updates) {
    const job = jobs.get(jobId);

    if (!job) {
        return null;
    }

    Object.assign(job, updates);

    jobs.set(jobId, job);

    return job;
}

module.exports = {
    createJob,
    getJob,
    updateJob
};