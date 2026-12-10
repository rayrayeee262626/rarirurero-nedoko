// Pokémon Showdown VGC 2026 Reg M-D. Spreads are practice sets, not usage statistics.
export const mdMoves = {
  'Tri Attack': 'トライアタック', 'Ice Beam': 'れいとうビーム',
  'Aura Sphere': 'はどうだん', 'Luster Purge': 'ラスターパージ',
  'Mist Ball': 'ミストボール', 'Heat Wave': 'ねっぷう', 'Earth Power': 'だいちのちから',
  'Magma Storm': 'マグマストーム', 'Thunderbolt': '10まんボルト',
  'Power Gem': 'パワージェム', 'Stone Edge': 'ストーンエッジ',
  'Body Press': 'ボディプレス', 'Heavy Slam': 'ヘビーボンバー',
  'Energy Ball': 'エナジーボール', 'Dragon Energy': 'ドラゴンエナジー',
  'Scald': 'ねっとう', 'Muddy Water': 'だくりゅう', 'Hydro Pump': 'ハイドロポンプ',
  'Dark Pulse': 'あくのはどう', 'Liquidation': 'アクアブレイク',
  'Poison Jab': 'どくづき', 'Facade': 'からげんき', 'Knock Off': 'はたきおとす',
  'Brave Bird': 'ブレイブバード', 'Rock Slide': 'いわなだれ',
  'Sludge Bomb': 'ヘドロばくだん', 'Drain Punch': 'ドレインパンチ',
};

const special = [2, 0, 0, 32, 0, 32];
const bulkySpecial = [32, 0, 0, 32, 2, 0];
const physical = [2, 32, 0, 0, 0, 32];
const bulkyPhysical = [32, 32, 2, 0, 0, 0];
const bulk = [32, 0, 32, 0, 2, 0];

