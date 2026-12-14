import type { InteractiveWorksheetContent, TestItem } from '../types';

export const BAR_CHARTS_PDF_URL =
  '/assets/aistudio/Bar_Charts_-_Describing_and_analysing_statistics_9d47faaa.pdf';

export const BAR_CHARTS_WORKSHEET_DATA: InteractiveWorksheetContent = {
  worksheetCode: 'Arbeitsblatt · Englisch',
  pdfUrl: BAR_CHARTS_PDF_URL,
  heroImageUrl: '/assets/worksheets/bar-charts/page-1.png',
  heroImageAlt: 'Bar Charts – Describing and analysing statistics (Seite 1)',
  sourceCredit: '© 2021 Carl Ed. Schünemann KG · Alle Rechte vorbehalten (Original-PDF 1:1)',
  pages: [
    {
      pageNumber: 1,
      printPageNumber: 4,
      title: 'BAR CHARTS · Fact File & Guidelines',
      subtitle: 'Aufbau, Vokabeln & Leitfragen für Balken-/Säulendiagramme',
      sectionTag: 'Grundlagen (S. 4)',
      imageUrl: '/assets/worksheets/bar-charts/page-1.png',
      aspectRatio: 1488 / 2105,
      hasExercises: false,
    },
    {
      pageNumber: 2,
      printPageNumber: 5,
      title: 'BAR CHART 1 (Guided) · Fourth of July Foods',
      subtitle: "America's Favourite Fourth of July Foods (US / Culture / Food / Business)",
      sectionTag: 'Bar Chart 1 · Grafik (S. 5)',
      imageUrl: '/assets/worksheets/bar-charts/page-2.png',
      aspectRatio: 1488 / 2105,
      hasExercises: false,
    },
    {
      pageNumber: 3,
      printPageNumber: 6,
      title: 'Bar Chart 1 · Step 1: Basic information',
      subtitle: 'Exercise 1 (a–f) & Exercise 2 (Keywords + complete sentences)',
      sectionTag: 'Bar Chart 1 · Step 1 (S. 6)',
      imageUrl: '/assets/worksheets/bar-charts/page-3.png',
      aspectRatio: 1488 / 2105,
      hasExercises: true,
    },
    {
      pageNumber: 4,
      printPageNumber: 7,
      title: 'Bar Chart 1 · Step 2 & Step 3: Description & Opinion',
      subtitle: 'Exercises 3, 4, 5 & Step 3 Evaluation: Your opinion',
      sectionTag: 'Bar Chart 1 · Step 2–3 (S. 7)',
      imageUrl: '/assets/worksheets/bar-charts/page-4.png',
      aspectRatio: 1488 / 2105,
      hasExercises: true,
    },
    {
      pageNumber: 5,
      printPageNumber: 8,
      title: "BAR CHART 2 (Semi-guided) · Housework Gender Roles",
      subtitle: "The UK's Housework Gender Roles (UK / Gender roles · YouGov)",
      sectionTag: 'Bar Chart 2 · Grafik (S. 8)',
      imageUrl: '/assets/worksheets/bar-charts/page-5.png',
      aspectRatio: 1488 / 2105,
      hasExercises: false,
    },
    {
      pageNumber: 6,
      printPageNumber: 9,
      title: 'Bar Chart 2 · Step 1: Basic information',
      subtitle: 'Exercises 1, 2 (axes sentences) & 3 (put parts in order)',
      sectionTag: 'Bar Chart 2 · Step 1 (S. 9)',
      imageUrl: '/assets/worksheets/bar-charts/page-6.png',
      aspectRatio: 1488 / 2105,
      hasExercises: true,
    },
    {
      pageNumber: 7,
      printPageNumber: 10,
      title: 'Bar Chart 2 · Step 2 & Step 3: Description & Opinion',
      subtitle: 'Exercise 4 (table 1–7) & Step 3 Evaluation: Your opinion',
      sectionTag: 'Bar Chart 2 · Step 2–3 (S. 10)',
      imageUrl: '/assets/worksheets/bar-charts/page-7.png',
      aspectRatio: 1488 / 2105,
      hasExercises: true,
    },
    {
      pageNumber: 8,
      printPageNumber: 11,
      title: 'BAR CHART 3 (Your turn) · American Teens & TikTok',
      subtitle: '7 in 10 American Teens Use TikTok · Describe and analyse on a separate sheet',
      sectionTag: 'Bar Chart 3 · Your turn (S. 11)',
      imageUrl: '/assets/worksheets/bar-charts/page-8.png',
      aspectRatio: 1488 / 2105,
      hasExercises: true,
    },
  ],
  separateSheetPrompt:
    'Describe and analyse the chart ("7 in 10 American Teens Use TikTok"). Use a separate sheet of paper.',
  separateSheetTip:
    'For your evaluation, think about how this chart compares with your own use of social media.',
  separateSheetSampleAnswer: `Step 1 – Basic information:
The title of this bar chart is "7 in 10 American Teens Use TikTok" (% of U.S. teens who use the following social media platforms at least once a month). The source is Piper Sandler, based on a survey of 9,800 U.S. teens with an average age of 15.8 years conducted in Q3 2020. It is a simple horizontal bar chart. The vertical axis (Y-axis) shows seven different social media platforms, and the horizontal axis (X-axis) shows the percentage of U.S. teens. Each bar shows the percentage of surveyed U.S. teens who use that platform at least once a month.

Step 2 – Description and analysis:
Instagram has the highest percentage with 84%, closely followed by Snapchat with 80% and TikTok in third place with 69% (around 7 in 10 teens). There is a clear gap to Twitter (39%), Pinterest (32%) and Facebook (28%), while LinkedIn has by far the lowest figure at just 3%. The percentages add up to more than 100% because teens can use several platforms per month. Visual/short-video platforms (Instagram, Snapchat, TikTok) clearly dominate among U.S. teenagers, whereas traditional networks like Facebook or career networks like LinkedIn are much less popular in this age group.

Step 3 – Evaluation (Your opinion):
Compared with my own social media use, the high numbers for Instagram, Snapchat and TikTok are not surprising because most students my age use them every day to watch short clips or message friends. However, I was slightly surprised that Facebook is still at 28%, since hardly anyone in my class uses it actively, whereas LinkedIn at 3% makes sense for 15- to 16-year-olds.`,
};

