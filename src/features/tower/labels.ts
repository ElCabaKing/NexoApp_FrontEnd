import type { BoonKey, Character, EventKey, FoeKey, Move, RelicKey } from './engine/content';
import type { Foe, Happening, Node, Run } from './engine/run';

/** Spanish texts of the tower. Their numbers repeat those of ./engine. */

export const FOE_NAMES: Record<FoeKey, string> = {
  GOBLIN: 'Trasgo',
  MORIA_ORC: 'Orco de Moria',
  WARG: 'Huargo',
  CAVE_TROLL: 'Troll de las cavernas',
  WATCHER: 'Guardián del Agua',
  WIGHT: 'Tumulario',
  MORGUL_ORC: 'Orco de Morgul',
  WHITE_WOLF: 'Lobo blanco',
  NAZGUL: 'Nazgûl',
  FELL_BEAST: 'Bestia alada',
  URUK_HAI: 'Uruk-hai',
  HARADRIM: 'Haradrim',
  SPIDERLING: 'Cría de Ella-Laraña',
  SHELOB: 'Ella-Laraña',
  MUMAK: 'Olifante',
  ANGBAND_ORC: 'Orco de Angband',
  WEREWOLF: 'Licántropo',
  DARK_SPIDER: 'Araña de Nan Dungortheb',
  CARCHAROTH: 'Carcharoth',
  GLAURUNG: 'Glaurung',
  BALROG: 'Balrog de Moria',
  WITCH_KING: 'Rey Brujo de Angmar',
  SAURON: 'Sauron',
  MORGOTH: 'Morgoth',
  UNGOLIANT: 'Ungoliant',
};

/** By week of the season. */
export const BOSSES = [
  {
    name: 'El Balrog',
    place: 'Las minas de Moria',
    trait: 'Cuando le queda la mitad de la vida, su fuego hiere a quien esté al frente cada turno.',
  },
  {
    name: 'El Rey Brujo',
    place: 'El reino de Angmar',
    trait: 'Ningún hombre puede matarlo: los ataques normales le hacen un 25 % menos de daño.',
  },
  {
    name: 'Sauron',
    place: 'La torre de Barad-dûr',
    trait: 'Cuando cae, vuelve a levantarse una vez. Si llevas el Anillo Único, golpea más fuerte.',
  },
  {
    name: 'Morgoth y Ungoliant',
    place: 'Las mazmorras de Angband',
    trait: 'Pelean juntos. Si cae uno, el otro se enfurece.',
  },
] as const;

export const SKILLS: Record<Character, { name: string; text: string }> = {
  ECL: { name: 'Carga de los Rohirrim', text: 'Golpea con 2,6 veces su fuerza.' },
  XX: { name: 'La Última Alianza', text: 'Golpea más fuerte cuanta menos vida le queda.' },
  BRYESTER: {
    name: 'Muro del Abismo de Helm',
    text: 'Golpea, levanta un escudo y debilita al enemigo 2 turnos.',
  },
  GHOST: { name: 'Capa élfica', text: 'Golpea y esquiva todo lo que venga este turno.' },
  EMAFAKE: { name: 'Espejo de Galadriel', text: 'Devuelve el ataque que prepara el enemigo.' },
  LEINIUS: { name: 'Luz de Eärendil', text: 'Golpea y cura 9 de vida a todo el equipo.' },
  PACMIN: { name: 'Segundo desayuno', text: 'Muerde fuerte y recupera el 65 % del daño.' },
  GOYO: {
    name: 'Siesta de Beorn',
    text: 'Duerme y se cura un poco. Su próximo ataque pega más del triple.',
  },
};

