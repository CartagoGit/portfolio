import type { ILocale } from '../../../domain/types.interface';
import type { IArcadeCopyKey } from '../../../lang/arcade.translation';

/**
 * The copy of the seventh arcade game, in every locale the portfolio ships.
 *
 * The six first games read their copy from `src/lang/arcade.translation.ts`,
 * which is the corpus the whole application shares. The seventh game lives
 * in a slice that owns `src/pages/demos/arcade/**` and nothing else, so its
 * copy lives here instead of in a file this slice does not own: the strings
 * are the same kind of strings, they are translated in the same twenty
 * locales, and they are resolved by the same pipe and the same locale
 * signal, so a visitor reads them exactly as they read the rest of the
 * arcade.
 *
 * The panel description is here for the same reason. The corpus says the
 * arcade holds six mini-games, and the arcade holds seven since this game
 * arrived; a panel that says six next to seven tabs is a panel that lies.
 */
export const ARCADE_LOCAL_COPY_KEYS = [
	'lunarRover',
	'lunarRoverDetail',
	'panelDetail',
	'ore',
	'boulder',
	'again',
] as const;

/** A copy key this slice owns. */
export type IArcadeLocalCopyKey = (typeof ARCADE_LOCAL_COPY_KEYS)[number];

/** Every key the arcade can print, wherever the string comes from. */
export type IArcadeTextKey = IArcadeCopyKey | IArcadeLocalCopyKey;

type IArcadeLocalCopyValues = readonly string[] & {
	readonly length: typeof ARCADE_LOCAL_COPY_KEYS.length;
};

type IArcadeLocalCopyMap = Readonly<Record<IArcadeLocalCopyKey, string>>;

function defineLocalCopy(values: IArcadeLocalCopyValues): IArcadeLocalCopyMap {
	return Object.fromEntries(
		ARCADE_LOCAL_COPY_KEYS.map((key, index) => [key, values[index] ?? key])
	) as unknown as IArcadeLocalCopyMap;
}

const en = defineLocalCopy([
	'Lunar rover',
	'Drive the rover over a real 3D plain: collect ore, blast boulders and dodge the meteorites.',
	'Seven score-driven mini-games with keyboard, pointer and touch controls.',
	'Ore collected',
	'Boulder destroyed',
	'Play again',
] as const);

const es = defineLocalCopy([
	'Vehículo lunar',
	'Conduce el vehículo por una llanura 3D real: recoge mineral, destruye rocas y esquiva los meteoritos.',
	'Siete minijuegos con puntuación y controles de teclado, puntero y pantalla táctil.',
	'Mineral recogido',
	'Roca destruida',
	'Jugar otra vez',
] as const);

const fr = defineLocalCopy([
	'Rover lunaire',
	'Conduisez le rover sur une plaine 3D réelle : ramassez du minerai, détruisez les rochers et esquivez les météorites.',
	'Sept mini-jeux à score avec commandes clavier, pointeur et tactiles.',
	'Minerai récupéré',
	'Rocher détruit',
	'Rejouer',
] as const);

const de = defineLocalCopy([
	'Mondrover',
	'Fahre den Rover über eine echte 3D-Ebene: sammle Erz, sprenge Felsen und weiche den Meteoriten aus.',
	'Sieben punktebasierte Minispiele mit Tastatur-, Maus- und Touchsteuerung.',
	'Erz gesammelt',
	'Felsen zerstört',
	'Nochmal spielen',
] as const);

const it = defineLocalCopy([
	'Rover lunare',
	'Guida il rover su una pianura 3D reale: raccogli minerale, distruggi i massi e schiva le meteoriti.',
	'Sette minigiochi con punteggio e controlli da tastiera, puntatore e tocco.',
	'Minerale raccolto',
	'Masso distrutto',
	'Gioca ancora',
] as const);

const ptPt = defineLocalCopy([
	'Rover lunar',
	'Conduz o rover por uma planície 3D real: recolhe minério, destrói rochas e esquiva os meteoritos.',
	'Sete minijogos com pontuação e controlos de teclado, ponteiro e toque.',
	'Minério recolhido',
	'Rocha destruída',
	'Jogar outra vez',
] as const);

const ptBr = defineLocalCopy([
	'Rover lunar',
	'Dirija o rover por uma planície 3D real: colete minério, destrua rochas e desvie dos meteoritos.',
	'Sete minijogos com pontuação e controles de teclado, ponteiro e toque.',
	'Minério coletado',
	'Rocha destruída',
	'Jogar de novo',
] as const);

const ru = defineLocalCopy([
	'Луноход',
	'Ведите луноход по настоящей 3D-равнине: собирайте руду, разбивайте валуны и уклоняйтесь от метеоритов.',
	'Семь мини-игр с очками и управлением с клавиатуры, указателя и сенсорного экрана.',
	'Руда собрана',
	'Валун разбит',
	'Сыграть ещё раз',
] as const);

const uk = defineLocalCopy([
	'Місяцехід',
	'Ведіть місяцехід справжньою 3D-рівниною: збирайте руду, розбивайте валуни й ухиляйтеся від метеоритів.',
	'Сім міні-ігор з очками та керуванням із клавіатури, вказівника й сенсорного екрана.',
	'Руду зібрано',
	'Валун розбито',
	'Зіграти ще раз',
] as const);

