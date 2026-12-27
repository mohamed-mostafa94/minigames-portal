// What every building costs, what it makes, and who works it. The numbers set the pace of a
// game: a working castle in ten minutes, a first enemy attack at about eight.
export const RES = {
    gold: { ar: 'ذهب', icon: '🪙' },
    wood: { ar: 'خشب', icon: '🪵' },
    clay: { ar: 'طين', icon: '🟫' },
    bricks: { ar: 'طوب', icon: '🧱' },
    iron: { ar: 'حديد', icon: '⛏️' },
    wheat: { ar: 'قمح', icon: '🌾' },
    flour: { ar: 'دقيق', icon: '🥡' },
    bread: { ar: 'خبز', icon: '🍞' },
    meat: { ar: 'لحم', icon: '🍖' },
    fish: { ar: 'سمك', icon: '🐟' },
    bow: { ar: 'أقواس', icon: '🏹' },
    spear: { ar: 'رماح', icon: '🔱' },
    sword: { ar: 'سيوف', icon: '🗡️' },
    veg: { ar: 'خضار', icon: '🍅' },
    horse: { ar: 'خيول', icon: '🐎' },
    firepot: { ar: 'قدور نار', icon: '🔥' }
};
export const FOODS = ['bread', 'meat', 'fish', 'veg'];
export const WEAPONS = ['bow', 'spear', 'sword', 'horse', 'firepot'];
// where each good is kept
export const STORE_OF = {
    wood: 'stockpile', clay: 'stockpile', bricks: 'stockpile', iron: 'stockpile', wheat: 'stockpile', flour: 'stockpile',
    bread: 'granary', meat: 'granary', fish: 'granary', veg: 'granary',
    bow: 'armory', spear: 'armory', sword: 'armory', horse: 'armory', firepot: 'armory'
};

