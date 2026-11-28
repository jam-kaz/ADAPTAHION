import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { canAccessGroup, canExport } from '../../js/config/permissions.js';

describe('Unit: Проверка прав доступа (permissions.js)', () => {
    test('Позитивный: куратор имеет доступ к закреплённой за ним группе', () => {
        const curator = { role: 'curator', allowedGroups: ['БИ25-1', 'БИ25-2'] };
        assert.equal(canAccessGroup(curator, 'БИ25-1'), true);
    });

    test('Негативный: куратор НЕ имеет доступа к чужой учебной группе', () => {
        const curator = { role: 'curator', allowedGroups: ['БИ25-1'] };
        assert.equal(canAccessGroup(curator, 'ПИ25-9'), false);
    });

    test('Граничный: передача null или пустого списка групп возвращает false без падения', () => {
        assert.equal(canAccessGroup(null, 'БИ25-1'), false);
        assert.equal(canAccessGroup({ role: 'curator', allowedGroups: [] }, 'БИ25-1'), false);
    });

    test('Проверка прав на экспорт отчётов по ролям (dean/admin vs student)', () => {
        assert.equal(canExport({ role: 'dean' }), true);
        assert.equal(canExport({ role: 'curator' }), true);
        assert.equal(canExport({ role: 'student' }), false);
    });
});
