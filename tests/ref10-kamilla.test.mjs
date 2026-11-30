import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareEnvironment } from '../test-support/ref10-env.mjs';

prepareEnvironment();

const { db } = await import('../js/store/db.js');

const { analyticsService: a } =
    await import('../js/services/analyticsService.js');

test('Средние значения и округление сохраняются', () => {
    db.reset();

    const [g1, g2] = db.getGroups();
    const students = db.getStudentsByGroups([g1.id]);
    const other = db.getStudentsByGroups([g2.id])[0];
    const survey = db.getSurveys()[0].id;

    const curator = {
        role: 'curator',
        assignedGroups: [g1.id, g2.id]
    };

    assert.equal(
        a.getOverallKPI(curator).avgFacultyScore,
        0
    );

    for (const [u, score] of [
        [students[0], 66],
        [students[1], 67],
        [other, 90]
    ]) {
        db.saveSurveyResult({
            userId: u.id,
            groupId: u.groupId,
            surveyId: survey,
            score,
            answers: [0]
        });
    }

    const group = a.getGroupsSummary(curator)
        .find(g => g.groupId === g1.id);

    assert.equal(group.avgScore, 67);
    assert.equal(group.bySurvey[survey], 67);

    assert.equal(
        a.getStudentsDetailedReport(curator)
            .find(u => u.userId === students[0].id)
            .avgScore,
        66
    );

    const kpi = a.getOverallKPI(curator);

    assert.equal(kpi.avgFacultyScore, 79);
    assert.equal(kpi.avgCompletion, 30);
});