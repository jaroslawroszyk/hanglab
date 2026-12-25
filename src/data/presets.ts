import type { Protocol } from '../types'

export const PRESETS: Protocol[] = [
  {
    id: 'preset-abrahangs',
    builtIn: true,
    name: 'Emil Abrahamsson – Daily No-Hangs',
    description:
      'Stopy zostają na ziemi. Ciągniesz krawądkę 20–25 mm z siłą ok. 30–40% swojego maksimum przez 10 s, potem 50 s przerwy. 2 serie na każdy z 3 chwytów. To bodziec dla ścięgien i troczków, nie dla mięśni: ma być lekko, codziennie.',
    prepTime: 10,
    hangTime: 10,
    restTime: 50,
    reps: 2,
    sets: 3,
    setRest: 50,
    hangLabel: 'CIĄGNIJ',
    setNames: ['Chwyt 1: half crimp', 'Chwyt 2: open hand', 'Chwyt 3: pinch / drag'],
  },
  {
    id: 'preset-recovery',
    builtIn: true,
    name: 'Trening regeneracyjny',
    description:
      'Lekkie zwisy na otwartej ręce i sloperze (możesz odciążać nogami), a potem prowadzona mobilizacja barków i przedramion. Na dzień po ciężkiej sesji albo na rozruch.',
    prepTime: 15,
    hangTime: 10,
    restTime: 30,
    reps: 4,
    sets: 2,
    setRest: 60,
    hangLabel: 'LEKKI ZWIS',
    setNames: ['Otwarta ręka – duża krawądka', 'Sloper'],
    finisher: [
      { label: 'Krążenia ramion i ściąganie łopatek', seconds: 60 },
      { label: 'Wall slides / Y-T-W bez obciążenia', seconds: 60 },
      { label: 'Rozciąganie zginaczy przedramion (dłoń na ścianie, palce w dół)', seconds: 45 },
      { label: 'Rozciąganie prostowników przedramion', seconds: 45 },
      { label: 'Masaż / rolowanie przedramion', seconds: 60 },
    ],
  },
  {
    id: 'preset-repeaters',
    builtIn: true,
    name: 'Repeaters 7/3',
    description:
      '7 s zwisu, 3 s przerwy, 6 powtórzeń w serii, 3 serie co 3 minuty. Klasyczny trening wytrzymałości siłowej palców. Dobierz chwyt lub obciążenie tak, żeby ostatnie powtórzenie ostatniej serii było ciężkie, ale czyste.',
    prepTime: 10,
    hangTime: 7,
    restTime: 3,
    reps: 6,
    sets: 3,
    setRest: 180,
  },
  {
    id: 'preset-maxhangs',
    builtIn: true,
    name: 'Max Hangs 10/180',
    description:
      '10 s zwisu na maksymalnym obciążeniu, 3 minuty przerwy, 5 serii. Krawądka ok. 18–20 mm, obciążenie dobrane tak, żeby zostało 2–3 s zapasu. Tylko po solidnej rozgrzewce.',
    prepTime: 10,
    hangTime: 10,
    restTime: 0,
    reps: 1,
    sets: 5,
    setRest: 180,
  },
]
