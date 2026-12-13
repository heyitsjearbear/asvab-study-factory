import type { Activity, Concept, Question, State } from '../domain/types'

const concepts: Concept[] = [
  {
    id: 'EI-MOCK-001',
    name: 'Ohm’s law',
    subject: 'EI',
    priority: 'critical',
    mastery: 'targeted remediation',
  },
  {
    id: 'EI-MOCK-002',
    name: 'Open and closed circuits',
    subject: 'EI',
    priority: 'high',
    mastery: 'foundation',
  },
  {
    id: 'EI-MOCK-003',
    name: 'Series circuits',
    subject: 'EI',
    priority: 'high',
    mastery: 'prior knowledge check',
  },
  { id: 'AR-MOCK-001', name: 'Simple interest', subject: 'AR', priority: 'high', mastery: 'foundation' },
  {
    id: 'AR-MOCK-002',
    name: 'Measurement conversions',
    subject: 'AR',
    priority: 'standard',
    mastery: 'delayed retention supported',
    due: '2099-01-10',
  },
  {
    id: 'MC-MOCK-001',
    name: 'Buoyancy',
    subject: 'MC',
    priority: 'high',
    mastery: 'provisional mastery',
    due: '2099-01-12',
  },
  { id: 'MC-MOCK-002', name: 'Gear ratios', subject: 'MC', priority: 'standard', mastery: 'unexplored' },
  { id: 'MK-MOCK-001', name: 'Fractions', subject: 'MK', priority: 'high', mastery: 'foundation' },
  {
    id: 'GS-MOCK-001',
    name: 'Density',
    subject: 'GS',
    priority: 'standard',
    mastery: 'provisional mastery',
    due: '2099-01-13',
  },
]

export function initialState(): State {
  return {
    day: '2099-01-10',
    minutes: 20,
    energy: 'Normal',
    concepts: concepts.map((concept) => ({ ...concept })),
    weaknesses: [
      { id: 'W-MOCK-001', conceptId: 'EI-MOCK-001', diagnosis: 'misconception', status: 'repair' },
      { id: 'W-MOCK-002', conceptId: 'AR-MOCK-001', diagnosis: 'execution error', status: 'monitor' },
      { id: 'W-MOCK-003', conceptId: 'EI-MOCK-003', diagnosis: 'uncertain', status: 'investigate' },
    ],
    attempts: [],
    proposals: [],
    events: [],
  }
}

export const lessons: Record<string, string> = {
  'EI-MOCK-001':
    'Start with voltage = current × resistance. To find current, divide both sides by resistance. For example, 10 V across 5 Ω gives 10 ÷ 5 = 2 A. Check the units and ask whether the current would rise or fall if the resistance increased at the same voltage.',
  'EI-MOCK-002':
    'Trace a path from one battery terminal, through the load, and back to the other terminal. Any gap in that single path creates an open circuit and stops current. On a drawing of a battery, lamp, and switch, follow the path with the switch closed, then trace it again with the switch open.',
  'EI-MOCK-003':
    'In a series circuit, all components share one path, so each carries the same current. Add the resistances first. For a 2 Ω and 3 Ω resistor in series on a 10 V supply, the total is 5 Ω and each resistor carries 2 A. Use that same current to find the voltage across each resistor.',
  'AR-MOCK-001':
    'For simple interest, multiply principal × annual rate × time in years. Convert the rate to a decimal first. At 4% for two years, $150 earns $150 × 0.04 × 2 = $12 in interest. If the question asks for the final balance, add the $12 to the original amount.',
  'AR-MOCK-002':
    'Write a conversion factor so the starting unit cancels. For 2 US liquid gallons to quarts, multiply 2 gal × (4 qt / 1 gal). Gallons cancel, leaving 8 qt. Before calculating, predict whether the number should grow or shrink when you change units.',
  'MC-MOCK-001':
    'Buoyant force equals the weight of the fluid displaced. When an object is fully submerged, compare that upward force with the object’s downward weight. If displaced water weighs 11 N and the object weighs 8 N, the net force is 3 N upward when released.',
  'MC-MOCK-002':
    'For two meshed gears, multiply the driver turns by driver teeth ÷ driven teeth to find the driven turns. A 12-tooth driver needs three turns to make a 36-tooth gear turn once. Meshed gears turn in opposite directions.',
  'MK-MOCK-001':
    'To add or subtract fractions, give them a common denominator, then combine their numerators. For example, 1/3 + 1/6 becomes 2/6 + 1/6 = 3/6 = 1/2. The denominator describes the size of each piece, so it stays fixed while you combine pieces.',
  'GS-MOCK-001':
    'Density is mass divided by volume. A 24 g sample occupying 8 cm³ has a density of 3 g/cm³. To find mass from density and volume, multiply. Check that the units cancel to leave the quantity you need.',
}

