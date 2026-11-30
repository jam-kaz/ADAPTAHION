import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const createStorage = () => {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => map.set(key, String(val)),
    removeItem: (key) => map.delete(key),
    clear: () => map.clear()
  };
};

global.localStorage = createStorage();
global.sessionStorage = createStorage();
global.window = {};

const { db } = await import('../../js/store/db.js');
const { authService } = await import('../../js/services/authService.js');
const { analyticsService } = await import('../../js/services/analyticsService.js');
const { renderStudentView } = await import('../../js/views/studentView.js');
const { renderCuratorView } = await import('../../js/views/curatorView.js');
const { renderDeanView } = await import('../../js/views/deanView.js');
const { renderAdminView } = await import('../../js/views/adminView.js');
const {
  renderGroupedBarChart,
  renderSurveyComparisonChart,
  renderDonutChart
} = await import('../../js/components/chartRenderer.js');
const { bar, tg, head, ints } = await import('../../js/components/uiKit.js');

describe('Frontend UI & Refactoring Tests — Анна Ширяева (Семинар 10)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    db.reset();
    authService.logout();
  });

  test('1. Кабинет студента (studentView): корректно рендерятся все 7 вкладок без ошибок', () => {
    const loginRes = authService.login('101', 'ааа');
    assert.equal(loginRes.ok, true);
    const student = loginRes.user;

    const tabs = ['home', 'events', 'surveys', 'clubs', 'links', 'profile', 'appeals'];
    for (const tab of tabs) {
      const html = renderStudentView(tab, student, () => {});
      assert.equal(typeof html, 'string');
      assert.ok(html.length > 50, `Вкладка "${tab}" вернула пустую разметку`);
    }

    const homeHtml = renderStudentView('home', student, () => {});
    assert.ok(homeHtml.includes('Алексей Смирнов'));
    assert.ok(homeHtml.includes('ПИ25-1'));
  });

  test('2. Отображение результатов опросов (КС-1 и КС-2): данные студента попадают куратору и в деканат', () => {
    const student = db.getUsers().find(u => u.login === '101');
    const curator = db.getUsers().find(u => u.login === '201');
    const dean = db.getUsers().find(u => u.login === '333');

    db.saveSurveyResult({
      userId: student.id,
      groupId: student.groupId,
      surveyId: 'brs',
      score: 65,
      maxScore: 100,
      answers: [0, 1, 2]
    });

    authService.login('201', 'ббб');
    const curHtml = renderCuratorView('dash', curator);
    assert.ok(curHtml.includes('Алексей Смирнов'));
    assert.ok(curHtml.includes('65%'));
    assert.ok(curHtml.includes('—'));

    authService.login('333', 'ввв');
    const deanHtml = renderDeanView('tests', dean);
    assert.ok(deanHtml.includes('Алексей Смирнов'));
    assert.ok(deanHtml.includes('Средний (65%)'));
  });

  test('3. Фильтрация по группам у куратора (RBAC / ФЗ-152): чужие группы скрыты', () => {
    authService.login('201', 'ббб');
    const curator1 = authService.getUser();

    const html = renderCuratorView('dash', curator1);
    assert.ok(html.includes('ПИ25-1'));
    assert.ok(html.includes('ПИ26-1'));
    assert.equal(html.includes('ПМ24-1'), false);
    assert.equal(html.includes('ИБ25-1'), false);
  });

  test('4. Обращения студентов к куратору: создание и смена статуса корректно рендерятся в UI', () => {
    const student = db.getUsers().find(u => u.login === '101');
    const curator = db.getUsers().find(u => u.login === '201');

    const appeal = db.addAppeal({
      userId: student.id,
      userName: student.name,
      groupId: student.groupId,
      topic: 'Вопрос по баллам БРС',
      text: 'Тестовое обращение'
    });

    authService.login('201', 'ббб');
    let appealsHtml = renderCuratorView('appeals', curator);
    assert.ok(appealsHtml.includes('Вопрос по баллам БРС'));
    assert.ok(appealsHtml.includes('новое'));

    db.updateAppealStatus(appeal.id, 'в работе', 'y');
    appealsHtml = renderCuratorView('appeals', curator);
    assert.ok(appealsHtml.includes('в работе'));
  });

  test('5. Графики и UI-компоненты (chartRenderer & uiKit): корректная генерация SVG и HTML', () => {
    const dean = db.getUsers().find(u => u.login === '333');
    const summary = analyticsService.getGroupsSummary(dean);
    const report = analyticsService.getStudentsDetailedReport(dean, 'ALL');

    assert.ok(renderGroupedBarChart(summary).includes('chart-grid-area'));
    assert.ok(renderSurveyComparisonChart(summary).includes('hchart-wrap'));
    assert.ok(renderDonutChart(report).includes('<svg'));

    assert.ok(tg('Активен', 'g').includes('class="tag g"'));
    assert.ok(bar('Прогресс', 80).includes('width:80%'));
    assert.ok(head('Заголовок', 'Подзаголовок').includes('<h1>Заголовок</h1>'));
    assert.ok(ints(dean).includes('Интерес студентов по направлениям'));
  });

  test('6. Кабинет администратора (adminView): рендер вкладок ролей и согласий ФЗ-152', () => {
    authService.login('444', 'ггг');
    const admin = authService.getUser();

    assert.ok(renderAdminView('stats', admin).includes('25'));
    assert.ok(renderAdminView('roles', admin).includes('Матрица прав ролей'));
    assert.ok(renderAdminView('tracking', admin).includes('ФЗ-152'));
  });
});
