import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const blueprint = JSON.parse(
  fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf8')
);
const rulesSource = fs.readFileSync(
  path.resolve(fs.existsSync('firestore.rules') ? 'firestore.rules' : 'DRAFT_firestore.rules'),
  'utf8'
);

test('Phase 1: every collection in firebase-blueprint.json has a matching rules block', () => {
  const firestorePaths = Object.keys(blueprint.firestore || {});
  assert.ok(firestorePaths.length >= 7);

  for (const collectionPath of firestorePaths) {
    const segments = collectionPath.split('/').filter(Boolean);
    const collectionName = segments[segments.length - 2];
    assert.ok(
      rulesSource.includes(`match /${collectionName}/`) ||
        rulesSource.includes(`match /private/info`),
      `Missing match block for ${collectionPath}`
    );
  }
});

test('Dirty Dozen security invariants are explicitly enforced in Firestore rules', () => {
  // Global default-deny safety net first
  assert.match(rulesSource, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);

  // 1. Self-Approve on Create blocked (status == 'pending' forced)
  assert.match(rulesSource, /incoming\(\)\.status == 'pending'/);

  // 2. Identity Spoofing blocked (ownerId == request.auth.uid)
  assert.match(rulesSource, /incoming\(\)\.ownerId == request\.auth\.uid/);

  // 3. Shadow / Ghost Field Injection blocked via hasAll + hasOnly + affectedKeys
  assert.match(rulesSource, /data\.keys\(\)\.hasAll\(/);
  assert.match(rulesSource, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesSource, /affectedKeys\(\)\.hasOnly\(/);

  // 4. Admin Privilege Escalation blocked (role in ['student', 'landlord'])
  assert.match(rulesSource, /data\.role in \['student', 'landlord'\]/);
  assert.match(rulesSource, /match \/admins\/\{adminId\}[\s\S]*allow write: if false;/);

  // 5. Email Spoofing blocked (email_verified == true)
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);

  // 6. PII Isolation (split private/info collection restricted to owner or admin)
  assert.match(rulesSource, /match \/private\/info[\s\S]*allow get: if isValidId\(userId\) && \(isOwner\(userId\) \|\| isAdmin\(\)\);/);

  // 7. Query Trust / Unscoped Public List blocked (must evaluate status == 'approved' or ownerId)
  assert.match(
    rulesSource,
    /allow list: if existing\(\)\.status == 'approved' \|\|\s*\(isSignedIn\(\) && existing\(\)\.ownerId == request\.auth\.uid\)/
  );

  // 8. City locked to Errachidia
  assert.match(rulesSource, /data\.city == 'Errachidia'/);

  // 9. Path Variable Hardening (ID poisoning guard)
  assert.match(rulesSource, /function isValidId\(id\)/);

  // 10. Value Poisoning on Update (isValidListing wraps entire update block)
  assert.match(rulesSource, /allow update: if isEmailVerified\(\) &&\s*isValidId\(listingId\) &&\s*isValidListing\(incoming\(\), listingId\)/);

  // 11. Report Counter Tampering blocked (reportsCount == existing + 1 + auto-pending at 3)
  assert.match(rulesSource, /incoming\(\)\.reportsCount == existing\(\)\.reportsCount \+ 1/);
  assert.match(rulesSource, /incoming\(\)\.reportsCount >= 3 \? 'pending' : 'approved'/);

  // 12. Inquiry relational integrity + temporal integrity (request.time)
  assert.match(rulesSource, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesSource, /data\.status == 'approved'/);
});