// kind: { ar, w, d (cells of 2 m), cost, cat, job (the figure who works it), hp, ... }
export const DEF = {
    keep: { ar: 'القلعة', w: 6, d: 6, cost: {}, hp: 4000, cat: null, pop: 18, range: 18, dmg: 9, cd: 1.6 },
    campfire: { ar: 'نار المخيّم', w: 2, d: 2, cost: {}, hp: 0, cat: null },
    stockpile: { ar: 'المخزن', w: 4, d: 4, cost: { wood: 0 }, hp: 300, cat: 'castle', info: 'هنا الخشب والطين والطوب والحديد والقمح والدقيق.' },
    granary: { ar: 'مخزن الغلال', w: 3, d: 3, cost: { wood: 10 }, hp: 400, cat: 'castle', info: 'هنا الخبز واللحم والسمك اللي بياكله أهل القلعة.' },
    armory: { ar: 'مخزن السلاح', w: 3, d: 3, cost: { wood: 10, bricks: 6 }, hp: 500, cat: 'arms', info: 'هنا الأقواس والرماح والسيوف اللي بيتسلّح بيها الجنود.' },
    worship: { ar: 'مسجد', w: 3, d: 3, cost: { wood: 10, bricks: 20 }, hp: 600, cat: 'castle' },
    house: { ar: 'بيت', w: 2, d: 2, cost: { wood: 6 }, hp: 200, cat: 'castle', pop: 8, info: 'كل بيت بيسكّن ٨ أشخاص زيادة.' },
    wall: { ar: 'سور', w: 1, d: 1, cost: { bricks: 1 }, hp: 450, cat: 'castle', line: true, info: 'اضغط على أول السور وبعدين على آخره.' },
    tower: { ar: 'برج', w: 2, d: 2, cost: { bricks: 12 }, hp: 1400, cat: 'castle', range: 19, dmg: 8, cd: 1.6, info: 'بيرمي سهام على أي عدو قريب.' },
    mangonel: { ar: 'منجنيق', w: 2, d: 2, cost: { wood: 40, bricks: 10, iron: 4 }, hp: 700, cat: 'castle', range: 36, dmg: 45, cd: 6.5, heavy: 'stone' },
    shipyard: { ar: 'ترسانة السفن', w: 3, d: 3, cost: { wood: 60, bricks: 10, iron: 2 }, hp: 600, cat: 'castle', need: 'shore' },
    mangtower: { ar: 'برج المنجنيق', w: 3, d: 3, cost: { bricks: 30, wood: 40, iron: 6 }, hp: 2400, cat: 'castle', range: 44, dmg: 50, cd: 6.5, heavy: 'stone', lift: 5.2 },
    volleytower: { ar: 'برج السهام التقيلة', w: 3, d: 3, cost: { bricks: 30, wood: 30, iron: 4 }, hp: 2400, cat: 'castle', range: 31, dmg: 9, cd: 4.5, heavy: 'volley', lift: 5.2 },
    ballista: { ar: 'قوس ثقيل', w: 2, d: 2, cost: { wood: 30, iron: 4 }, hp: 600, cat: 'castle', range: 30, dmg: 55, cd: 4.2, heavy: 'bolt' },
    moat: { ar: 'خندق', w: 1, d: 1, cost: { wood: 1 }, hp: 0, cat: 'castle', line: true, moat: true },
    bridge: { ar: 'جسر', w: 1, d: 1, cost: { wood: 4 }, hp: 500, cat: 'castle', line: true, bridge: true },
    gate: { ar: 'بوابة', w: 2, d: 2, cost: { bricks: 14 }, hp: 1600, cat: 'castle', gate: true, info: 'جنودك بيعدّوا منها، والعدو لازم يكسرها.' },
    woodcutter: { ar: 'حطّاب', w: 2, d: 2, cost: {}, max: 10, hp: 150, cat: 'res', job: 'woodcutter', out: 'wood', info: 'بيقطع الشجر القريب وبيودّي الخشب للمخزن.' },
    claypit: { ar: 'حفرة طين', w: 2, d: 2, cost: { wood: 5 }, hp: 150, cat: 'res', job: 'digger', out: 'clay', need: 'clay', info: 'لازم تتبني على الأرض الحمرا جنب المية.' },
    kiln: { ar: 'مصنع الطوب', w: 2, d: 2, cost: { wood: 15 }, hp: 250, cat: 'res', job: 'craftsman', inp: { clay: 2 }, out: 'bricks', outN: 4, time: 9, info: 'بيحرق الطين ويطلّع طوب للسور والأبراج.' },
    mine: { ar: 'منجم حديد', w: 2, d: 2, cost: { wood: 20 }, hp: 250, cat: 'res', job: 'digger', out: 'iron', need: 'iron', info: 'لازم يتبني على صخر التل.' },
    garden: { ar: 'مزرعة خضار', w: 3, d: 3, cost: { wood: 8 }, hp: 120, cat: 'food', job: 'farmer', out: 'veg' },
    khan: { ar: 'خان القوافل', w: 3, d: 3, cost: { wood: 40, bricks: 20 }, hp: 500, cat: 'castle' },
    dock: { ar: 'مرسى صيد', w: 2, d: 2, cost: { wood: 30 }, hp: 200, cat: 'food', job: 'fisher', out: 'fish', need: 'shore' },
    sheepfold: { ar: 'حظيرة غنم', w: 4, d: 4, cost: { wood: 20, bricks: 6 }, hp: 260, cat: 'food', job: 'farmer', out: 'meat' },
    farm: { ar: 'مزرعة قمح', w: 4, d: 4, cost: { wood: 10 }, hp: 150, cat: 'food', job: 'farmer', out: 'wheat', info: 'الفلاح بيزرع ويحصد ويودّي القمح للمخزن.' },
    mill: { ar: 'طاحونة', w: 2, d: 2, cost: { wood: 20 }, hp: 250, cat: 'food', job: 'peasant', inp: { wheat: 3 }, out: 'flour', outN: 3, time: 7, info: 'بتطحن القمح دقيق.' },
    bakery: { ar: 'مخبز', w: 2, d: 2, cost: { wood: 8, bricks: 4 }, hp: 200, cat: 'food', job: 'baker', inp: { flour: 1 }, out: 'bread', outN: 4, time: 8, info: 'بيخبز الدقيق عيش لمخزن الغلال.' },
    hunter: { ar: 'صيّاد', w: 2, d: 2, cost: { wood: 5 }, hp: 150, cat: 'food', job: 'hunter', out: 'meat', info: 'بيصطاد الغزلان ويجيب لحم.' },
    fisher: { ar: 'صيّاد سمك', w: 2, d: 2, cost: { wood: 6 }, hp: 150, cat: 'food', job: 'fisher', out: 'fish', need: 'shore', info: 'لازم يتبني على شط البحيرة أو النهر.' },
    bowyer: { ar: 'صانع الأقواس', w: 2, d: 2, cost: { wood: 15 }, hp: 200, cat: 'arms', job: 'craftsman', inp: { wood: 2 }, out: 'bow', outN: 2, time: 8, info: 'بيعمل أقواس من الخشب.' },
    spearmaker: { ar: 'صانع الرماح', w: 2, d: 2, cost: { wood: 15 }, hp: 200, cat: 'arms', job: 'craftsman', inp: { wood: 2 }, out: 'spear', outN: 2, time: 7, info: 'بيعمل رماح من الخشب.' },
    smith: { ar: 'الحدّاد', w: 2, d: 2, cost: { wood: 15, bricks: 10 }, hp: 250, cat: 'arms', job: 'craftsman', inp: { iron: 1 }, out: 'sword', outN: 1, time: 12, info: 'بيعمل سيوف من الحديد.' },
    stable: { ar: 'إسطبل', w: 3, d: 2, cost: { wood: 25 }, hp: 300, cat: 'arms', job: 'farmer', inp: { wheat: 2 }, out: 'horse', outN: 1, time: 14 },
    potter: { ar: 'صانع قدور النار', w: 2, d: 2, cost: { wood: 15, bricks: 6 }, hp: 220, cat: 'arms', job: 'craftsman', inp: { clay: 1 }, out: 'firepot', outN: 2, time: 8 },
    barracks: { ar: 'الثكنة', w: 4, d: 3, cost: { wood: 20, bricks: 20 }, hp: 900, cat: 'arms', info: 'هنا بتدرّب الجنود من الفلاحين والسلاح.' }
};
export const CATS = [
    { id: 'castle', ar: 'القلعة' },
    { id: 'res', ar: 'الموارد' },
    { id: 'food', ar: 'الطعام' },
    { id: 'arms', ar: 'السلاح' },
    { id: 'army', ar: 'الجيش' }
];
// soldiers: what each costs, and how he fights
export const TROOPS = {
    spear: { ar: 'رمّاح', weapon: 'spear', gold: 0, hp: 70, dmg: 10, range: 1.7, cd: 1.1, speed: 2.7, fig: { ay: 'ay-spear', cr: 'cr-spear' } },
    archer: { ar: 'رامي', weapon: 'bow', gold: 0, hp: 50, dmg: 8, range: 16, cd: 1.7, speed: 2.7, ranged: true, fig: { ay: 'ay-archer', cr: 'cr-archer' } },
    sword: { ar: 'سيّاف', weapon: 'sword', gold: 0, hp: 130, dmg: 17, range: 1.5, cd: 1.25, speed: 2.2, fig: { ay: 'ay-sword', cr: 'cr-sword' } },
    slinger: { ar: 'مقلاعجي', cost: { bricks: 2 }, hp: 45, dmg: 7, range: 14, cd: 1.4, speed: 3.0, ranged: true, shot: 'pebble', fig: { ay: 'ay-slinger', cr: 'cr-slinger' } },
    cav: { ar: 'فارس', cost: { horse: 1, spear: 1 }, hp: 180, dmg: 19, range: 2.1, cd: 1.15, speed: 5.4, mounted: true, fig: { ay: 'ay-cav', cr: 'cr-cav' } },
    naft: { ar: 'رامي النار', cost: { firepot: 1 }, hp: 55, dmg: 16, range: 13, minR: 3, cd: 3.2, speed: 2.7, ranged: true, heavy: 'fire', fig: { ay: 'ay-naft', cr: 'cr-naft' } },
    assassin: { ar: 'الحشّاش', cost: { sword: 1, iron: 2 }, hp: 90, dmg: 32, range: 1.4, cd: 0.85, speed: 4.2, fig: { ay: 'assassin', cr: 'assassin' } },
    mangonel: { ar: 'منجنيق متحرّك', siege: true, model: 'cartMangonel', heavy: 'stone', cost: { wood: 40, iron: 4 }, hp: 260, dmg: 40, range: 34, minR: 8, cd: 6.5, speed: 1.3, ranged: true, fig: { ay: 'craftsman', cr: 'craftsman' } },
    ram: { ar: 'كبش', siege: true, model: 'ram', breach: 'ram', cost: { wood: 35, iron: 4 }, hp: 650, dmg: 0, bdmg: 110, range: 3, cd: 2.4, speed: 1.1, fig: { ay: 'craftsman', cr: 'craftsman' } },
    siegetower: { ar: 'برج حصار', siege: true, model: 'siegetower', breach: 'tower', heavy: 'volley', cost: { wood: 60, iron: 6 }, hp: 900, dmg: 8, range: 22, minR: 2, cd: 3.4, speed: 0.9, ranged: true, fig: { ay: 'craftsman', cr: 'craftsman' } },
    ladder: { ar: 'سلالم', siege: true, model: 'ladder', breach: 'ladder', cost: { wood: 12 }, hp: 90, dmg: 0, range: 3, cd: 3, speed: 1.6, fig: { ay: 'peasant', cr: 'peasant' } },
    springald: { ar: 'منجنيق السهام', siege: true, model: 'springald', heavy: 'volley', cost: { wood: 30, iron: 2 }, hp: 200, dmg: 9, range: 26, minR: 4, cd: 4.5, speed: 1.5, ranged: true, fig: { ay: 'craftsman', cr: 'craftsman' } },
    ballista: { ar: 'قوس ثقيل متحرّك', siege: true, model: 'cartBallista', heavy: 'bolt', cost: { wood: 30, iron: 4 }, hp: 220, dmg: 55, range: 30, minR: 3, cd: 4.2, speed: 1.5, ranged: true, fig: { ay: 'craftsman', cr: 'craftsman' } },
    lord: { ar: 'القائد', hp: 1000, dmg: 24, range: 1.6, cd: 1.0, speed: 2.4, fig: { ay: 'ay-lord', cr: 'cr-lord' } }
};
export const SIDES = {
    ay: { ar: 'الأيوبيون', lord: 'صلاح الدين', color: '#2f5a3a', text: 'جيش صلاح الدين: حجر رملي وقباب وسيوف مقوّسة.' },
    cr: { ar: 'الصليبيون', lord: 'ريتشارد قلب الأسد', color: '#8e2a20', text: 'جيش الفرنجة: حجر جيري وقرميد أحمر وفرسان بالدروع.' }
};
export const TAX = [
    { ar: 'من غير ضرايب', gold: 0, pop: 3 },
    { ar: 'ضرايب عادية', gold: 0.5, pop: -2 },
    { ar: 'ضرايب عالية', gold: 1.0, pop: -6 }
];
