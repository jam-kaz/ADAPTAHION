import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// 1. Сначала создаём имитацию браузерных хранилищ в globalThis
const localMock = new Map();
const sessionMock = new Map();

globalThis.localStorage = {
  getItem: (k) => (localMock.has(k) ? localMock.get(k) : null),
  setItem: (k, v) => localMock.set(k, String(v)),
  removeItem: (k) => localMock.delete(k),
  clear: () => localMock.clear()
};

globalThis.sessionStorage = {
  getItem: (k) => (sessionMock.has(k) ? sessionMock.get(k) : null),
  setItem: (k, v) => sessionMock.set(k, String(v)),
  removeItem: (k) => sessionMock.delete(k),
  clear: () => sessionMock.clear()
};

// 2. Динамический импорт модулей проекта после инициализации хранилищ
const { db } = await import('../../js/store/db.js');
const { analyticsService } = await import('../../js/services/analyticsService.js');
const { authService } = await import('../../js/services/authService.js');
const { exportService } = await import('../../js/services/exportService.js');

describe('Unit-тесты сервисов (Морозова Камилла)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    if (typeof db.reset === 'function') {
      db.reset();
    } else if (typeof db.init === 'function') {
      db.init();
    }
  });

  // --- Блок 1: analyticsService.js ---
  test('[Позитивный] analyticsService.getGroupsSummary и getOverallKPI рассчитывают сводку по группам куратора', () => {
    const curator = db.getUsers().find(u => u.role === 'curator');
    assert.ok(curator, 'В базе должен существовать тестовый куратор');

    const summary = analyticsService.getGroupsSummary(curator);
    assert.ok(Array.isArray(summary));
    assert.ok(summary.length > 0);

    const kpi = analyticsService.getOverallKPI(curator);
    assert.equal(kpi.groupsCount, summary.length);
    assert.equal(typeof kpi.avgFacultyScore, 'number');
    assert.equal(Number.isNaN(kpi.avgFacultyScore), false);
  });

  test('[Граничный] analyticsService.getOverallKPI при null-пользователе возвращает нули без NaN', () => {
    const kpi = analyticsService.getOverallKPI(null);
    assert.equal(kpi.groupsCount, 0);
    assert.equal(kpi.totalStudents, 0);
    assert.equal(kpi.avgFacultyScore, 0);
    assert.equal(Number.isNaN(kpi.avgCompletion), false);
  });

  test('[Позитивный] analyticsService.getInterestsDistribution возвращает все 5 категорий интересов', () => {
    const dean = db.getUsers().find(u => u.role === 'dean');
    const dist = analyticsService.getInterestsDistribution(dean);

    assert.equal(dist.length, 5);
    assert.deepEqual(
      dist.map(d => d.label),
      ['Студсовет', 'Спортклуб', 'Наука', 'Творчество', 'Волонтёрство']
    );
  });

  // --- Блок 2: authService.js ---
  test('[Позитивный + Граничный] authService.login/logout: вход с пробелами в логине и выход из системы', () => {
    const sampleUser = db.getUsers()[0];
    const res = authService.login(`  ${sampleUser.login.toUpperCase()}  `, sampleUser.password);

    assert.equal(res.ok, true);
    assert.equal(authService.getUser().id, sampleUser.id);

    authService.logout();
    assert.equal(authService.getUser(), null);
  });

  test('[Негативный] authService.login: отказ при неверном пароле и несуществующем логине', () => {
    const sampleUser = db.getUsers()[0];

    const badPass = authService.login(sampleUser.login, 'wrong_pass_999');
    assert.equal(badPass.ok, false);
    assert.equal(authService.getUser(), null);

    const noUser = authService.login('non_existent_user', '123');
    assert.equal(noUser.ok, false);
  });

  // --- Блок 3: exportService.js ---
  test('[Негативный] exportService.canExportExcel: запрет экспорта для студента и неавторизованного пользователя', () => {
    const student = db.getUsers().find(u => u.role === 'student');
    assert.equal(exportService.canExportExcel(student), false);
    assert.equal(exportService.canExportExcel(null), false);
  });
});
