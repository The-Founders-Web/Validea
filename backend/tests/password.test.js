import assert from 'node:assert/strict';
import test from 'node:test';
import { hashPassword, isPasswordHash, verifyPassword } from '../utils/password.js';

test('password hashes verify without storing the original password', async () => {
    const password = 'validea-test-password';
    const hash = await hashPassword(password);

    assert.notEqual(hash, password);
    assert.equal(await verifyPassword(password, hash), true);
    assert.equal(await verifyPassword('wrong-password', hash), false);
});

test('legacy plaintext passwords can be checked for successful-login migration', async () => {
    assert.equal(await verifyPassword('legacy-password', 'legacy-password'), true);
    assert.equal(await verifyPassword('wrong-password', 'legacy-password'), false);
});

test('malformed password hashes do not verify', async () => {
    assert.equal(isPasswordHash('scrypt$malformed'), false);
    assert.equal(await verifyPassword('password', 'scrypt$malformed'), false);
});

test('passwords that resemble the storage prefix are still hashed', async () => {
    const password = 'scrypt$not-a-hash';
    const hash = await hashPassword(password);

    assert.notEqual(hash, password);
    assert.equal(isPasswordHash(hash), true);
    assert.equal(await verifyPassword(password, hash), true);
});
