
import test from 'node:test';
import assert from 'node:assert/strict';

import { prepareEnvironment } from '../test-support/ref10-env.mjs';

prepareEnvironment();

const { db } = await import('../js/store/db.js');

test('Регистрация и отмена записи, создание обращения', () => {
    db.reset();

    // Получаем студента и первое мероприятие
    const u = db.getUsers()
        .find(u => u.role === 'student');

    const event = db.getEvents()[0];

    // Проверяем первоначальное состояние
    assert.equal(
        db.isUserRegistered(u.id, event.id),
        false
    );

    // Записываем студента на мероприятие
    assert.equal(
        db.toggleEventRegistration(u.id, event.id),
        true
    );

    // Проверяем наличие регистрации
    assert.equal(
        db.isUserRegistered(u.id, event.id),
        true
    );

    // Отменяем регистрацию
    assert.equal(
        db.toggleEventRegistration(u.id, event.id),
        false
    );

    // Проверяем отмену
    assert.equal(
        db.isUserRegistered(u.id, event.id),
        false
    );

    // Создаём обращение
    const a = db.addAppeal({
        userId: u.id,
        userName: u.name,
        groupId: u.groupId,
        topic: 'Проверка',
        text: 'Тестовое обращение'
    });

    // Проверяем первоначальный статус
    assert.equal(a.status, 'новое');

    // Проверяем, что обращение сохранено
    assert.equal(
        db.getAppealsByUser(u.id).length,
        1
    );

    // Изменяем статус обращения
    db.updateAppealStatus(a.id, 'решено', 'g');

    // Проверяем новый статус
    assert.equal(
        db.getAppealsByUser(u.id)[0].status,
        'решено'
    );
});
