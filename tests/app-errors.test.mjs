import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';

const { localizeAppError, toastKind, toastDurationMs, validateAuthInput, fieldValidationMessage } = loadTs('src/lib/app-errors.ts', {});

test('invalid credentials use the selected UI language and never disclose which credential was wrong', () => {
  const error = { code: 'invalid_credentials', message: 'Invalid login credentials' };
  assert.match(localizeAppError(error, 'th'), /อีเมลหรือรหัสผ่านไม่ถูกต้อง/);
  assert.match(localizeAppError(error, 'en'), /Incorrect email or password/);
  assert.equal(localizeAppError('Invalid login credentials', 'th'), localizeAppError(error, 'th'));
});

test('structured backend errors use codes even with a different server message', () => {
  assert.match(localizeAppError({ code: 'email_not_confirmed', message: 'server text' }, 'th'), /ยืนยันอีเมล/);
  assert.match(localizeAppError({ code: 'over_email_send_rate_limit' }, 'en'), /Too many attempts/);
  assert.match(localizeAppError({ code: 'otp_expired' }, 'th'), /หมดอายุ/);
  assert.match(localizeAppError({ code: 'refresh_token_not_found' }, 'th'), /เข้าสู่ระบบใหม่/);
});

test('unknown messages and non-Error objects never become object strings or untranslated technical details', () => {
  assert.equal(localizeAppError({ details: 'private backend details' }, 'th'), 'ทำรายการไม่สำเร็จ กรุณาลองอีกครั้ง');
  assert.equal(localizeAppError('relation private_schema.table does not exist', 'en'), 'Could not complete this action. Please try again.');
  assert.equal(localizeAppError('Some undocumented server error', 'th'), 'ทำรายการไม่สำเร็จ กรุณาลองอีกครั้ง');
  assert.equal(localizeAppError('[object Object]', 'th'), 'ทำรายการไม่สำเร็จ กรุณาลองอีกครั้ง');
});

test('friendly translations follow language changes and keep selected-language messages', () => {
  assert.equal(localizeAppError('Passwords do not match.', 'th'), 'รหัสผ่านทั้งสองช่องไม่ตรงกัน');
  assert.equal(localizeAppError('รหัสผ่านทั้งสองช่องไม่ตรงกัน', 'en'), 'Passwords do not match.');
  assert.equal(localizeAppError('เลือกสมาชิกอย่างน้อย 1 คน', 'th'), 'เลือกสมาชิกอย่างน้อย 1 คน');
  assert.equal(localizeAppError('Select at least one family member.', 'en'), 'Select at least one family member.');
});

test('errors last five seconds; successful feedback keeps its normal duration', () => {
  assert.equal(toastKind('Invalid login credentials'), 'error');
  assert.equal(toastKind('บันทึกไม่สำเร็จ'), 'error');
  assert.equal(toastKind('กรุณาเลือกร้านก่อนบันทึกการซื้อ'), 'error');
  assert.equal(toastDurationMs('error'), 5000);
  assert.equal(toastDurationMs('success'), 3500);
  assert.equal(toastKind('Changes saved', 'success'), 'success');
});

test('network failures are translated in both languages', () => {
  assert.match(localizeAppError(new TypeError('Failed to fetch'), 'th'), /ตรวจสอบอินเทอร์เน็ต/);
  assert.match(localizeAppError({ message: 'Network request failed' }, 'en'), /Check your internet/);
});

test('login accepts existing short passwords without changing them; only new passwords use the current minimum', () => {
  assert.equal(validateAuthInput('login', false, ' person@example.com ', 'old123', ''), null);
  assert.equal(validateAuthInput('signup', false, 'person@example.com', 'old123', 'old123'), 'weak');
  assert.equal(validateAuthInput('login', true, '', 'longpassword', 'otherpassword'), 'mismatch');
  assert.equal(validateAuthInput('login', false, 'not-an-email', 'pass1234', ''), 'email');
  assert.equal(validateAuthInput('login', false, 'person@example.com', '', ''), 'password');
  assert.equal(validateAuthInput('forgot', false, 'person@example.com', '', ''), null);
});

test('browser form validity errors use the UI language while preserving form constraints', () => {
  const validity = { valueMissing: false, typeMismatch: false, tooShort: false, tooLong: false, rangeUnderflow: false, rangeOverflow: false };
  assert.equal(fieldValidationMessage({ ...validity, valueMissing: true }, 'text', 'th'), 'กรุณากรอกข้อมูลที่จำเป็นให้ครบ');
  assert.equal(fieldValidationMessage({ ...validity, typeMismatch: true }, 'email', 'en'), 'Enter a valid email address.');
  assert.match(fieldValidationMessage({ ...validity, rangeOverflow: true }, 'number', 'th'), /ช่วงที่กำหนด/);
});