export const RELIC_TEXTS: Record<RelicKey, { name: string; text: string }> = {
  STING: { name: 'Dardo', text: 'Tus ataques hacen un 30 % más de daño a orcos y arañas.' },
  GLAMDRING: { name: 'Glamdring', text: 'Tu primer ataque de cada combate hace el doble.' },
  LEMBAS: { name: 'Pan de lembas', text: 'Después de cada combate, todos recuperan 6 de vida.' },
  GALADRIEL_PHIAL: {
    name: 'Frasco de Galadriel',
    text: 'Los enemigos empiezan débiles durante 2 turnos.',
  },
  HORN_OF_GONDOR: { name: 'Cuerno de Gondor', text: 'Empiezas cada combate con 2 más de valor.' },
  LORIEN_CLOAK: {
    name: 'Capa de Lórien',
    text: 'Quien entra al cambiar esquiva el siguiente golpe.',
  },
  GALADHRIM_BOW: {
    name: 'Arco de los Galadhrim',
    text: 'Cada ataque dispara una flecha extra con un cuarto de tu fuerza.',
  },
  GIMLI_AXE: {
    name: 'Hacha de Gimli',
    text: 'Un 25 % más de daño a enemigos con más de la mitad de la vida.',
  },
  BOROMIR_SHIELD: { name: 'Escudo de Boromir', text: 'Al cubrirte, devuelves el golpe.' },
  ATHELAS: { name: 'Athelas', text: 'Inmune a las heridas. Descansar cura un 15 % más.' },
  SHIRE_PIPE: { name: 'Pipa de la Comarca', text: 'Encuentras un 60 % más de oro.' },
  NARYA: { name: 'Narya, el anillo de fuego', text: 'Cada golpe deja una herida que quema.' },
  NENYA: { name: 'Nenya, el anillo de agua', text: 'Cada turno empieza con 3 de escudo.' },
  MITHRIL: { name: 'Cota de mithril', text: 'Cada golpe que recibes quita 2 menos.' },
  ANDURIL: { name: 'Andúril', text: 'Un 20 % más de fuerza.' },
  ONE_RING: {
    name: 'El Anillo Único',
    text: 'Un 40 % más de fuerza, pero quien esté al frente pierde 2 de vida por turno.',
  },
  PALANTIR: { name: 'Palantír', text: 'Las habilidades cuestan 1 menos de valor.' },
  SHADOWFAX: { name: 'Sombragrís', text: 'El primer cambio de cada turno es gratis.' },
  KINGS_BANNER: {
    name: 'Estandarte del Rey',
    text: 'Un 8 % más de fuerza por cada uno que siga en pie.',
  },
  VILYA: {
    name: 'Vilya, el anillo de aire',
    text: 'Guardas 2 más de valor y empiezas con 1 más.',
  },
};

export const BOON_TEXTS: Record<BoonKey, { name: string; text: string }> = {
  GALADRIEL_BLESSING: { name: 'Bendición de Galadriel', text: 'Un 15 % más de vida para todos.' },
  NARSIL_EDGE: { name: 'Filo de Narsil', text: 'Un 12 % más de ataque para todos.' },
  GANDALF_WISDOM: { name: 'Sabiduría de Gandalf', text: 'Empiezas cada subida con una reliquia.' },
  SMAUG_TREASURE: { name: 'Tesoro de Smaug', text: 'Empiezas cada subida con 100 más de oro.' },
  ROHIRRIM_VALOR: { name: 'Valor de los Rohirrim', text: 'Un punto más de valor al empezar.' },
  GONDOR_WALL: { name: 'Murallas de Gondor', text: 'Los golpes que recibes quitan menos.' },
  ELROND_COUNSEL: { name: 'Consejo de Elrond', text: 'Descansar cura un 20 % más.' },
  BILBO_LUCK: { name: 'Suerte de Bilbo', text: 'Eliges entre 4 reliquias en vez de 3.' },
  KINGS_HANDS: {
    name: 'Manos del rey',
    text: 'Después de cada combate, todos recuperan 5 de vida.',
  },
  EAGLES: {
    name: '¡Llegan las águilas!',
    text: 'Una vez por subida, rescatan al primero que caiga.',
  },
};

