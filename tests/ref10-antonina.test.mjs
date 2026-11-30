import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareEnvironment } from '../test-support/ref10-env.mjs';

prepareEnvironment();

const {
    getAllowedGroups,
    canAccessGroup,
    ALL_GROUP_IDS
} = await import('../js/config/permissions.js');

test('Права четырёх ролей и запрет без пользователя', () => {
    const [g1, g2] = ALL_GROUP_IDS;

    assert.equal(
        canAccessGroup(
            { role: 'student', groupId: g1 },
            g1
        ),
        true
    );

    assert.equal(
        canAccessGroup(
            { role: 'student', groupId: g1 },
            g2
        ),
        false
    );

    assert.deepEqual(
        getAllowedGroups({
            role: 'curator',
            assignedGroups: [g1]
        }),
        [g1]
    );

    assert.equal(
        canAccessGroup(
            {
                role: 'curator',
                assignedGroups: [g1]
            },
            g2
        ),
        false
    );

    assert.deepEqual(
        getAllowedGroups({ role: 'dean' }),
        ALL_GROUP_IDS
    );

    assert.deepEqual(
        getAllowedGroups({ role: 'admin' }),
        ALL_GROUP_IDS
    );

    assert.deepEqual(
        getAllowedGroups(null),
        []
    );
});
