import {calculate, Field, Generations, Move, Pokemon, toID} from '@smogon/calc';
import {roster, stats} from './roster.js';
import mdRolls from './md-rolls.json' with {type: 'json'};

export const QUESTION_COUNT = 10;
export const MAX_GUESS = 2000; // 200% or more, in tenths of a percentage point.
const champions = Generations.get(0);

export function combatant(set) {
  return new Pokemon(champions, set.name, {
    level: 50,
    nature: set.nature,
    ability: set.ability,
    abilityOn: set.ability === 'Intimidate',
    item: set.item,
    // For Champions, the package's legacy evs argument carries SP directly.
    evs: Object.fromEntries(stats.map((key, index) => [key, set.sp[index]])),
  });
}

export function resolve(attacker, defender, attack) {
  const user = combatant(attacker);
  const target = combatant(defender);
  const move = new Move(champions, attack.name);
  const spread = ['allAdjacent', 'allAdjacentFoes'].includes(move.target);
  const terrain = attacker.terrain ?? defender.terrain;
  const field = new Field({gameType: 'Doubles', terrain});
  const result = calculate(champions, user, target, move, field);
  const [min, max] = result.range();
  return question(attacker, defender, attack, {
    hp: target.maxHP(), min, max, rolls: result.damage,
    attackerTypes: user.types, defenderTypes: target.types,
    type: result.move.type, category: move.category, spread,
  });
}

const questionId = (attacker, defender, move) => [attacker.name, defender.name, move.name].join('/');

export function preparedItem(attacker, defender) {
  if (attacker.item === 'Weakness Policy') return {label: '攻撃・特攻＋2'};
  if (attacker.item === 'Mirror Herb' && defender.ability !== 'Special Order') {
    return {label: '攻撃＋2'};
  }
}

function question(attacker, defender, move, result) {
  const {hp, min, max, rolls, attackerTypes, defenderTypes, type, category, spread} = result;
  return {
    id: questionId(attacker, defender, move),
    attacker: {...attacker, types: attackerTypes, preparedItem: preparedItem(attacker, defender)},
    defender: {...defender, types: defenderTypes},
    move: {...move, type, category, spread},
    terrain: attacker.terrain ?? defender.terrain, hp, min, max, rolls,
    low: Math.round(min * 1000 / hp), high: Math.round(max * 1000 / hp),
  };
}

export function matchups() {
  return roster.flatMap(attacker => roster.filter(defender => defender !== attacker)
    // Avoid the ordering dependency between Mega Evolution and Intimidate.
    .filter(defender => !(attacker.mega || defender.mega) ||
      ![attacker, defender].some(set => set.ability === 'Intimidate'))
    .flatMap(defender => attacker.moves.map(move => ({
      id: questionId(attacker, defender, move), attacker, defender, move,
    }))));
}

export function createPool() {
  return matchups().map(({id, attacker, defender, move}) => {
    if (!attacker.md && !defender.md) return resolve(attacker, defender, move);
    const data = mdRolls[id];
    if (!data) throw new Error(`Missing verified M-D rolls: ${id}`);
    const [attackerTypes, defenderTypes, type, category, spread, hp, rolls] = data;
    return question(attacker, defender, move, {
      attackerTypes, defenderTypes, type, category, spread, hp, rolls,
      min: rolls[0], max: rolls[rolls.length - 1],
    });
  });
}

export function createRound(pool, random = Math.random) {
  const candidates = [...pool];
  for (let i = 0; i < QUESTION_COUNT; i++) {
    const j = i + Math.floor(random() * (candidates.length - i));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  return candidates.slice(0, QUESTION_COUNT);
}

export function grade(guess, {low, high}) {
  const error = guess === MAX_GUESS ? Math.max(guess - high, 0) : Math.max(low - guess, guess - high, 0);
  return {error, scoreTenths: Math.max(0, 1000 - error)};
}

export function validateRoster() {
  for (const set of roster) {
    if (set.sp.some(value => !Number.isInteger(value) || value < 0 || value > 32) ||
        set.sp.reduce((sum, value) => sum + value, 0) !== 66) {
      throw new Error(`Invalid SP: ${set.name}`);
    }
    if (!set.label || !set.abilityLabel || !set.itemLabel || !set.natureLabel ||
        set.moves.some(move => !move.label)) throw new Error(`Missing translation: ${set.name}`);
    if (set.md) continue; // M-D sets are checked with the corresponding simulator data.
    for (const [data, names] of [
      [champions.species, [set.name]], [champions.abilities, [set.ability]],
      [champions.items, [set.item]], [champions.natures, [set.nature]],
      [champions.moves, set.moves.map(move => move.name)],
    ]) {
      for (const name of names) {
        if (!data.get(toID(name))) throw new Error(`Missing Champions data: ${name}`);
      }
    }
  }
}
