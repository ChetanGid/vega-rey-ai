import { migration001Init } from '@/db/migrations/001_init';
import { migration002Attachments } from '@/db/migrations/002_attachments';
import { migration003ProjectsBranchesContext } from '@/db/migrations/003_projects_branches_context';

/**
 * Migrations run by index against PRAGMA user_version, so they are
 * append-only: an installed copy of the app has already run the earlier ones
 * and will never run them again. These tests guard the properties that cannot
 * be checked by the type system but will corrupt or destroy a real user's
 * data if they are ever broken.
 */

const ALL = [migration001Init, migration002Attachments, migration003ProjectsBranchesContext];

describe('migrations', () => {
  it('never drop a table or a column', () => {
    for (const sql of ALL) {
      expect(sql).not.toMatch(/\bDROP\s+(TABLE|COLUMN)\b/i);
    }
  });

  it('add columns with constant defaults only', () => {
    // SQLite refuses ALTER TABLE ADD COLUMN with a non-constant default, and
    // it refuses it at migration time on the user's device — not here.
    for (const sql of ALL) {
      const adds = sql.match(/ADD\s+COLUMN[^;]*/gi) ?? [];
      for (const add of adds) {
        expect(add).not.toMatch(/DEFAULT\s*\(/i);
        expect(add).not.toMatch(/DEFAULT\s+(CURRENT_TIMESTAMP|CURRENT_TIME|CURRENT_DATE)\b/i);
      }
    }
  });

  it('keeps a chat when its project or its parent chat is deleted', () => {
    // The whole point of a project is that it is a folder, not an owner.
    // CASCADE here would silently delete the user's conversations.
    for (const column of ['project_id', 'branched_from_id']) {
      const clause = new RegExp(`${column}[^;]*?ON DELETE SET NULL`, 'i');
      expect(migration003ProjectsBranchesContext).toMatch(clause);
    }
    expect(migration003ProjectsBranchesContext).not.toMatch(/ON DELETE CASCADE/i);
  });
});