const pl = defineLocalCopy([
	'Łazik księżycowy',
	'Prowadź łazik po prawdziwej równinie 3D: zbieraj rudę, niszcz głazy i unikaj meteorytów.',
	'Siedem minigier z punktacją i sterowaniem z klawiatury, wskaźnika i dotyku.',
	'Ruda zebrana',
	'Głaz zniszczony',
	'Zagraj ponownie',
] as const);

const hr = defineLocalCopy([
	'Mjesečev rover',
	'Vozite rover pravom 3D ravnicom: skupljajte rudu, razbijajte stijene i izbjegavajte meteore.',
	'Sedam minigara s bodovima i upravljanjem tipkovnicom, pokazivačem i dodirom.',
	'Ruda skupljena',
	'Stijena razbijena',
	'Igraj ponovno',
] as const);

const tr = defineLocalCopy([
	'Ay aracı',
	'Aracı gerçek bir 3B düzlükte sürün: cevher toplayın, kayaları parçalayın ve meteorlardan kaçının.',
	'Klavye, işaretçi ve dokunmatik kontrollerle yedi puanlı mini oyun.',
	'Cevher toplandı',
	'Kaya parçalandı',
	'Tekrar oyna',
] as const);

const ar = defineLocalCopy([
	'المركبة القمرية',
	'قُد المركبة فوق سهل ثلاثي الأبعاد حقيقي: اجمع الخام، فجّر الصخور وتفادَ النيازك.',
	'سبع ألعاب مصغرة بالنقاط مع تحكم بلوحة المفاتيح والمؤشر واللمس.',
	'تم جمع الخام',
	'تم تدمير الصخرة',
	'العب مرة أخرى',
] as const);

const hi = defineLocalCopy([
	'चंद्र रोवर',
	'रोवर को असली 3D मैदान पर चलाएँ: अयस्क बटोरें, चट्टानें तोड़ें और उल्कापिंडों से बचें।',
	'कीबोर्ड, पॉइंटर और टच नियंत्रण वाले सात स्कोर आधारित मिनी-गेम।',
	'अयस्क बटोरा गया',
	'चट्टान नष्ट',
	'फिर से खेलें',
] as const);

const bn = defineLocalCopy([
	'চন্দ্র রোভার',
	'রোভারটি সত্যিকারের 3D সমভূমিতে চালান: আকরিক সংগ্রহ করুন, পাথর ভাঙুন এবং উল্কাপিণ্ড এড়িয়ে চলুন।',
	'কীবোর্ড, পয়েন্টার ও টাচ নিয়ন্ত্রণসহ সাতটি স্কোরভিত্তিক মিনি-গেম।',
	'আকরিক সংগৃহীত',
	'পাথর ধ্বংস',
	'আবার খেলুন',
] as const);

const zhCn = defineLocalCopy([
	'月球车',
	'在真正的 3D 平原上驾驶月球车：采集矿石、击碎巨石并躲避陨石。',
	'七款带计分的迷你游戏，支持键盘、指针和触控操作。',
	'已采集矿石',
	'巨石已击碎',
	'再玩一次',
] as const);

const zhTw = defineLocalCopy([
	'月球車',
	'在真正的 3D 平原上駕駛月球車：採集礦石、擊碎巨石並閃避隕石。',
	'七款計分迷你遊戲，支援鍵盤、指標與觸控操作。',
	'已採集礦石',
	'巨石已擊碎',
	'再玩一次',
] as const);

const ja = defineLocalCopy([
	'月面ローバー',
	'本物の3D平原でローバーを走らせ、鉱石を集め、岩を砕き、隕石を避けましょう。',
	'キーボード、ポインター、タッチ操作に対応した7つのスコア制ミニゲーム。',
	'鉱石を収集',
	'岩を破壊',
	'もう一度プレイ',
] as const);

const ko = defineLocalCopy([
	'달 로버',
	'실제 3D 평원에서 로버를 몰아 광석을 모으고, 바위를 부수고, 운석을 피하세요.',
	'키보드, 포인터, 터치 조작을 지원하는 일곱 가지 점수 미니게임.',
	'광석 수집',
	'바위 파괴',
	'다시 플레이',
] as const);

const id = defineLocalCopy([
	'Rover bulan',
	'Kemudikan rover di dataran 3D nyata: kumpulkan bijih, hancurkan batu, dan hindari meteorit.',
	'Tujuh minigame berbasis skor dengan kontrol keyboard, penunjuk, dan sentuh.',
	'Bijih terkumpul',
	'Batu hancur',
	'Main lagi',
] as const);

/** The copy of the seventh game, by locale. */
export const ARCADE_LOCAL_COPY = {
	en,
	es,
	fr,
	de,
	it,
	'pt-PT': ptPt,
	'pt-BR': ptBr,
	ru,
	uk,
	pl,
	hr,
	tr,
	ar,
	hi,
	bn,
	'zh-CN': zhCn,
	'zh-TW': zhTw,
	ja,
	ko,
	id,
} satisfies Readonly<Record<ILocale, IArcadeLocalCopyMap>>;

/** Says whether a key is one this slice owns. */
export function isArcadeLocalCopyKey(
	key: string
): key is IArcadeLocalCopyKey {
	return (ARCADE_LOCAL_COPY_KEYS as readonly string[]).includes(key);
}

/** Reads a key of this slice in a locale, with English as the fallback. */
export function arcadeLocalCopy(
	locale: ILocale,
	key: IArcadeLocalCopyKey
): string {
	return ARCADE_LOCAL_COPY[locale]?.[key] ?? en[key];
}