type Draft = [prompt: string, correct: string, distractors: [string, string, string], explanation: string]
type Exercise = (index: number, purpose: Activity, purposeIndex: number) => Draft

function numeric(
  prompt: string,
  correct: number,
  distractors: [number, number, number],
  unit: string,
  explanation: string,
): Draft {
  const format = (value: number) => `${value}${unit ? ` ${unit}` : ''}`
  return [
    prompt,
    format(correct),
    [format(distractors[0]), format(distractors[1]), format(distractors[2])],
    explanation,
  ]
}

const ohmsLaw: Exercise = (index) => {
  const current = index + 3
  const resistance = (index % 5) + 4
  const voltage = current * resistance

  switch (index % 3) {
    case 0:
      return numeric(
        `A ${voltage} V supply is connected across a ${resistance} Ω resistor. What current flows through the resistor?`,
        current,
        [current - 1, current + 1, voltage],
        'A',
        `Current is voltage divided by resistance. ${voltage} V ÷ ${resistance} Ω = ${current} A.`,
      )
    case 1:
      return numeric(
        `A resistor carries ${current} A with ${voltage} V across it. What is its resistance?`,
        resistance,
        [resistance + 1, resistance * 2, voltage],
        'Ω',
        `Resistance is voltage divided by current. ${voltage} V ÷ ${current} A = ${resistance} Ω.`,
      )
    default:
      return numeric(
        `A ${resistance} Ω resistor carries ${current} A. What is the voltage across it?`,
        voltage,
        [current + resistance, voltage - resistance, voltage + resistance],
        'V',
        `Voltage is current times resistance. ${current} A × ${resistance} Ω = ${voltage} V.`,
      )
  }
}

