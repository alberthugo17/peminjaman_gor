import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_PAGES, DIAGRAM_GROUPS, getPagesForGroup } from './index';
import { serializePagesToDrawioXml } from './drawioXml';
import { auditFindings } from './auditData';
import { DiagramNode } from './types';

function overlaps(a: DiagramNode, b: DiagramNode): boolean {
  const pad = 2; // allow touching within 2px tolerance
  return (
    a.x + pad < b.x + b.width &&
    a.x + a.width - pad > b.x &&
    a.y + pad < b.y + b.height &&
    a.y + a.height - pad > b.y
  );
}

test('all 5 diagram groups and 7 Draw.io pages exist', () => {
  assert.equal(DIAGRAM_GROUPS.length, 5);
  assert.equal(ALL_PAGES.length, 7);
  for (const group of DIAGRAM_GROUPS) {
    assert.ok(group.fileName.endsWith('.drawio'), `${group.id} should end with .drawio`);
    assert.ok(getPagesForGroup(group.id).length >= 1, `${group.id} should have at least 1 page`);
  }
});

test('every edge references valid source and target node IDs on its page', () => {
  for (const page of ALL_PAGES) {
    const nodeIds = new Set(page.nodes.map((n) => n.id));
    for (const edge of page.edges) {
      assert.ok(nodeIds.has(edge.source), `[${page.id}] missing source ${edge.source} for edge ${edge.id}`);
      assert.ok(nodeIds.has(edge.target), `[${page.id}] missing target ${edge.target} for edge ${edge.id}`);
    }
  }
});

test('no non-container nodes overlap within any page', () => {
  for (const page of ALL_PAGES) {
    const solidNodes = page.nodes.filter((n) => !n.isContainer);
    for (let i = 0; i < solidNodes.length; i++) {
      for (let j = i + 1; j < solidNodes.length; j++) {
        const a = solidNodes[i];
        const b = solidNodes[j];
        assert.equal(
          overlaps(a, b),
          false,
          `[${page.id}] nodes overlap: ${a.id} (${a.x},${a.y},${a.width}x${a.height}) vs ${b.id} (${b.x},${b.y},${b.width}x${b.height})`
        );
      }
    }
  }
});

test('all node IDs are unique per page', () => {
  for (const page of ALL_PAGES) {
    const ids = page.nodes.map((n) => n.id);
    assert.equal(new Set(ids).size, ids.length, `[${page.id}] duplicate node IDs detected`);
  }
});

test('combined project XML contains valid mxfile structure and resolves high-priority defects', () => {
  const xml = serializePagesToDrawioXml(ALL_PAGES);
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes('<mxfile '));
  assert.ok(xml.includes('</mxfile>'));
  assert.equal((xml.match(/<diagram /g) ?? []).length, 7);

  // Must NOT contain legacy defects in schema/classes
  assert.equal(xml.includes('We Go GYM'), false, 'Should remove We Go GYM typo (F-02)');
  const erdPage = ALL_PAGES.find((p) => p.id === 'page-erd')!;
  const usersTable = erdPage.nodes.find((n) => n.id === 'tbl_users')!;
  assert.equal(usersTable.columns?.some((c) => c.name.includes('password')), false, 'users table must not have password column (F-08)');
  const classPage = ALL_PAGES.find((p) => p.id === 'page-class')!;
  const userClass = classPage.nodes.find((n) => n.id === 'cls_user')!;
  assert.equal(userClass.attributes?.some((a) => a.includes('password')), false, 'User class must not have password attribute (F-08)');

  // Must include key fixed domain items
  assert.ok(xml.includes('SportsFacility'), 'Should include SportsFacility (F-04)');
  assert.ok(xml.includes('EquipmentItem'), 'Should include EquipmentItem (F-04)');
  assert.ok(xml.includes('EquipmentLoan'), 'Should include EquipmentLoan (F-04)');
  assert.ok(xml.includes('DamageReport'), 'Should include DamageReport (F-04)');
  assert.ok(xml.includes('BookingSeries'), 'Should include BookingSeries (F-18)');
  assert.ok(xml.includes('qr_token'), 'Should include qr_token in ERD (F-07)');
  assert.ok(xml.includes('audit_logs'), 'Should include audit_logs in ERD (F-22)');
  assert.ok(xml.includes('generateWeeklyReport'), 'Should include weekly report (F-16)');
});

test('audit findings cover F-01 through F-28', () => {
  assert.equal(auditFindings.length, 28);
  const fixedCount = auditFindings.filter((f) => f.status === 'Diperbaiki di Diagram').length;
  assert.ok(fixedCount >= 18, `Expected at least 18 diagram findings resolved, got ${fixedCount}`);
});
