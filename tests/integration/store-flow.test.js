import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

function createStorageMock() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    clear: () => map.clear()
  };
}

global.localStorage = createStorageMock();
global.sessionStorage = createStorageMock();

const { db } = await import('../../js/store/db.js');
const { authService } = await import('../../js/services/authService.js');
const { analyticsService } = await import('../../js/services/analyticsService.js');

describe('Integration: Взаимодействие authService, хранилища db.js и analyticsService', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    db.reset();
  });

  test('Тест 1: Авторизация студента -> сохранение результата опроса в db.js -> пересчёт сводки группы', () => {
    const authRes = authService.login('101', 'ааа');
    assert.equal(authRes.ok, true, 'Авторизация студента должна пройти успешно');

    const user = authService.getUser();
    assert.equal(user.role, 'student');
    assert.equal(user.groupId, 'ПИ25-1');

    const saved = db.saveSurveyResult({
      userId: user.id,
      groupId: user.groupId,
      surveyId: 'adapt',
      score: 90,
      maxScore: 100,
      answers: [5, 4, 5]
    });

    assert.equal(saved.userId, 's_pi25_1');
    assert.equal(db.getResultsByUser(user.id).length, 1);

    const summary = analyticsService.getGroupsSummary(user);
    const groupStat = summary.find((g) => g.groupId === 'ПИ25-1');
    assert.ok(groupStat, 'Сводка по группе ПИ25-1 должна сформироваться');
    assert.equal(groupStat.testsPassedCount, 1);
    assert.equal(groupStat.avgScore, 90);
  });

  test('Тест 2: Подача обращения студентом -> запись в журнал аудита -> смена статуса куратором', () => {
    const appeal = db.addAppeal({
      userId: 's_pi25_1',
      userName: 'Алексей Смирнов',
      groupId: 'ПИ25-1',
      topic: 'Учебный процесс',
      text: 'Прошу назначить консультацию по выбору профиля'
    });

    assert.equal(appeal.status, 'новое');

    db.updateAppealStatus(appeal.id, 'решено', 'done');

    const userAppeals = db.getAppealsByUser('s_pi25_1');
    assert.equal(userAppeals.length, 1);
    assert.equal(userAppeals[0].status, 'решено');

    const logs = db.getLogs();
    assert.ok(logs.some((l) => l.action.includes('Учебный процесс')));
  });

  test('Тест 3 (BUG-001 / FR-DATA-05): Блокировка повторного прохождения уже сданного опроса', () => {
    const first = db.saveSurveyResult({
      userId: 's_pi25_1',
      groupId: 'ПИ25-1',
      surveyId: 'brs',
      score: 80,
      maxScore: 100,
      answers: [4, 4]
    });
    assert.equal(first.score, 80);

    const second = db.saveSurveyResult({
      userId: 's_pi25_1',
      groupId: 'ПИ25-1',
      surveyId: 'brs',
      score: 100,
      maxScore: 100,
      answers: [5, 5]
    });

    assert.equal(second.ok, false);
    assert.equal(second.error, 'Опрос уже пройден');
    assert.equal(db.getResultsByUser('s_pi25_1').length, 1);
  });
});