const circuitScenarios: Draft[] = [
  [
    'A battery, switch, and lamp share one loop. The switch blades touch. What happens?',
    'Current can flow through the lamp.',
    [
      'The lamp is disconnected from the battery.',
      'The switch creates an air gap.',
      'Current stops at the lamp.',
    ],
    'Touching switch contacts close the loop and give current a complete path.',
  ],
  [
    'A lamp goes out when its switch opens. What changed in the circuit?',
    'A gap interrupted its only path.',
    [
      'The lamp’s resistance became zero.',
      'The battery terminals swapped polarity.',
      'Current began bypassing the switch across its gap.',
    ],
    'The open switch creates a gap in the only path through the lamp.',
  ],
  [
    'A model’s battery and motor are joined by two wires. One wire slips off a battery terminal. What restores the path?',
    'Reconnect the loose wire to its battery terminal.',
    [
      'Use a battery with higher voltage.',
      'Remove the wire still attached.',
      'Place an insulator between the loose wire and its terminal.',
    ],
    'Reattaching the loose lead lets current return to the other battery terminal.',
  ],
  [
    'A test circuit is open at a gap in the wire. Which bridge would complete the loop?',
    'A copper strip',
    ['A dry wooden strip', 'A rubber strip', 'A plastic strip'],
    'Copper provides a conductive path across the gap. The other materials listed are insulators under ordinary conditions.',
  ],
  [
    'A working lamp is wired in a single loop with a battery and two switches. One switch is open and the other is closed. What happens at the lamp?',
    'No current flows through the lamp.',
    [
      'The lamp receives half its usual current.',
      'The lamp receives its usual current.',
      'The current reverses through the lamp.',
    ],
    'An open switch breaks the only path, even if the other switch is closed.',
  ],
  [
    'Which circuit has a complete path through its lamp?',
    'The lamp has one lead connected to each battery terminal.',
    [
      'Both lamp leads connect to the same battery terminal.',
      'One lamp lead touches the battery and the other hangs free.',
      'Both lamp leads hang free.',
    ],
    'A complete powered loop runs from one terminal through the lamp and back to the other terminal.',
  ],
  [
    'A relay closes its contacts in the only loop through a small buzzer. What does closing the contacts do?',
    'It completes the path through the buzzer.',
    [
      'It creates a break at the contacts.',
      'It removes the buzzer from the loop.',
      'It reverses the buzzer connections.',
    ],
    'Closing relay contacts makes a conductive connection, completing the loop.',
  ],
  [
    'A toy’s battery and lamp return wire are intact. The supply wire is broken in its insulation. What stops current?',
    'A break in the supply wire interrupts the loop.',
    [
      'The insulation consumes the battery voltage.',
      'The return wire holds the circuit open by itself.',
      'The lamp pulls all the charge into its filament.',
    ],
    'A broken conductor opens the loop regardless of how its outer insulation looks.',
  ],
  [
    'A spring contact touches a metal pad when a button is pressed. How do the contacts affect the circuit?',
    'They close a connection while touching.',
    [
      'They open the connection while touching.',
      'They increase the number of battery cells.',
      'They change the battery’s polarity.',
    ],
    'Contact between conducting surfaces closes the connection.',
  ],
  [
    'A string has two bulbs in one loop. One bulb’s filament breaks. What happens to the other bulb?',
    'It goes out because the loop is broken.',
    [
      'It receives twice the current.',
      'It stays lit at the same brightness.',
      'It lights only if its leads are reversed.',
    ],
    'A broken filament leaves an open circuit, so current stops through both bulbs.',
  ],
  [
    'A battery and lamp are in a single loop. One switch is labeled ON, but its contacts do not touch. What is the state of the circuit?',
    'Open, because a gap remains.',
    [
      'Closed, because the label reads ON.',
      'Closed, because the bulb is connected.',
      'Closed, because the battery has voltage.',
    ],
    'The physical gap determines whether current can flow through the loop.',
  ],
  [
    'Three contacts in the only path to a lamp can each be open or closed. Which arrangement allows current?',
    'All three are closed.',
    ['Only the first is closed.', 'The first and last are closed.', 'Only the middle is closed.'],
    'Every contact along the single path must conduct for the path to be complete.',
  ],
  [
    'Two lamps are on separate branches across one battery. A switch opens only the first branch. What happens to the second lamp?',
    'It stays lit because its own branch is still closed.',
    [
      'It goes out because any switch opens both branches.',
      'It loses its return connection through the first branch.',
      'Its current reverses direction.',
    ],
    'Each parallel branch has its own battery-to-battery path. Opening the first branch leaves the second path intact.',
  ],
  [
    'A closed switch in a working battery-and-lamp loop is replaced with a continuous piece of wire. What happens?',
    'The lamp can still light.',
    [
      'The circuit is open without the switch.',
      'The wire blocks the lamp current.',
      'The battery voltage drops to zero.',
    ],
    'A continuous wire carries current across the former switch position, just as closed contacts did.',
  ],
  [
    'A doorbell rings only while a button is down. What does releasing the button do?',
    'It opens the path through the bell.',
    ['It shorts the battery.', 'It raises the supply voltage.', 'It adds a parallel path.'],
    'Releasing a normally open button separates its contacts and stops the current.',
  ],
  [
    'Two switches are wired in parallel with each other to control a lamp. One closes and the other stays open. Can the lamp light?',
    'Yes, the closed branch completes the loop.',
    [
      'No, both switches must close.',
      'No, the open switch cuts all power.',
      'Yes, but only if the wires are insulators.',
    ],
    'In parallel, either closed branch can supply the lamp.',
  ],
]

const seriesCircuits: Exercise = (index) => {
  const first = index + 3
  const second = index * 2 + 5
  const total = first + second

  switch (index % 3) {
    case 0:
      return numeric(
        `A ${first} Ω resistor and a ${second} Ω resistor are connected in series. What is their combined resistance?`,
        total,
        [first, second, first * second],
        'Ω',
        `Resistances add in series. ${first} Ω + ${second} Ω = ${total} Ω.`,
      )
    case 1:
      return numeric(
        `Two resistors share one series loop. An ammeter before the first resistor reads ${first} mA. What does an ammeter after the second resistor read?`,
        first,
        [first - 1, first * 2, 0],
        'mA',
        'There is one path for charge in a series loop, so the current is the same at every point.',
      )
    default:
      return numeric(
        `A series loop has a ${total * 2} V supply and two resistors of ${first} Ω and ${second} Ω. What is the voltage across the ${first} Ω resistor?`,
        first * 2,
        [first, second * 2, total * 2],
        'V',
        `The loop current is ${total * 2} V ÷ ${total} Ω = 2 A. The voltage across the first resistor is 2 A × ${first} Ω = ${first * 2} V.`,
      )
  }
}

