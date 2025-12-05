/**
 * Clean database - remove all old events, keep only necropipeline-test
 */

import Database from 'better-sqlite3';

const db = new Database('./data/necropipeline.db');

console.log('📊 Current database state:');
const allEvents = db.prepare('SELECT id, repository, run_id, status FROM failure_events').all();
console.log(`Total events: ${allEvents.length}`);
allEvents.forEach(event => {
  console.log(`  - ${event.repository} (run ${event.run_id}): ${event.status}`);
});

console.log('\n🗑️  Deleting all events except necropipeline-test...');
const result = db.prepare(`
  DELETE FROM failure_events 
  WHERE repository != 'SSpirate11/necropipeline-test'
`).run();

console.log(`✅ Deleted ${result.changes} events`);

console.log('\n📊 After cleanup:');
const remainingEvents = db.prepare('SELECT id, repository, run_id, status FROM failure_events').all();
console.log(`Total events: ${remainingEvents.length}`);
remainingEvents.forEach(event => {
  console.log(`  - ${event.repository} (run ${event.run_id}): ${event.status}`);
});

db.close();
console.log('\n✅ Database cleaned!');
