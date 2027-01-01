/**
 * BÜTÜN MƏTN BURADADIR / every word on the site lives in this file.
 * Everything below is a placeholder. Replace it with your own details;
 * no other file needs to change.
 */
export type Lang = 'en' | 'az';
export type Text = { en: string; az: string } | string;

export const site = {
  initials: 'YN',
  name: ['Your', 'Name.'],
  status: { en: 'Available — your role here', az: 'Açığam — vəzifən burada' },
  disciplines: { en: 'Discipline one · Discipline two · Discipline three', az: 'İstiqamət bir · İstiqamət iki · İstiqamət üç' },
  tagline: { en: 'One line about what you do,', az: 'Nə etdiyin haqqında bir cümlə,' },
  taglineAccent: { en: 'and how you do it.', az: 'və bunu necə etdiyin.' },
  location: { en: 'City · Remote', az: 'Şəhər · Uzaqdan' },
  /** Leave empty until you have a real address: the form then only plays its animation. */
  email: '',
  links: [
    { label: 'Email', value: 'you@example.com', href: '' },
    { label: 'LinkedIn', value: 'your-profile', href: '' },
    { label: 'GitHub', value: 'ChinaDevHub', href: 'https://github.com/ChinaDevHub' },
  ],
  specs: [
    { k: { en: 'Based in', az: 'Yaşadığı yer' }, v: { en: 'City, Country', az: 'Şəhər, Ölkə' } },
    { k: { en: 'Experience', az: 'Təcrübə' }, v: { en: '0 years', az: '0 il' } },
    { k: { en: 'Languages', az: 'Dillər' }, v: 'AZ · EN · …' },
    { k: { en: 'Runs on', az: 'Yanacaq' }, v: { en: 'Coffee, probably', az: 'Yəqin ki, qəhvə' } },
  ],
};

export const ui = {
  start: { en: 'Press and hold', az: 'Bas və saxla' },
  startSub: { en: 'to assemble the machine', az: 'maşını yığmaq üçün' },
  keep: { en: 'Keep holding', az: 'Buraxma' },
  skip: { en: 'Skip intro', az: 'İntronu keç' },
  scroll: { en: 'Scroll ↓', az: 'Aşağı ↓' },
  specs: { en: 'Specs', az: 'Məlumat' },
  prev: { en: 'Previous project', az: 'Əvvəlki layihə' },
  next: { en: 'Next project', az: 'Növbəti layihə' },
  all: { en: 'All', az: 'Hamısı' },
  ringHint: { en: 'Drag to spin · click a card to turn it over', az: 'Fırlatmaq üçün sürüşdür · çevirmək üçün karta kliklə' },
  problem: { en: 'Problem', az: 'Problem' },
  approach: { en: 'Approach', az: 'Yanaşma' },
  result: { en: 'Result', az: 'Nəticə' },
  helixHint: { en: 'Scroll to weld · oldest first', az: 'Qaynaq üçün scroll et · köhnədən yeniyə' },
  points: { en: 'points left', az: 'xal qalıb' },
  load: { en: 'Load all', az: 'Yüklə' },
  reset: { en: 'Reset', az: 'Sıfırla' },
  methodHint: { en: 'Scroll to shape it · then click the cells', az: 'Formalaşdırmaq üçün scroll et · sonra hissələrə kliklə' },
  replay: { en: 'Replay intro', az: 'İntronu təkrarla' },
  close: { en: 'Close', az: 'Bağla' },
  holdHint: { en: 'Hold anywhere for the menu', az: 'Menyu üçün istənilən yerdə basıb saxla' },
  theme: { en: 'Switch theme', az: 'Temanı dəyiş' },
  sound: { en: 'Toggle sound', az: 'Səsi aç/bağla' },
  lang: { en: 'Switch language', az: 'Dili dəyiş' },
};

export const sections = [
  { id: 'hero', nav: { en: 'Start', az: 'Giriş' } },
  { id: 'work', nav: { en: 'Work', az: 'İşlər' }, title: { en: 'Selected work, in orbit.', az: 'Seçilmiş işlər, orbitdə.' }, sub: { en: 'A short line that introduces the projects below.', az: 'Aşağıdakı layihələri təqdim edən qısa cümlə.' } },
  { id: 'experience', nav: { en: 'Experience', az: 'Təcrübə' }, title: { en: 'How it was put together.', az: 'Hər şey necə yığılıb.' }, sub: '' },
  { id: 'stack', nav: { en: 'Stack', az: 'Stack' }, title: { en: 'Tools on the bench.', az: 'Masamdakı alətlər.' }, sub: { en: 'Spend points on a cell to open its neighbours, or press the core to load the whole board.', az: 'Hüceyrəyə xal ver, qonşuları açılsın. Ya da mərkəzə bas, hamısı yüklənsin.' } },
  { id: 'method', nav: { en: 'Method', az: 'Metod' }, title: { en: 'From loose parts to a finished piece.', az: 'Dağınıq hissələrdən hazır işə.' }, sub: '' },
  { id: 'contact', nav: { en: 'Contact', az: 'Əlaqə' }, title: { en: 'Start something.', az: 'Gəl başlayaq.' }, sub: { en: 'A couple of sentences about the kind of work you want to be contacted for.', az: 'Hansı işlər üçün əlaqə saxlanmasını istədiyin haqqında bir-iki cümlə.' } },
] as { id: string; nav: Text; title?: Text; sub?: Text }[];

