import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareEnvironment } from '../test-support/ref10-env.mjs';
prepareEnvironment();
globalThis.location ??= new URL('http://localhost:8080/');
const { db } = await import('../js/store/db.js');
const { renderStudentView } = await import('../js/views/studentView.js');
const { head, tg } = await import('../js/components/uiKit.js');
test('Семь экранов и компоненты интерфейса', () => {
   db.reset();
   const u = db.getUsers().find(u => u.role === 'student');
   const screens = {
       home: 'Добро пожаловать', events: 'Мероприятия и события',
       surveys: 'Тесты и адаптационные опросы',
       clubs: 'Студенческие коллективы', links: 'Полезные цифровые сервисы',
       profile: 'Мой профиль и настройки', appeals: 'Обращения к куратору'
   };
   for (const [tab, title] of Object.entries(screens)) {
       assert.ok(renderStudentView(tab, u, () => {}).includes(title), tab);
   }
   const event = db.getEvents()[0];
   assert.ok(renderStudentView('events', u).includes('Записаться'));
   db.toggleEventRegistration(u.id, event.id);
   assert.ok(renderStudentView('events', u).includes('Отменить запись'));
   assert.equal(renderStudentView('unknown', u), '');
   assert.equal(head('A', 'B'), '<h1>A</h1><p class="sub">B</p>');
   assert.equal(tg('OK', 'g'), '<span class="tag g">OK</span>');
});