export const EVENT_TEXTS: Record<EventKey, { name: string; text: string; choices: string[] }> = {
  TOM_BOMBADIL: {
    name: 'Tom Bombadil',
    text: 'Una voz alegre canta entre los árboles y te invita a su casa.',
    choices: ['Cenar: todos recuperan un 30 %', 'Aprender su canción: 8 más de vida máxima'],
  },
  GOLLUM: {
    name: 'Acertijos en las tinieblas',
    text: 'Dos ojos pálidos te miran desde el agua. Quiere jugar, preciosso.',
    choices: [
      'Jugar: 60 % de ganar una reliquia rara; si pierdes, todos pierden un 20 %',
      'Robarle la pesca: 25 de oro',
    ],
  },
  ENTS: {
    name: 'La Cámara de los Ents',
    text: 'Bárbol lleva tres días decidiendo si eres un orco.',
    choices: [
      'Beber su agua: todos recuperan un 20 %',
      'Marchar con ellos: 1 más de ataque, pero pierden un 8 % de vida',
    ],
  },
  BARROW: {
    name: 'Las Quebradas de los Túmulos',
    text: 'Entre la niebla brilla el tesoro de un rey muerto.',
    choices: ['Tomar una reliquia: todos pierden un 15 % de vida', 'Seguir de largo'],
  },
  GREY_PILGRIM: {
    name: 'El peregrino gris',
    text: 'Un mago no llega tarde, ni pronto: llega exactamente cuando se lo propone.',
    choices: ['Entrenar con él: 2 más de ataque', 'Ver sus fuegos: todos recuperan un 25 %'],
  },
  PRANCING_PONY: {
    name: 'El Poney Pisador',
    text: 'Hay cerveza, fuego y un montaraz que te observa desde el rincón.',
    choices: [
      'Pagar una habitación, 30 de oro: todos recuperan un 35 %',
      'Apostar: la mitad de las veces ganas 60 de oro; si no, pierdes 20',
      'Irse sin hacer ruido',
    ],
  },
};

const foeList = (foes: readonly FoeKey[]) => foes.map((foe) => FOE_NAMES[foe]).join(' y ');

export function nodeText(node: Node): { name: string; text: string } {
  switch (node.kind) {
    case 'FIGHT':
      return { name: 'Combate', text: foeList(node.foes) };
    case 'ELITE':
      return { name: 'Élite', text: `${foeList(node.foes)}. Más difícil, con reliquias raras` };
    case 'BOSS':
      return { name: 'Jefe', text: foeList(node.foes) };
    case 'SHOP':
      return { name: 'Mercado enano', text: 'Compra reliquias y pociones' };
    case 'REST':
      return { name: 'Rivendel', text: 'Cúrate, entrena o levanta a un caído' };
    case 'EVENT':
      return { name: 'Encuentro', text: EVENT_TEXTS[node.event].name };
  }
}

/** What a foe is about to do; `hit` is what each blow takes. */
export function moveText(move: Move, hit: number): string {
  switch (move) {
    case 'ATTACK':
      return `Va a golpear: ${hit}`;
    case 'HEAVY':
      return `Prepara un golpe brutal: ${hit}`;
    case 'DOUBLE':
      return `Va a golpear dos veces: ${hit} y ${hit}`;
    case 'POISON':
      return `Va a dejar una herida: ${hit} y 4 más`;
    case 'DRAIN':
      return `Va a drenar tu vida: ${hit}`;
    case 'FEAR':
      return `Va a aterrarte: ${hit} y 1 de valor`;
    case 'RAGE':
      return 'Se enfurece: golpeará un 15 % más';
    case 'GUARD':
      return 'Va a cubrirse';
  }
}

/** One sentence for each thing that matters. */
export function happeningText(happening: Happening, run: Run, foes: Foe[]): string | null {
  const hero = 'index' in happening ? run.heroes[happening.index]?.character : '';
  const foe =
    'index' in happening && foes[happening.index] ? FOE_NAMES[foes[happening.index].key] : '';
  switch (happening.kind) {
    case 'FOE_HIT':
      return `${foe} pierde ${happening.amount}.`;
    case 'HERO_HIT':
      return `${hero} pierde ${happening.amount}.`;
    case 'HERO_BURN':
      return `${hero} pierde ${happening.amount} por su herida.`;
    case 'FOE_BURN':
      return `${foe} pierde ${happening.amount} por su herida.`;
    case 'HEAL':
      return `${hero} recupera ${happening.amount}.`;
    case 'EVADE':
      return `${hero} esquiva el golpe.`;
    case 'SLEEP':
      return `${hero} se echa una siesta.`;
    case 'FALL':
      return `${hero} cae.`;
    case 'RESCUE':
      return `¡Llegan las águilas y salvan a ${hero}!`;
    case 'SLAIN':
      return `¡${foe} cae!`;
    case 'RETURN':
      return `¡${foe} vuelve a levantarse!`;
    case 'RAGE':
      return `¡${foe} se enfurece!`;
    case 'RELIC':
      return `Consigues ${RELIC_TEXTS[happening.relic].name}.`;
    case 'GOLD':
      return happening.amount >= 0
        ? `Encuentras ${happening.amount} de oro.`
        : `Pierdes ${-happening.amount} de oro.`;
    default:
      return null;
  }
}