export interface Bc1Ex1Item {
  id: string;
  letter: string;
  question: string;
  prefix?: string;
  accepted: string[];
  sample: string;
}

export const BC1_EX1_ITEMS: Bc1Ex1Item[] = [
  {
    id: 'bc1-ex1-a',
    letter: 'a)',
    question: 'What is the title of the bar chart?',
    accepted: ["America's Favorite Fourth Of July Foods", "America's Favourite Fourth Of July Foods"],
    sample: "America's Favorite Fourth Of July Foods (Food sales in the two weeks around Independence Day)",
  },
  {
    id: 'bc1-ex1-b',
    letter: 'b)',
    question: 'What is the source of the information in the bar chart?',
    accepted: ['Nielsen', 'Statista'],
    sample: 'Nielsen (published by Statista)',
  },
  {
    id: 'bc1-ex1-c',
    letter: 'c)',
    question: 'What type of bar chart is it?',
    accepted: ['simple', 'horizontal'],
    sample: 'a simple (horizontal) bar chart',
  },
  {
    id: 'bc1-ex1-d',
    letter: 'd)',
    question: 'What does the vertical axis show?',
    prefix: 'Ten different',
    accepted: ['foods', 'types of food', 'food items'],
    sample: 'Ten different foods (beef, chicken, pork, berries, etc.)',
  },
  {
    id: 'bc1-ex1-e',
    letter: 'e)',
    question: 'What does the horizontal axis show? (Include the units.)',
    prefix: 'Millions of',
    accepted: ['dollars', 'US dollars', '$'],
    sample: 'Millions of (US) dollars ($)',
  },
  {
    id: 'bc1-ex1-f',
    letter: 'f)',
    question: 'What does each bar show?',
    accepted: ['July 9', '2016', 'food', 'million'],
    sample: 'Food sales in million dollars for the two weeks ending July 9, 2016.',
  },
];

export const BC1_EX2_KEYWORD_POOL = [
  'axis',
  'bar',
  'horizontal',
  'source',
  'title',
  'bar chart',
] as const;

