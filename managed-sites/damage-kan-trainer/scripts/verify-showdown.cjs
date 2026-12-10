// Optional cross-check against a separate Pokémon Showdown source checkout.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {transformSync} = require('esbuild');

if (!process.argv[2]) throw new Error('Usage: node scripts/verify-showdown.cjs <Showdown checkout>');
const checkout = path.resolve(process.argv[2]);
require.extensions['.ts'] = (module, file) => {
  module._compile(transformSync(fs.readFileSync(file, 'utf8'), {
    loader: 'ts', format: 'cjs', sourcefile: file,
  }).code, file);
};

const {Battle} = require(path.join(checkout, 'sim/battle.ts'));
const {TeamValidator} = require(path.join(checkout, 'sim/team-validator.ts'));

function simSet(set, stats) {
  return {
    species: set.name,
    nature: set.nature,
    ability: set.ability,
    item: set.item,
    level: 50,
    moves: set.moves.map(move => move.name),
    evs: Object.fromEntries(stats.map((key, i) => [key, set.sp[i]])),
    ivs: Object.fromEntries(stats.map(key => [key, 31])),
  };
}

function simulate(question, stats, preparedItem) {
  const {attacker: attackerSet, defender: defenderSet, move: attack} = question;
  const rolls = [];
  let metadata;
  for (let multiplier = 85; multiplier <= 100; multiplier++) {
    const battle = new Battle({formatid: 'gen9championsdoublescustomgame', seed: [1, 2, 3, 4]});
    const spare = {species: 'Magikarp', moves: ['Splash'], level: 50};
    try {
      battle.setPlayer('p1', {team: [simSet(attackerSet, stats), spare]});
      battle.setPlayer('p2', {team: [simSet(defenderSet, stats), spare]});
      if (battle.requestState === 'teampreview') battle.makeChoices('team 12', 'team 12');
      const attacker = battle.p1.active[0];
      const target = battle.p2.active[0];
      for (const [pokemon, set] of [[attacker, attackerSet], [target, defenderSet]]) {
        if (set.status) {
          const effect = battle.dex.items.get(set.item);
          assert.ok(pokemon.trySetStatus(set.status, pokemon, effect), question.id);
        }
      }
      if (preparedItem(attackerSet, defenderSet)) {
        const previousAttack = attacker.boosts.atk;
        if (attackerSet.item === 'Mirror Herb') attacker.itemState.boosts = {atk: 2};
        assert.ok(attacker.useItem(), question.id);
        assert.equal(attacker.boosts.atk, previousAttack + 2, question.id);
      }
      let move = battle.dex.getActiveMove(attack.name);
      battle.setActiveMove(move, attacker, target);
      battle.singleEvent('ModifyType', move, null, attacker, target, move, move);
      battle.singleEvent('ModifyMove', move, null, attacker, target, move, move);
      move = battle.runEvent('ModifyType', attacker, target, move, move);
      move = battle.runEvent('ModifyMove', attacker, target, move, move);
      const spread = move.target === 'allAdjacent' || move.target === 'allAdjacentFoes';
      metadata = [attacker.getTypes(), target.getTypes(), move.type, move.category, spread, target.maxhp];
      move.spreadHit = spread;
      move.willCrit = false;
      battle.randomizer = base => Math.floor(base * multiplier / 100);
      const hits = battle.singleEvent('TryHit', move, null, target, attacker, move) &&
        battle.runEvent('TryHit', target, attacker, move);
      rolls.push(hits ? battle.actions.getDamage(attacker, target, move, true) || 0 : 0);
    } finally {
      battle.destroy();
    }
  }
  return [...metadata, rolls];
}

async function verify() {
  const {matchups, preparedItem, resolve, validateRoster} = await import('../src/game.js');
  const {roster, stats} = await import('../src/roster.js');
  validateRoster();
  const validator = TeamValidator.get('gen9championsvgc2026regmd');
  const problems = roster.flatMap(set => (validator.validateSet(simSet(set, stats), {}) ?? [])
    .map(problem => `${set.name}: ${problem}`));
  assert.deepEqual(problems, []);
  const pool = matchups();
  const records = {};
  for (const entry of pool) {
    const observed = simulate(entry, stats, preparedItem);
    const {id, attacker, defender, move} = entry;
    if (attacker.md || defender.md) {
      records[id] = observed;
      continue;
    }
    const q = resolve(attacker, defender, move);
    const rolls = Array.isArray(q.rolls) ? q.rolls : Array(16).fill(q.rolls);
    assert.deepEqual(observed, [
      q.attacker.types, q.defender.types, q.move.type, q.move.category, q.move.spread, q.hp, rolls,
    ], id);
  }
  const data = path.join(__dirname, '../src/md-rolls.json');
  if (process.argv.includes('--write')) {
    const rows = Object.entries(records).map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`);
    fs.writeFileSync(data, `{\n${rows.join(',\n')}\n}\n`);
  } else {
    assert.deepEqual(JSON.parse(fs.readFileSync(data, 'utf8')), records);
  }
  console.log(`M-D set legality: ${roster.length}/${roster.length}. Damage rolls: ${pool.length * 16}/${pool.length * 16}.`);
}

verify().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
