
import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareEnvironment } from '../test-support/ref10-env.mjs';

prepareEnvironment();

const { db } = await import('../js/store/db.js');

test('Результат сохраняется за студентом, повторное прохождение запрещено', () => {
    db.reset();

    const u = db.getUsers()
        .find(u => u.role === 'student');

    const s = db.getSurveys()[0];

    const base = {
        userId: u.id,
        groupId: u.groupId,
        surveyId: s.id
    };

    const first = db.saveSurveyResult({
        ...base,
        score: 60,
        answers: [1, 1, 1]
    });

    const second = db.saveSurveyResult({
        ...base,
        score: 100,
        answers: [0, 0, 0]
    });

    assert.equal(second.ok, false);
    assert.equal(second.error, 'Опрос уже пройден');

    const results = db.getResultsByUser(u.id);

    assert.equal(results.length, 1);
    assert.equal(results[0].id, first.id);

    assert.deepEqual(
        results[0].answers,
        [1, 1, 1]
    );

    assert.equal(results[0].score, 60);

    assert.equal(
        db.getResultsByGroups([u.groupId]).length,
        1
    );

    assert.deepEqual(
        db.load().surveyResults,
        results
    );
});