const P = { en: 'What was wrong, and for whom.', az: 'Problem nə idi və kimin üçün idi.' };
const A = { en: 'What you built and the decisions that mattered.', az: 'Nə qurdun və hansı qərarlar vacib oldu.' };
const R = { en: 'What changed once it shipped.', az: 'İşə düşəndən sonra nə dəyişdi.' };
const tags = ['Mobile', 'Web', 'Backend', 'AI'];
export const projects = Array.from({ length: 12 }, (_, i) => ({
  title: { en: `Project ${String(i + 1).padStart(2, '0')}`, az: `Layihə ${String(i + 1).padStart(2, '0')}` } as Text,
  kind: { en: 'Short descriptor', az: 'Qısa təsvir' } as Text,
  year: '20··',
  tags: i % 3 === 0 ? [tags[i % 4], tags[(i + 1) % 4]] : [tags[i % 4]],
  /** optional: '/work/file.webp' inside /public. Empty = generated artwork. */
  image: '',
  link: '',
  problem: P as Text, approach: A as Text, result: R as Text,
}));

/** oldest first */
export const jobs = [1, 2, 3, 4, 5].map((n) => ({
  role: { en: `Role ${n}`, az: `Vəzifə ${n}` } as Text,
  place: { en: `Company ${n} · City`, az: `Şirkət ${n} · Şəhər` } as Text,
  dates: '20·· — 20··',
  text: { en: 'Two or three lines on what you were responsible for and what came out of it.', az: 'Nəyə cavabdeh olduğun və nəticəsi haqqında iki-üç sətir.' } as Text,
  stack: ['Tool', 'Tool', 'Tool'],
}));

/** six branches, six cells each: [next to the core, then 2, then 3 on the outer ring] */
export const branches = [
  { name: 'MOBILE', cells: ['Skill', 'Skill', 'Skill', 'Skill', 'Skill', 'Skill'] },
  { name: 'WEB', cells: ['Skill', 'Skill', 'Skill', 'Skill', 'Skill', 'Skill'] },
  { name: 'AI', cells: ['Skill', 'Skill', 'Skill', 'Skill', 'Skill', 'Skill'] },
  { name: 'OPS', cells: ['Skill', 'Skill', 'Skill', 'Skill', 'Skill', 'Skill'] },
  { name: 'DATA', cells: ['Skill', 'Skill', 'Skill', 'Skill', 'Skill', 'Skill'] },
  { name: 'LEAD', cells: ['Skill', 'Skill', 'Skill', 'Skill', 'Skill', 'Skill'] },
];

export const acts = [
  { tag: { en: 'Stage 1 · Loose', az: 'Mərhələ 1 · Dağınıq' }, title: { en: 'Collect the pieces.', az: 'Hissələri topla.' }, text: { en: 'How you begin: questions, constraints, and what has to be true before any code is written.', az: 'Necə başlayırsan: suallar, məhdudiyyətlər və kod yazılmazdan əvvəl nə aydın olmalıdır.' } },
  { tag: { en: 'Stage 2 · Shaped', az: 'Mərhələ 2 · Forma' }, title: { en: 'Find the form.', az: 'Formanı tap.' }, text: { en: 'How you iterate: prototypes, feedback, and how often somebody gets to see it running.', az: 'Necə inkişaf etdirirsən: prototiplər, rəylər və işin nə qədər tez-tez göstərildiyi.' } },
  { tag: { en: 'Stage 3 · Solid', az: 'Mərhələ 3 · Möhkəm' }, title: { en: 'Lock it together.', az: 'Hamısını bərkit.' }, text: { en: 'How you finish: testing, handover, and what the client is left holding.', az: 'Necə bitirirsən: test, təhvil və müştərinin əlində nə qaldığı.' } },
] as { tag: Text; title: Text; text: Text }[];

export const form = {
  name: { en: 'Name', az: 'Ad' }, namePh: { en: 'Who is writing?', az: 'Kim yazır?' },
  email: { en: 'Email', az: 'Email' }, emailPh: 'name@mail.com',
  need: { en: 'What it is about', az: 'Mövzu' },
  needs: [{ en: 'Mobile app', az: 'Mobil tətbiq' }, { en: 'Website', az: 'Vebsayt' }, { en: 'Full-time role', az: 'Tam ştat iş' }, { en: 'Something else', az: 'Başqa' }] as Text[],
  message: { en: 'Message', az: 'Mesaj' }, messagePh: { en: 'A few lines are enough.', az: 'Bir neçə sətir kifayətdir.' },
  send: { en: 'Send', az: 'Göndər' },
  missing: { en: 'Fill in your name, a valid email and a message first.', az: 'Əvvəlcə ad, düzgün email və mesaj yaz.' },
  demo: { en: 'Demo: nothing was sent. Add your email in content.ts to switch the form on.', az: 'Demo: heç nə göndərilmədi. Formanı işə salmaq üçün content.ts faylına email yaz.' },
  sent: { en: 'Your mail app should be open with the message ready to send.', az: 'Mail tətbiqin açılmalıdır, mesaj göndərilməyə hazırdır.' },
};