export interface Bc1Ex2Item {
  id: string;
  letter: string;
  beforeKeyword: string;
  correctKeyword: string;
  betweenText: string;
  afterSentenceSample: string;
  acceptedRest: string[];
}

export const BC1_EX2_ITEMS: Bc1Ex2Item[] = [
  {
    id: 'bc1-ex2-a',
    letter: 'a)',
    beforeKeyword: 'The',
    correctKeyword: 'title',
    betweenText: 'of this bar chart is',
    afterSentenceSample: '"America\'s Favorite Fourth Of July Foods".',
    acceptedRest: ["America's Favorite Fourth Of July Foods", "America's Favourite Fourth Of July Foods"],
  },
  {
    id: 'bc1-ex2-b',
    letter: 'b)',
    beforeKeyword: 'The',
    correctKeyword: 'source',
    betweenText: 'of the information in the bar chart is',
    afterSentenceSample: 'Nielsen / Statista.',
    acceptedRest: ['Nielsen', 'Statista'],
  },
  {
    id: 'bc1-ex2-c',
    letter: 'c)',
    beforeKeyword: 'It is a',
    correctKeyword: 'bar chart',
    betweenText: '(simple horizontal) type of',
    afterSentenceSample: 'simple horizontal bar chart.',
    acceptedRest: ['simple', 'horizontal', 'bar chart'],
  },
  {
    id: 'bc1-ex2-d',
    letter: 'd)',
    beforeKeyword: 'The vertical',
    correctKeyword: 'axis',
    betweenText: 'shows',
    afterSentenceSample: 'ten different foods.',
    acceptedRest: ['ten different foods', 'foods'],
  },
  {
    id: 'bc1-ex2-e',
    letter: 'e)',
    beforeKeyword: 'The',
    correctKeyword: 'horizontal',
    betweenText: 'axis shows',
    afterSentenceSample: 'millions of (US) dollars in food sales.',
    acceptedRest: ['millions of dollars', 'dollars', 'sales'],
  },
  {
    id: 'bc1-ex2-f',
    letter: 'f)',
    beforeKeyword: 'Each',
    correctKeyword: 'bar',
    betweenText: 'shows',
    afterSentenceSample: 'food sales in million dollars for the two weeks ending July 9, 2016.',
    acceptedRest: ['sales', '2016', 'July 9'],
  },
];

export const BC1_EX4_OPTIONS = [
  'Beef tastes better than tomatoes.',
  'Americans spend more money on meat than on fruits and vegetables.',
  'Americans eat more meat than fruits and vegetables.',
  'Vegetarians do not celebrate the Fourth of July.',
] as const;

export const BC1_EX4_CORRECT_INDEX = 1;

export interface Bc2Ex4Row {
  number: number;
  options: [string, string, string];
  correct: string;
}

export const BC2_EX4_TABLE: Bc2Ex4Row[] = [
  { number: 1, options: ['greater', 'better', 'tinier'], correct: 'greater' },
  { number: 2, options: ['about', 'more than', 'between'], correct: 'between' },
  { number: 3, options: ['percentage', 'amount', 'number'], correct: 'percentage' },
  { number: 4, options: ['at least', 'just', 'around'], correct: 'just' },
  { number: 5, options: ['While', 'Whether', 'Either'], correct: 'While' },
  { number: 6, options: ['survey', 'day', 'house'], correct: 'house' },
  { number: 7, options: ['gardening', 'oven cleaning', 'washing up'], correct: 'gardening' },
];

export const BC2_EX3_CHIPS: { id: string; text: string }[] = [
  { id: 'bc2-ord-5', text: 'are orange.' },
  { id: 'bc2-ord-7', text: 'the percentage of women/men' },
  { id: 'bc2-ord-4', text: 'the bars for men' },
  { id: 'bc2-ord-2', text: 'are yellow' },
  { id: 'bc2-ord-6', text: 'Each bar shows' },
  { id: 'bc2-ord-3', text: 'and' },
  { id: 'bc2-ord-8', text: 'who do that task solely.' },
  { id: 'bc2-ord-1', text: '(1) The bars for women' },
];

