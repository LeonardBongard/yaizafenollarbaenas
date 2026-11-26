// Termine. Neue Termine einfach oben oder unten ergänzen: die Liste wird nach
// Datum sortiert, und vergangene Termine verschwinden von selbst.
//
//   dates  ein oder mehrere Tage im Format JJJJ-MM-TT
//   time   optional, z. B. '11 Uhr'
//   title  Titel der Veranstaltung
//   sub    optional, eine Zeile Erklärung
//   place  Ort

export const termine = [
  {
    dates: ['2026-12-04'],
    title: 'Projektpräsentation im Unternehmenswettbewerb',
    sub: 'Zweite Runde: Ich stelle mein Projekt „Nebenan“ vor',
    place: 'Kupfersaal, Hochschule für Musik Detmold',
  },
  {
    dates: ['2027-01-24'],
    time: '11 Uhr',
    title: 'Eine Nacht im Kinderzimmer … wo Klänge Freunde werden',
    sub: 'Kinderkonzert, Concertino Piccolino für 4- bis 8-Jährige',
    place: 'Sommertheater Detmold',
  },
  {
    dates: ['2027-01-25'],
    time: '10 Uhr',
    title: 'Eine Nacht im Kinderzimmer … wo Klänge Freunde werden',
    sub: 'Kinderkonzert, Concertino Piccolino für 4- bis 8-Jährige',
    place: 'Sommertheater Detmold',
  },
  {
    dates: ['2027-01-30', '2027-02-27', '2027-04-10'],
    time: '11 Uhr',
    title: 'Kinderworkshop zur Matinee „Mein Lieblingsstück“',
    sub: 'Musikworkshop für Kinder, während die Eltern im Konzert sind',
    place: 'Alte Oper Frankfurt',
  },
  {
    dates: ['2027-03-06'],
    time: '11 Uhr',
    title: 'Das Müllmonster-Konzert',
    sub: 'Kinderkonzert im Ensemble',
    place: 'TSG Wixhausen',
  },
];
