import { supabase } from './supabase';
import { safeParseJson } from './utils';

/**
 * EU Directive 2023/2673 withdrawal declaration. The public form creates an
 * insert-only server row when Supabase is configured, and always keeps a
 * timestamped receipt on the device so the visitor can download proof.
 */

export interface WithdrawalInput {
  fullName: string;
  email: string;
  orderReference: string;
}

export interface WithdrawalRecord extends WithdrawalInput {
  reference: string;
  receivedAt: string;
  storage: 'cloud' | 'device';
}

const STORAGE_KEY = 'carvia.withdrawals.v1';
const MAX_LOCAL_RECORDS = 20;

function readRecords(): WithdrawalRecord[] {
  if (typeof window === 'undefined') return [];
  return safeParseJson<WithdrawalRecord[]>(window.localStorage.getItem(STORAGE_KEY), []);
}

function saveRecord(record: WithdrawalRecord) {
  if (typeof window === 'undefined') return;
  const next = [record, ...readRecords()].slice(0, MAX_LOCAL_RECORDS);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

function makeReference(now: Date) {
  const date = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, '0'),
    String(now.getUTCDate()).padStart(2, '0'),
  ].join('');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (const byte of bytes) suffix += alphabet[byte % alphabet.length];
  return `WD-${date}-${suffix}`;
}

export function createWithdrawalReference(now = new Date()) {
  return makeReference(now);
}

export async function submitWithdrawal(
  input: WithdrawalInput,
): Promise<{ record: WithdrawalRecord; error?: string }> {
  const now = new Date();
  const record: WithdrawalRecord = {
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    orderReference: input.orderReference.trim(),
    reference: makeReference(now),
    receivedAt: now.toISOString(),
    storage: 'device',
  };

  let error: string | undefined;

  if (supabase) {
    const { error: insertError } = await supabase.from('withdrawal_requests').insert({
      reference: record.reference,
      full_name: record.fullName,
      email: record.email,
      order_reference: record.orderReference,
    });
    if (insertError) {
      error = insertError.message;
      console.warn('[Infricar] withdrawal record not stored in Supabase', insertError.message);
    } else {
      record.storage = 'cloud';
    }
  }

  saveRecord(record);
  return { record, error };
}

export function formatWithdrawalMoment(iso: string) {
  const date = new Date(iso);
  return {
    local: date.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    utc: date.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC',
      timeZoneName: 'short',
    }),
  };
}

export function buildWithdrawalReceipt(record: WithdrawalRecord) {
  const moment = formatWithdrawalMoment(record.receivedAt);
  return [
    'Infricar withdrawal confirmation',
    '=============================',
    '',
    `Reference: ${record.reference}`,
    `Received (local): ${moment.local}`,
    `Received (UTC): ${moment.utc}`,
    '',
    'Declaration',
    `Full name: ${record.fullName}`,
    `Email: ${record.email}`,
    `Subscription or order reference: ${record.orderReference}`,
    '',
    'Statement: I withdraw from the Infricar subscription contract identified above.',
    '',
    'This receipt records the date and time the declaration was received.',
    'No reason is required. Infricar will confirm by email and process the',
    'withdrawal without undue delay.',
    '',
    'Infricar',
    'This file is a durable confirmation for your records.',
  ].join('\n');
}

export function downloadWithdrawalReceipt(record: WithdrawalRecord) {
  const blob = new Blob([buildWithdrawalReceipt(record)], {
    type: 'text/plain;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${record.reference}-withdrawal-receipt.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return `${record.reference}-withdrawal-receipt.txt`;
}
