
const logs = [];
const operations = [];

let currentPhase = "normal";
let simulateFailure = false;
let sequence = 0;

const isLocal = [
    "localhost",
    "127.0.0.1",
    "[::1]"
].includes(location.hostname);

function log(
    level,
    component,
    operation,
    operationId,
    status,
    details = {}
) {
    const entry = {
        timestamp: new Date().toISOString(),
        level,
        component,
        operation,
        operationId,
        status,
        ...details
    };

    logs.push(entry);

    const method =
        level === "ERROR" ? "error" :
        level === "WARN" ? "warn" : "info";

    console[method]("[MONITOR]", entry);
}

function calculateMetrics(items) {
    const total = items.length;

    const success = items.filter(
        item => item.status === "success"
    ).length;

    const errors = items.filter(
        item => item.status === "error"
    ).length;

    const storageErrors = items.filter(
        item => item.errorCode ===
            "STORAGE_WRITE_FAILED"
    ).length;

    const average = total
        ? items.reduce(
            (sum, item) => sum + item.durationMs,
            0
        ) / total
        : null;

    return {
        total,
        success,
        errors,
        successRate: total
            ? Number((success / total * 100).toFixed(2))
            : null,
        averageDurationMs: total
            ? Number(average.toFixed(2))
            : null,
        storageErrors
    };
}

function checkAlerts(lastOperation) {
    const start = Date.now() - 5 * 60 * 1000;

    const recent = operations.filter(
        item => item.finishedAt >= start
    );

    const metrics = calculateMetrics(recent);

    if (lastOperation.errorCode ===
        "STORAGE_WRITE_FAILED") {
        log(
            "WARN",
            "Monitoring",
            "ALERT-01",
            lastOperation.operationId,
            "triggered",
            {
                severity: "HIGH",
                errorCode: "STORAGE_WRITE_FAILED"
            }
        );
    }

    if (
        metrics.total >= 5 &&
        metrics.successRate < 95
    ) {
        log(
            "WARN",
            "Monitoring",
            "ALERT-02",
            lastOperation.operationId,
            "triggered",
            {
                severity: "HIGH",
                value: metrics.successRate
            }
        );
    }

    if (
        metrics.total >= 5 &&
        metrics.averageDurationMs > 500
    ) {
        log(
            "WARN",
            "Monitoring",
            "ALERT-03",
            lastOperation.operationId,
            "triggered",
            {
                severity: "MEDIUM",
                value: metrics.averageDurationMs
            }
        );
    }
}

export async function monitoredSurveySave(saveAction) {
    const operationId =
        `survey-${Date.now()}-${++sequence}`;

    const started = performance.now();
    const phase = currentPhase;

    let status = "success";
    let errorCode = null;

    log(
        "INFO",
        "Survey",
        "submit_survey",
        operationId,
        "started"
    );

    try {
        log(
            "INFO",
            "Storage",
            "save_result",
            operationId,
            "started"
        );

        if (isLocal && simulateFailure) {
            throw new Error("Training storage failure");
        }

        const result = await saveAction();

        if (result === false) {
            throw new Error("Save operation failed");
        }

        log(
            "INFO",
            "Storage",
            "save_result",
            operationId,
            "success"
        );

        return result;

    } catch (error) {
        status = "error";
        errorCode = "STORAGE_WRITE_FAILED";

        log(
            "ERROR",
            "Storage",
            "save_result",
            operationId,
            "error",
            {
                errorCode
            }
        );

        throw error;

    } finally {
        const durationMs = Number(
            (performance.now() - started).toFixed(2)
        );

        const record = {
            operationId,
            phase,
            status,
            durationMs,
            errorCode,
            finishedAt: Date.now()
        };

        operations.push(record);

        log(
            status === "success" ? "INFO" : "ERROR",
            "Survey",
            "submit_survey",
            operationId,
            status,
            {
                durationMs,
                errorCode
            }
        );

        checkAlerts(record);
    }
}

if (isLocal) {
    window.monitor14 = {
        logs() {
            console.table(logs);
            return [...logs];
        },

        metrics() {
            const result = calculateMetrics(operations);
            console.table([result]);
            return result;
        },

        phase(name) {
            currentPhase = name;
        },

        phaseMetrics(name) {
            const selected = operations.filter(
                item => item.phase === name
            );

            const result = calculateMetrics(selected);
            console.table([result]);
            return result;
        },

        fail(enabled = true) {
            simulateFailure = Boolean(enabled);
        },

        report() {
            return {
                logs: [...logs],
                operations: [...operations],
                metrics: calculateMetrics(operations)
            };
        }
    };
}