const simpleInterest: Exercise = (index) => {
  const principal = (index + 2) * 100
  const rate = (index % 6) + 3
  const years = (index % 4) + 2
  const annualInterest = (principal * rate) / 100
  const interest = annualInterest * years
  const balance = principal + interest

  if (index % 2 === 0) {
    return [
      `A deposit of $${principal} earns simple interest at ${rate}% per year. How much interest does it earn in ${years} years?`,
      `$${interest}`,
      [`$${annualInterest}`, `$${balance}`, `$${interest + annualInterest}`],
      `Multiply the principal by the annual rate and time. $${principal} × (${rate} ÷ 100) × ${years} = $${interest}.`,
    ]
  }
  return [
    `An account starts with $${principal} and earns ${rate}% annual simple interest. What is the balance after ${years} years?`,
    `$${balance}`,
    [`$${principal + annualInterest}`, `$${interest}`, `$${balance + annualInterest}`],
    `The principal earns $${annualInterest} each year, or $${interest} in ${years} years. Add that interest to $${principal} to get $${balance}.`,
  ]
}

const conversionCases = [
  ['US liquid gallons', 'quarts', 4],
  ['feet', 'inches', 12],
  ['minutes', 'seconds', 60],
  ['pounds', 'ounces', 16],
  ['yards', 'feet', 3],
  ['hours', 'minutes', 60],
] as const

const conversions: Exercise = (index, purpose, purposeIndex) => {
  if (purpose === 'retention' && purposeIndex === 0) {
    return numeric(
      'How many cups are in 3 US liquid quarts?',
      12,
      [4, 8, 16],
      'cups',
      'There are 4 cups per US liquid quart. Multiply 3 × 4 to get 12 cups.',
    )
  }
  const [large, small, factor] = conversionCases[index % conversionCases.length]
  const amount = index + 3
  if (index % 3 === 1) {
    return numeric(
      `How many ${large} equal ${amount * factor} ${small}?`,
      amount,
      [amount * factor, amount + 1, amount - 1],
      large,
      `Divide ${amount * factor} ${small} by ${factor} ${small} per large unit to get ${amount} ${large}.`,
    )
  }
  return numeric(
    `How many ${small} equal ${amount} ${large}?`,
    amount * factor,
    [amount + factor, amount * (factor - 1), (amount + 1) * factor],
    small,
    `Multiply ${amount} by ${factor} ${small} per large unit to get ${amount * factor} ${small}.`,
  )
}

const buoyancy: Exercise = (index) => {
  const displacement = index + 12
  const weight = displacement - 3 + (index % 2) * 6

  switch (index % 3) {
    case 0:
      return numeric(
        `A submerged block weighs ${weight} N and displaces water weighing ${displacement} N. What buoyant force acts on the block?`,
        displacement,
        [weight, displacement + weight, displacement - 1],
        'N',
        `The buoyant force equals the weight of the displaced water, ${displacement} N.`,
      )
    case 1:
      return [
        `An object weighing ${weight} N is released from rest underwater. It displaces water weighing ${displacement} N. Which way does it initially accelerate?`,
        weight > displacement ? 'Downward' : 'Upward',
        [weight > displacement ? 'Upward' : 'Downward', 'Sideways', 'It remains at rest.'],
        `Weight acts down with ${weight} N and buoyancy acts up with ${displacement} N. The larger force sets the direction.`,
      ]
    default:
      return numeric(
        `A floating model boat weighs ${weight} N. How much does the water displaced by the boat weigh?`,
        weight,
        [weight * 2, weight + 2, weight - 2],
        'N',
        `The floating boat is in vertical equilibrium, so the buoyant force and displaced water’s weight both equal ${weight} N.`,
      )
  }
}