export interface WorksheetPageSolutionOverlay {
  x: number;
  y: number;
  text: string;
}

export interface WorksheetPageSolution {
  pageNumber: number;
  summaryTitle: string;
  overlays: WorksheetPageSolutionOverlay[];
  summaryLines: string[];
}

export const WORKSHEET_PAGE_SOLUTIONS: Record<number, WorksheetPageSolution> = {
  3: {
    pageNumber: 3,
    summaryTitle: 'Musterlösung · Seite 3 (Step 1: Basic information)',
    overlays: [
      { x: 0.425, y: 0.214, text: "America's Favorite Fourth Of July Foods" },
      { x: 0.555, y: 0.239, text: 'Nielsen (Statista)' },
      { x: 0.40, y: 0.264, text: 'a simple horizontal bar chart' },
      { x: 0.535, y: 0.288, text: 'foods' },
      { x: 0.305, y: 0.337, text: 'dollars ($)' },
      { x: 0.39, y: 0.362, text: 'Food' },
      { x: 0.60, y: 0.362, text: 'million' },
      { x: 0.36, y: 0.386, text: 'July 9, 2016' },
      { x: 0.26, y: 0.502, text: 'title' },
      { x: 0.45, y: 0.502, text: '"America\'s Favorite Fourth Of July Foods"' },
      { x: 0.26, y: 0.569, text: 'source' },
      { x: 0.555, y: 0.569, text: 'Nielsen / Statista' },
      { x: 0.28, y: 0.614, text: 'simple horizontal' },
      { x: 0.58, y: 0.614, text: 'bar chart' },
      { x: 0.305, y: 0.658, text: 'axis' },
      { x: 0.43, y: 0.658, text: 'ten different foods' },
      { x: 0.26, y: 0.727, text: 'horizontal' },
      { x: 0.415, y: 0.727, text: 'millions of US dollars in food sales' },
      { x: 0.265, y: 0.772, text: 'bar' },
      { x: 0.395, y: 0.772, text: 'sales for the two weeks ending July 9, 2016' },
    ],
    summaryLines: [
      '1a) Title: America\'s Favorite Fourth Of July Foods · 1b) Source: Nielsen / Statista · 1c) simple horizontal bar chart',
      '1d) Ten different foods · 1e) Millions of (US) dollars · 1f) Food sales in million dollars for the two weeks ending July 9, 2016',
      '2a–f Keywords: a) title · b) source · c) bar chart · d) axis · e) horizontal · f) bar',
    ],
  },
  4: {
    pageNumber: 4,
    summaryTitle: 'Musterlösung · Seite 4 (Step 2 & Step 3: Description & Opinion)',
    overlays: [
      { x: 0.43, y: 0.200, text: '803.9' },
      { x: 0.555, y: 0.224, text: '114.7' },
      { x: 0.33, y: 0.248, text: '10' },
      { x: 0.515, y: 0.248, text: '7' },
      { x: 0.175, y: 0.326, text: '✓' },
      { x: 0.43, y: 0.418, text: 'Fourth of July' },
      { x: 0.255, y: 0.442, text: 'fruit' },
      { x: 0.465, y: 0.442, text: 'vegetables' },
      { x: 0.385, y: 0.466, text: 'meat' },
      { x: 0.555, y: 0.466, text: 'inexpensive' },
      {
        x: 0.18,
        y: 0.62,
        text: 'Sample Opinion: It is surprising that beef sales ($803.9m) are more than twice as high as chicken ($371.0m), and 7 of the 10 top items are meat.',
      },
    ],
    summaryLines: [
      '3) $803.9m · $114.7m · Of the 10 foods, 7 are types of meat.',
      '4) Korrekt: Americans spend more money on meat than on fruits and vegetables.',
      '5) Fourth of July · fruit · vegetables · meat · inexpensive',
    ],
  },
  6: {
    pageNumber: 6,
    summaryTitle: 'Musterlösung · Seite 6 (Bar Chart 2 · Step 1)',
    overlays: [
      { x: 0.375, y: 0.196, text: "The UK's housework gender roles" },
      { x: 0.24, y: 0.268, text: 'simple' },
      { x: 0.655, y: 0.268, text: 'YouGov' },
      { x: 0.455, y: 0.293, text: '1,314 UK adults living with a partner' },
      { x: 0.35, y: 0.317, text: '14–15 Nov 2019 about housework tasks' },
      {
        x: 0.18,
        y: 0.412,
        text: 'The vertical axis of each chart shows five different housework tasks.',
      },
      {
        x: 0.18,
        y: 0.495,
        text: 'The horizontal axis shows the percentage of men/women.',
      },
      {
        x: 0.18,
        y: 0.745,
        text: 'The bars for women are yellow and the bars for men are orange. Each bar shows the percentage of women/men who do that task solely.',
      },
    ],
    summaryLines: [
      '1) Title: The UK\'s housework gender roles · simple bar charts · YouGov · 1,314 UK adults living with a partner · housework tasks',
      '2) Vertical axis: five different housework tasks · Horizontal axis: percentage of men/women',
      '3) Order: (1) The bars for women → (2) are yellow → (3) and → (4) the bars for men → (5) are orange. → (6) Each bar shows → (7) the percentage of women/men → (8) who do that task solely.',
    ],
  },
  7: {
    pageNumber: 7,
    summaryTitle: 'Musterlösung · Seite 7 (Bar Chart 2 · Step 2 & Step 3)',
    overlays: [
      { x: 0.46, y: 0.200, text: 'greater' },
      { x: 0.36, y: 0.224, text: 'between' },
      { x: 0.285, y: 0.274, text: 'percentage' },
      { x: 0.375, y: 0.298, text: 'just' },
      { x: 0.22, y: 0.322, text: 'While' },
      { x: 0.665, y: 0.322, text: 'house' },
      { x: 0.22, y: 0.370, text: 'gardening' },
      {
        x: 0.20,
        y: 0.715,
        text: 'Sample Opinion: Traditional gender roles still appear: women mainly handle daily indoor cleaning (~50%), while men mostly do outdoor/occasional tasks like putting out bins (46%) or gardening (42%).',
      },
    ],
    summaryLines: [
      '4) (1) greater · (2) between · (3) percentage · (4) just · (5) While · (6) house · (7) gardening',
    ],
  },
  8: {
    pageNumber: 8,
    summaryTitle: 'Musterlösung · Seite 8 (Bar Chart 3: Your turn)',
    overlays: [],
    summaryLines: [
      'Step 1: Title "7 in 10 American Teens Use TikTok" · Source: Piper Sandler (Q3 2020, 9,800 U.S. teens, avg. age 15.8) · Simple horizontal bar chart (7 social media platforms vs. % using at least once a month).',
      'Step 2: Instagram leads (84%), followed by Snapchat (80%) and TikTok (69%). Clear drop to Twitter (39%), Pinterest (32%), Facebook (28%); LinkedIn is lowest (3%).',
      'Step 3: Compare with your own social media habits (e.g., daily Instagram/TikTok/Snapchat use vs. rarely using Facebook or LinkedIn).',
    ],
  },
};

export const ENGLISH_BAR_CHARTS_TEST: TestItem = {
  id: 'englisch-bar-charts-1',
  title: 'Bar Charts – Describing and analysing statistics',
  subject: 'englisch',
  date: 'Arbeitsblatt · 8 Seiten (1:1)',
  desc: 'Komplettes 8-seitiges Englisch-Arbeitsblatt 1:1 zum Durchscrollen mit Stiften an der Seite, Vollbild-Modus, einblendbaren Musterlösungen und Handy-Eingabe.',
  summary:
    'Fact File, Guidelines & Vocabulary zu Bar Charts (S. 4), Bar Chart 1: Fourth of July Foods (S. 5–7), Bar Chart 2: UK Housework Gender Roles (S. 8–10) und Bar Chart 3: American Teens & TikTok (S. 11).',
  tasks:
    'Alle 8 Seiten 1:1 direkt am Tablet mit dem Stift oder am Handy per Tastatur & interaktiven Lückentexten ausfüllen.',
  mindmap: 'Guidelines: Type of bar chart · Axes & Units · Bars & Colours · Description & Analysis · Evaluation.',
  visibility: 'class',
  authorUid: 'curated',
  worksheet: BAR_CHARTS_WORKSHEET_DATA,
};

