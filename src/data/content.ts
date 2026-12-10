// Static app content. Articles are original, general-education copy written
// for this prototype. They have NOT been clinically reviewed; a production
// build needs review by a qualified clinician before release.

import type { Flow, Phase } from '../lib/types';

export const FLOWS: { id: Flow; label: string }[] = [
  { id: 'spotting', label: 'Spotting' },
  { id: 'light', label: 'Light' },
  { id: 'medium', label: 'Medium' },
  { id: 'heavy', label: 'Heavy' },
];

export const SYMPTOM_GROUPS: { title: string; items: string[] }[] = [
  { title: 'Body', items: ['cramps', 'backache', 'headache', 'bloating', 'tender breasts', 'acne', 'nausea', 'fatigue'] },
  { title: 'Digestion', items: ['cravings', 'constipation', 'diarrhea', 'low appetite'] },
  { title: 'Other', items: ['insomnia', 'high libido', 'low libido', 'discharge', 'dizziness'] },
];

export const MOODS = ['calm', 'happy', 'energetic', 'sensitive', 'irritable', 'anxious', 'low', 'mood swings'];

export const PHASES: Record<Phase, { name: string; short: string; tip: string }> = {
  menstrual: {
    name: 'Period',
    short: 'Hormone levels are at their lowest and the uterine lining sheds.',
    tip: 'Warmth on the lower belly, gentle movement and enough iron-rich food can ease cramps and tiredness.',
  },
  follicular: {
    name: 'Follicular phase',
    short: 'Estrogen rises as the body prepares an egg. Energy often lifts.',
    tip: 'Many people find this a good window for harder workouts or starting new plans.',
  },
  fertile: {
    name: 'Fertile window',
    short: 'The days when pregnancy is most likely, ending the day after ovulation.',
    tip: 'Estimates shift with cycle changes. Do not use this prototype for contraception.',
  },
  ovulation: {
    name: 'Estimated ovulation',
    short: 'An egg is likely released around today. Some notice clearer discharge or mild one-sided pain.',
    tip: 'Ovulation tests or basal temperature can confirm what the calendar estimates.',
  },
  luteal: {
    name: 'Luteal phase',
    short: 'Progesterone rises after ovulation, then falls before your period.',
    tip: 'Bloating, cravings or mood shifts are common late in this phase. Steady sleep and meals help.',
  },
};

export interface Article {
  id: string;
  title: string;
  minutes: number;
  phases: Phase[];
  body: string[];
}

export const ARTICLES: Article[] = [
  {
    id: 'cycle-basics',
    title: 'Your cycle in four phases',
    minutes: 3,
    phases: ['menstrual', 'follicular', 'ovulation', 'luteal'],
    body: [
      'A menstrual cycle runs from the first day of one period to the day before the next. Adult cycles commonly last 21 to 35 days, and it is normal for length to change a little from month to month.',
      'The cycle has four broad phases: the period itself, the follicular phase when an egg matures, ovulation when it is released, and the luteal phase that follows. Hormones change across each one, which is why energy, mood and body signs can shift too.',
      'Logging regularly lets the app learn your own pattern instead of assuming a 28-day textbook cycle.',
    ],
  },
  {
    id: 'cramps',
    title: 'Easing period cramps',
    minutes: 2,
    phases: ['menstrual'],
    body: [
      'Cramps come from the uterus contracting to shed its lining, driven by chemicals called prostaglandins.',
      'Heat, light exercise such as walking or stretching, and over-the-counter pain relief taken as directed help many people. Starting relief early, when cramps first appear, often works better than waiting.',
      'See a clinician if pain stops you from daily activities, gets worse over time, or comes with very heavy bleeding. These can be signs of conditions such as endometriosis or fibroids.',
    ],
  },
  {
    id: 'heavy-flow',
    title: 'When is a period too heavy?',
    minutes: 2,
    phases: ['menstrual'],
    body: [
      'Signs of heavy bleeding include soaking through a pad or tampon every hour for several hours, passing clots larger than a coin, or a period that lasts longer than seven days.',
      'Heavy periods can lead to low iron, which causes tiredness and breathlessness. A clinician can check for causes and discuss treatment.',
      'Seek urgent care for very heavy bleeding with dizziness or fainting.',
    ],
  },
  {
    id: 'energy-follicular',
    title: 'Why energy often rises after your period',
    minutes: 2,
    phases: ['follicular'],
    body: [
      'As estrogen climbs in the follicular phase, many people notice better mood, focus and stamina.',
      'Not everyone feels this. Sleep, stress, illness and training load can matter as much as hormones. Logging energy and mood shows whether the pattern holds for you.',
    ],
  },
  {
    id: 'fertile-window',
    title: 'Understanding the fertile window',
    minutes: 3,
    phases: ['fertile', 'ovulation'],
    body: [
      'Sperm can survive up to about five days, and an egg lives for about a day after release. That makes the five days before ovulation and the day after it the most fertile.',
      'Calendar estimates are least reliable when cycles vary. Ovulation predictor kits, cervical mucus changes and basal body temperature give more direct signs.',
      'App predictions are not a form of contraception.',
    ],
  },
  {
    id: 'ovulation-signs',
    title: 'Signs you may be ovulating',
    minutes: 2,
    phases: ['ovulation', 'fertile'],
    body: [
      'Common signs include clear, stretchy discharge similar to raw egg white, a small rise in resting temperature after ovulation, mild one-sided pelvic pain, and higher libido.',
      'Some people notice none of these. That does not mean ovulation is not happening.',
    ],
  },
  {
    id: 'pms',
    title: 'PMS: what is common and what is not',
    minutes: 3,
    phases: ['luteal'],
    body: [
      'Bloating, breast tenderness, cravings, irritability and low mood in the days before a period are common and usually ease once bleeding starts.',
      'Regular movement, steady meals, less salt and alcohol, and good sleep can reduce symptoms for many people.',
      'If mood changes are severe, affect relationships or work, or include thoughts of self-harm, talk to a clinician. Premenstrual dysphoric disorder (PMDD) is treatable.',
    ],
  },
  {
    id: 'irregular',
    title: 'Irregular cycles and when to get checked',
    minutes: 3,
    phases: ['luteal', 'follicular'],
    body: [
      'Cycles are often called irregular when length varies by more than about seven to nine days from cycle to cycle. Stress, travel, illness, weight change, intense training, breastfeeding and the years around puberty and perimenopause can all cause variation.',
      'Conditions such as polycystic ovary syndrome (PCOS) and thyroid disorders can also affect cycles.',
      'Talk to a clinician if you go more than three months without a period, cycles are shorter than 21 or longer than 35 days regularly, or you bleed between periods or after sex.',
    ],
  },
  {
    id: 'tracking-tips',
    title: 'Getting better predictions',
    minutes: 1,
    phases: ['follicular', 'luteal', 'menstrual'],
    body: [
      'Log the first day of each period as soon as it starts, and the last day when it ends.',
      'Predictions improve after about three logged cycles. This app shows a range of days, not one date, and the range shrinks as your cycles prove regular.',
    ],
  },
];
