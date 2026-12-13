
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// Имитация браузерного localStorage для Node.js
const storage = new Map();

Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
        getItem(key) {
            return storage.get(key) ?? null;
        },
        setItem(key, value) {
            storage.set(key, String(value));
        },
        removeItem(key) {
            storage.delete(key);
        },
        clear() {
            storage.clear();
        }
    }
});

const { db } = await import('../js/store/db.js');

// Исходные данные тестового опроса
const entry = {
    userId: 'bug001-student',
    groupId: 'ПИ25-1',
    surveyId: 'brs',
    score: 100,
    maxScore: 100,
    answers: [0, 0, 0]
};

// Очистка данных перед каждым тестом
beforeEach(() => {
    localStorage.clear();
    db.reset();
});

test('BUG-001: первое прохождение опроса разрешено', () => {
    const result = db.saveSurveyResult(entry);

    assert.equal(result.score, 100);

    const saved = db.getResultsByUser(entry.userId);

    assert.equal(saved.length, 1);
    assert.equal(saved[0].score, 100);
});

test('BUG-001: повторное прохождение опроса запрещено', () => {
    db.saveSurveyResult(entry);

    const result = db.saveSurveyResult({
        ...entry,
        score: 30,
        answers: [2, 2, 2]
    });

    assert.equal(result.ok, false);

    const saved = db.getResultsByUser(entry.userId);

    assert.equal(saved.length, 1);
    assert.equal(saved[0].score, 100);
    assert.deepEqual(saved[0].answers, [0, 0, 0]);
});

test('BUG-001: прохождение другого опроса разрешено', () => {
    db.saveSurveyResult(entry);

    const anotherSurvey = db.getSurveys().find(
        survey => survey.id !== entry.surveyId
    );

    assert.ok(anotherSurvey);

    const result = db.saveSurveyResult({
        ...entry,
        surveyId: anotherSurvey.id
    });

    assert.equal(result.score, 100);
    assert.equal(db.getResultsByUser(entry.userId).length, 2);
});

test('BUG-001: другой студент может пройти тот же опрос', () => {
    db.saveSurveyResult(entry);

    const result = db.saveSurveyResult({
        ...entry,
        userId: 'bug001-another-student'
    });

    assert.equal(result.score, 100);

    assert.equal(
        db.getResultsByUser('bug001-another-student').length,
        1
    );
});
