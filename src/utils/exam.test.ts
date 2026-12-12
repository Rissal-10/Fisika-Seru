import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExamCsv,
  buildExamQrPayload,
  buildResultPayload,
  calculateExamScore,
  decodeExamPayload,
  decodeResultQr,
  encodeExamCode,
  encodeResultQr,
  StudentExamDraft,
  summarizeWrongQuestions,
  TeacherExamSession,
  validateExamSelection,
  validateScannedResult,
  verifyTeacherCredentials,
} from './exam';

test('E-01 & E-02: exam code encodes/decodes only sessionId and question numbers', () => {
  assert.equal(validateExamSelection([1, 2], [1, 2, 3, 4, 5]).valid, false);
  assert.equal(validateExamSelection([1, 2, 3], [1, 2, 3, 4]).valid, false);
  assert.equal(validateExamSelection([1, 2, 3, 4], [1, 2, 3, 4, 5]).valid, true);

  const code = encodeExamCode({
    sessionId: 'ab12cd',
    challengeNums: [1, 5, 9],
    questionNums: [1, 3, 5, 8, 12],
  });
  assert.equal(code, 'FS1-AB12CD-1.5.9-1.3.5.8.12');

  const decodedDirect = decodeExamPayload(code);
  assert.deepEqual(decodedDirect, {
    sessionId: 'AB12CD',
    challengeNums: [1, 5, 9],
    questionNums: [1, 3, 5, 8, 12],
  });

  const qrUrl = buildExamQrPayload(code, 'https://fisikaseru.local');
  assert.equal(qrUrl, 'https://fisikaseru.local/?ujian=FS1-AB12CD-1.5.9-1.3.5.8.12');
  assert.deepEqual(decodeExamPayload(qrUrl), decodedDirect);
});

test('Scoring formula uses 60% simulations and 40% multiple choice on 0-100 scale', () => {
  const draft: StudentExamDraft = {
    code: 'FS1-TEST01-1.3.5-1.2.3.4.5',
    sessionId: 'TEST01',
    challengeNums: [1, 3, 5],
    questionNums: [1, 2, 3, 4, 5],
    studentName: 'Budi',
    studentClass: '6A',
    identitySubmitted: true,
    completedChallenges: { 1: true, 3: true, 5: false }, // 2/3 -> 40 pts
    challengeAttempts: { 1: 1, 3: 3, 5: 2 }, // total 6
    mcAnswers: {
      1: 2, // correct
      2: 1, // correct
      3: 2, // correct
      4: 0, // wrong (correctIndex is 1)
      5: 1, // correct (4/5 -> 32 pts)
    },
    submittedResult: null,
    updatedAt: '2026-12-12T00:00:00Z',
  };

  const score = calculateExamScore(draft);
  assert.equal(score.completedChallengeCount, 2);
  assert.equal(score.correctMcCount, 4);
  assert.equal(score.totalAttempts, 6);
  assert.equal(score.totalScore, 72);
  assert.deepEqual(score.wrongCodes, ['T5', 'PG4']);
});

test('E-06, E-07, E-08: Result QR roundtrip, session guard, duplicate rejection, and wrong analytics', () => {
  const draft1: StudentExamDraft = {
    code: 'FS1-SESS99-1.2.3-1.2.3.4.5',
    sessionId: 'SESS99',
    challengeNums: [1, 2, 3],
    questionNums: [1, 2, 3, 4, 5],
    studentName: 'Sari Dewi',
    studentClass: '6B',
    identitySubmitted: true,
    completedChallenges: { 1: true, 2: true, 3: true },
    challengeAttempts: { 1: 1, 2: 1, 3: 1 },
    mcAnswers: { 1: 2, 2: 1, 3: 2, 4: 0, 5: 1 },
    submittedResult: null,
    updatedAt: '2026-12-12T00:00:00Z',
  };

  const payload1 = buildResultPayload(draft1, new Date('2026-12-12T09:30:00'));
  const encoded1 = encodeResultQr(payload1);
  const decoded1 = decodeResultQr(encoded1);
  assert.equal(decoded1?.nama, 'Sari Dewi');
  assert.equal(decoded1?.nilai, 92);

  const session: TeacherExamSession = {
    id: 'SESS99',
    title: 'Ulangan IPA',
    code: 'FS1-SESS99-1.2.3-1.2.3.4.5',
    challengeNums: [1, 2, 3],
    questionNums: [1, 2, 3, 4, 5],
    createdAt: '2026-12-12 08:00:00',
    results: [],
  };

  const ok1 = validateScannedResult(session, encoded1);
  assert.equal(ok1.ok, true);
  if (ok1.ok) session.results.push(ok1.result);

  // Duplicate student rejected (case & spacing insensitive)
  const dupPayload = encodeResultQr({ ...payload1, nama: '  sari   dewi ', kelas: '6b' });
  const dupCheck = validateScannedResult(session, dupPayload);
  assert.equal(dupCheck.ok, false);
  if (!dupCheck.ok) assert.equal(dupCheck.reason, 'duplicate-student');

  // Wrong session rejected
  const wrongSessionPayload = encodeResultQr({ ...payload1, sid: 'OTHER1', nama: 'Andi' });
  const wrongCheck = validateScannedResult(session, wrongSessionPayload);
  assert.equal(wrongCheck.ok, false);
  if (!wrongCheck.ok) assert.equal(wrongCheck.reason, 'wrong-session');

  // Student 2 also misses PG4 and T2
  const payload2 = buildResultPayload({
    ...draft1,
    studentName: 'Budi',
    studentClass: '6B',
    completedChallenges: { 1: true, 2: false, 3: true },
    mcAnswers: { 1: 2, 2: 1, 3: 2, 4: 0, 5: 0 },
  });
  session.results.push(payload2);

  const stats = summarizeWrongQuestions(session);
  assert.equal(stats[0].code, 'PG4');
  assert.equal(stats[0].wrongCount, 2);
});

test('E-09 & E-11: CSV export formatting and teacher login verification', () => {
  const session: TeacherExamSession = {
    id: 'SESS99',
    title: 'Ulangan IPA',
    code: 'FS1-SESS99-1.2.3-1.2.3.4.5',
    challengeNums: [1, 2, 3],
    questionNums: [1, 2, 3, 4, 5],
    createdAt: '2026-12-12 08:00:00',
    results: [
      {
        v: 1,
        sid: 'SESS99',
        nama: 'Budi, "Santoso"',
        kelas: '6A',
        nilai: 84,
        simNilai: 100,
        pgNilai: 60,
        percobaan: 4,
        salah: ['PG2', 'PG4'],
        waktu: '2026-12-12 09:35:00',
      },
    ],
  };

  const csv = buildExamCsv(session);
  assert.equal(csv.startsWith('\uFEFFNama,Kelas,Nilai Total'), true);
  assert.equal(csv.includes('"Budi, ""Santoso""",6A,84,100,60,4,PG2; PG4,2026-12-12 09:35:00,SESS99'), true);

  assert.equal(verifyTeacherCredentials('rizaldhani', '123456'), true);
  assert.equal(verifyTeacherCredentials('rizaldhani', 'wrong'), false);
  assert.equal(verifyTeacherCredentials('siswa', '123456'), false);
});
