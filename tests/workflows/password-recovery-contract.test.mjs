import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const auth = readFileSync('src/pages/AuthPage.tsx', 'utf8');
const recovery = readFileSync('src/pages/PasswordRecoveryPage.tsx', 'utf8');
const router = readFileSync('src/router.tsx', 'utf8');

test('sign-in links to the password recovery screen', () => {
  assert.match(auth, /to="\/forgot-password"/);
});

test('password recovery uses Supabase reset email with the reset route', () => {
  assert.match(recovery, /resetPasswordForEmail/);
  assert.match(recovery, /redirectTo:.*\/reset-password/s);
});

test('new password is updated through Supabase Auth and confirmation is checked', () => {
  assert.match(recovery, /updateUser\(\{ password \}\)/);
  assert.match(recovery, /password !== confirm/);
});

test('request and reset routes are registered', () => {
  assert.match(router, /path: 'forgot-password'/);
  assert.match(router, /path: 'reset-password'/);
});