// Last column optionally identifies a visible battle state applied by the simulator.
export const mdSets = [
  ['Porygon-Z', 'ポリゴンZ', 'Adaptability', 'てきおうりょく', 'Choice Specs', 'こだわりメガネ', 'Modest', special, ['Tri Attack', 'Ice Beam']],
  ['Grumpig', 'ブーピッグ', 'Thick Fat', 'あついしぼう', 'Assault Vest', 'とつげきチョッキ', 'Modest', bulkySpecial, ['Psychic']],
  ['Flygon', 'フライゴン', 'Levitate', 'ふゆう', 'Choice Band', 'こだわりハチマキ', 'Jolly', physical, ['Earthquake', 'Dragon Claw']],
  ['Zangoose', 'ザングース', 'Toxic Boost', 'どくぼうそう', 'Toxic Orb', 'どくどくだま', 'Jolly', physical, ['Facade', 'Close Combat'], 'tox'],
  ['Seviper', 'ハブネーク', 'Infiltrator', 'すりぬけ', 'Life Orb', 'いのちのたま', 'Modest', bulkySpecial, ['Sludge Bomb']],
  ['Kecleon', 'カクレオン', 'Color Change', 'へんしょく', 'Sitrus Berry', 'オボンのみ', 'Adamant', bulkyPhysical, ['Shadow Ball']],
  ['Regirock', 'レジロック', 'Clear Body', 'クリアボディ', 'Weakness Policy', 'じゃくてんほけん', 'Impish', bulk, ['Rock Slide', 'Body Press']],
  ['Regice', 'レジアイス', 'Clear Body', 'クリアボディ', 'Assault Vest', 'とつげきチョッキ', 'Modest', bulkySpecial, ['Ice Beam', 'Thunderbolt']],
  ['Registeel', 'レジスチル', 'Clear Body', 'クリアボディ', 'Leftovers', 'たべのこし', 'Impish', bulk, ['Body Press', 'Heavy Slam']],
  ['Latias', 'ラティアス', 'Levitate', 'ふゆう', 'Sitrus Berry', 'オボンのみ', 'Timid', special, ['Mist Ball']],
  ['Latias-Mega', 'メガラティアス', 'Levitate', 'ふゆう', 'Latiasite', 'ラティアスナイト', 'Timid', special, ['Mist Ball', 'Draco Meteor']],
  ['Latios', 'ラティオス', 'Levitate', 'ふゆう', 'Choice Specs', 'こだわりメガネ', 'Timid', special, ['Luster Purge', 'Draco Meteor']],
  ['Latios-Mega', 'メガラティオス', 'Levitate', 'ふゆう', 'Latiosite', 'ラティオスナイト', 'Timid', special, ['Luster Purge', 'Aura Sphere']],
  ['Heatran', 'ヒードラン', 'Flash Fire', 'もらいび', 'Assault Vest', 'とつげきチョッキ', 'Modest', bulkySpecial, ['Heat Wave', 'Earth Power']],
  ['Heatran-Mega', 'メガヒードラン', 'Water Compaction', 'みずがため', 'Heatranite', 'ヒードラナイト', 'Modest', bulkySpecial, ['Magma Storm', 'Earth Power']],
  ['Regigigas', 'レジギガス', 'Slow Start', 'スロースタート', 'Mirror Herb', 'ものまねハーブ', 'Adamant', bulkyPhysical, ['Heavy Slam']],
  ['Cryogonal', 'フリージオ', 'Levitate', 'ふゆう', 'Assault Vest', 'とつげきチョッキ', 'Modest', bulkySpecial, ['Ice Beam']],
  ['Cobalion', 'コバルオン', 'Justified', 'せいぎのこころ', 'Adrenaline Orb', 'ビビりだま', 'Jolly', physical, ['Close Combat', 'Iron Head']],
  ['Terrakion', 'テラキオン', 'Justified', 'せいぎのこころ', 'Choice Band', 'こだわりハチマキ', 'Jolly', physical, ['Close Combat', 'Rock Slide']],
  ['Virizion', 'ビリジオン', 'Justified', 'せいぎのこころ', 'Assault Vest', 'とつげきチョッキ', 'Jolly', physical, ['Close Combat']],
  ['Greninja-Bond', 'ゲッコウガ（きずなへんげ）', 'Battle Bond', 'きずなへんげ', 'Life Orb', 'いのちのたま', 'Timid', special, ['Dark Pulse', 'Hydro Pump']],
  ['Regieleki', 'レジエレキ', 'Transistor', 'トランジスタ', 'Choice Specs', 'こだわりメガネ', 'Timid', special, ['Thunderbolt']],
  ['Regidrago', 'レジドラゴ', "Dragon's Maw", 'りゅうのあぎと', 'Choice Specs', 'こだわりメガネ', 'Modest', bulkySpecial, ['Dragon Energy', 'Draco Meteor']],
  ['Grafaiai', 'タギングル', 'Prankster', 'いたずらごころ', 'Sitrus Berry', 'オボンのみ', 'Jolly', physical, ['Poison Jab']],
  ['Flamigo', 'カラミンゴ', 'Scrappy', 'きもったま', 'Choice Band', 'こだわりハチマキ', 'Jolly', physical, ['Close Combat', 'Brave Bird']],
  ['Dondozo', 'ヘイラッシャ', 'Unaware', 'てんねん', 'Leftovers', 'たべのこし', 'Adamant', bulkyPhysical, ['Liquidation', 'Heavy Slam']],
  ['Tatsugiri', 'シャリタツ（そったすがた）', 'Commander', 'しれいとう', 'Choice Scarf', 'こだわりスカーフ', 'Timid', special, ['Muddy Water']],
  ['Tatsugiri-Droopy', 'シャリタツ（たれたすがた）', 'Commander', 'しれいとう', 'Choice Scarf', 'こだわりスカーフ', 'Timid', special, ['Muddy Water']],
  ['Tatsugiri-Stretchy', 'シャリタツ（のびたすがた）', 'Commander', 'しれいとう', 'Choice Scarf', 'こだわりスカーフ', 'Timid', special, ['Muddy Water']],
  ['Tatsugiri-Curly-Mega', 'メガシャリタツ（そったすがた）', 'Special Order', 'とくじょう', 'Tatsugirinite', 'シャリタツナイト', 'Modest', special, ['Muddy Water', 'Draco Meteor']],
  ['Tatsugiri-Droopy-Mega', 'メガシャリタツ（たれたすがた）', 'Special Order', 'とくじょう', 'Tatsugirinite', 'シャリタツナイト', 'Modest', special, ['Muddy Water', 'Draco Meteor']],
  ['Tatsugiri-Stretchy-Mega', 'メガシャリタツ（のびたすがた）', 'Special Order', 'とくじょう', 'Tatsugirinite', 'シャリタツナイト', 'Modest', special, ['Muddy Water', 'Draco Meteor']],
  ['Conkeldurr', 'ローブシン', 'Guts', 'こんじょう', 'Flame Orb', 'かえんだま', 'Adamant', bulkyPhysical, ['Drain Punch', 'Facade'], 'brn'],
];