const gearRatios: Exercise = (index) => {
  const small = index + 12
  const ratio = (index % 3) + 2
  const large = small * ratio
  const turns = index + 2

  if (index % 2 === 0) {
    return numeric(
      `A ${small}-tooth driver turns a ${large}-tooth gear. If the driven gear turns ${turns} times, how many turns did the driver make?`,
      turns * ratio,
      [turns, turns * ratio - 1, turns * (ratio + 1)],
      'turns',
      `The driven gear has ${ratio} times as many teeth, so the driver turns ${ratio} times per driven turn. ${turns} × ${ratio} = ${turns * ratio}.`,
    )
  }
  return numeric(
    `A ${large}-tooth gear drives a ${small}-tooth gear. If the driver makes ${turns} turns, how many turns does the driven gear make?`,
    turns * ratio,
    [turns, turns * (ratio + 1), turns * ratio + 1],
    'turns',
    `Each turn of the driver moves ${large} teeth through the mesh. The smaller gear turns ${ratio} times per driver turn, for ${turns * ratio} turns.`,
  )
}

function fraction(numerator: number, denominator: number): string {
  let divisor = numerator
  let remainder = denominator
  while (remainder !== 0) {
    const nextRemainder = divisor % remainder
    divisor = remainder
    remainder = nextRemainder
  }
  return `${numerator / divisor}/${denominator / divisor}`
}

const fractions: Exercise = (index) => {
  const base = index + 7
  const common = base * 2
  if (index % 2 === 0) {
    return [
      `What is 1/${base} + 3/${common} in lowest terms?`,
      fraction(5, common),
      [fraction(4, common), fraction(4, base + common), fraction(5, base)],
      `Rewrite 1/${base} as 2/${common}. Then add 2/${common} + 3/${common} and simplify.`,
    ]
  }
  return [
    `What is 3/${base} − 1/${common} in lowest terms?`,
    fraction(5, common),
    [fraction(2, common), fraction(2, base), fraction(6, common)],
    `Rewrite 3/${base} as 6/${common}. Then subtract 1/${common} and simplify.`,
  ]
}

const density: Exercise = (index) => {
  const volume = index + 7
  const perUnit = (index % 4) + 2
  const mass = volume * perUnit
  switch (index % 3) {
    case 0:
      return numeric(
        `A sample has a mass of ${mass} g and occupies ${volume} cm³. What is its density?`,
        perUnit,
        [perUnit + 1, volume, mass],
        'g/cm³',
        `Divide mass by volume. ${mass} g ÷ ${volume} cm³ = ${perUnit} g/cm³.`,
      )
    case 1:
      return numeric(
        `A solid has density ${perUnit} g/cm³ and fills ${volume} cm³. What is its mass?`,
        mass,
        [volume, volume + perUnit, mass + volume],
        'g',
        `Multiply density by volume. ${perUnit} g/cm³ × ${volume} cm³ = ${mass} g.`,
      )
    default:
      return numeric(
        `A sample has a mass of ${mass} g and a density of ${perUnit} g/cm³. What is its volume?`,
        volume,
        [perUnit, mass, volume + perUnit],
        'cm³',
        `Divide mass by density. ${mass} g ÷ ${perUnit} g/cm³ = ${volume} cm³.`,
      )
  }
}

const exercises: Record<string, Exercise> = {
  'EI-MOCK-001': ohmsLaw,
  'EI-MOCK-002': (index) => circuitScenarios[index],
  'EI-MOCK-003': seriesCircuits,
  'AR-MOCK-001': simpleInterest,
  'AR-MOCK-002': conversions,
  'MC-MOCK-001': buoyancy,
  'MC-MOCK-002': gearRatios,
  'MK-MOCK-001': fractions,
  'GS-MOCK-001': density,
}

const itemCounts: [Activity, number][] = [
  ['practice', 2],
  ['repair', 2],
  ['investigate', 2],
  ['retest', 6],
  ['retention', 4],
]

export const questions: Question[] = concepts.flatMap(({ id }) => {
  let index = 0
  return itemCounts.flatMap(([purpose, count]) =>
    Array.from({ length: count }, (_, purposeIndex) => {
      const [prompt, correct, distractors, explanation] = exercises[id](index, purpose, purposeIndex)
      const answer =
        id === 'AR-MOCK-002' && purpose === 'retention' && purposeIndex === 0 ? 2 : (index + 1) % 4
      const choices = [...distractors]
      choices.splice(answer, 0, correct)
      index += 1
      return {
        id: `${id}-${purpose}-${purposeIndex + 1}`,
        conceptId: id,
        purpose,
        prompt,
        choices,
        answer,
        explanation,
      }
    }),
  )
})
