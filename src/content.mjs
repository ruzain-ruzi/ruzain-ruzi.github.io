// Professional claims consolidated from the three supplied regional resumes.
// Keep project-specific claims separate from employer-wide outcomes.
export const profile = {
  name: 'Ruzain Abdurahman', role: 'Software developer',
  email: 'ruzain.abdurahman@gmail.com',
  linkedin: 'https://www.linkedin.com/in/ruzain-abdurahman',
  github: 'https://github.com/ruzain-ruzi',
  origin: 'https://ruzain.online'
};
export const projects = [
  {
    slug: 'onedi-transit', number: '01', category: 'Transit & mobility', title: 'OneDi Transit Ecosystem',
    subtitle: 'Keep the journey moving. Even when the network doesn’t.',
    description: 'Offline-first bus ticketing, NFC tap-and-pay, and a companion fleet driver app. Built for the realities of public transit.',
    tags: ['Android POS', 'Offline-first', 'NFC'], shape: 'validator',
    problem: 'Bus ticketing needs to keep working through intermittent connectivity, while bringing payment terminals, transit cards, and driver workflows into one ecosystem.',
    contribution: 'Developed production Android ticketing and POS systems at Technovia Info Solutions, integrating NFC tap-and-pay across PAX, PineLabs, Worldline, and Mosambee terminals. The ecosystem also includes the OneDi Pilot fleet driver app.',
    approach: 'Offline-first ticketing puts continuity at the center of the application. My work across this role used Room for local persistence and WorkManager for background work, alongside payment hardware integration.',
    integrations: 'PAX · PineLabs · Worldline · Mosambee · NFC tap-and-pay · Closed-loop transit cards',
    outcome: 'A deployed transit ticketing ecosystem with a companion driver application. Across my POS integration work at Technovia, these hardware workflows supported 1,000+ daily live transactions.',
    nodes: ['Transit card', 'Android POS', 'Local data', 'Background sync'],
    detail: 'Separate the passenger interaction, device integration, local persistence, and connectivity concerns so the system can support field operations.'
  },
  {
    slug: 'onedi-smart-pos', number: '02', category: 'Payments & hardware', title: 'OneDi Smart POS Suite',
    subtitle: 'Software that meets the physical world.',
    description: 'Payment processing, parking ticketing, and prepaid card issuance across Pay, Park, and Connect.',
    tags: ['Payment SDKs', 'Smart cards', 'POS'], shape: 'receipt',
    problem: 'Payment, parking, and card issuance workflows need to work with specialized terminals rather than a single general-purpose phone interface.',
    contribution: 'Contributed to the OneDi Pay, Park, and Connect production modules at Technovia Info Solutions, covering enterprise POS payments, parking slot ticketing, and closed-loop prepaid card issuance.',
    approach: 'The suite connects Android application workflows with payment hardware and closed-loop card operations. Across the role, the integration work covered four terminal providers, NFC readers, and thermal printers. No provider-specific internals are disclosed here.',
    integrations: 'Android POS · Payment hardware SDKs · Closed-loop prepaid cards · Parking ticketing',
    outcome: 'Delivered production modules for three distinct operational workflows: enterprise payments, parking ticketing, and closed-loop prepaid card issuance.',
    nodes: ['Pay', 'Park', 'Connect', 'POS hardware'],
    detail: 'A conceptual view of the suite’s product domains and their shared physical-device context, rather than a claim about its internal module boundaries.'
  },
  {
    slug: 'onedi-media', number: '03', category: 'Android TV & media', title: 'OneDi Media & PIS',
    subtitle: 'The right information. On a bigger screen.',
    description: 'Android TV digital signage for real-time schedules and dynamic advertising in passenger environments.',
    tags: ['Android TV', 'Digital signage', 'Passenger information'], shape: 'board',
    problem: 'Passenger environments need timely scheduling information and advertising delivered on large-screen devices.',
    contribution: 'Developed Android TV media and passenger information systems at Technovia Info Solutions, supporting a digital signage network with scheduling updates and dynamic advertisements.',
    approach: 'The system brings two content domains—passenger information and advertising—to an Android TV surface. Real-time scheduling updates keep the information relevant, while dynamic advertisements give the display a second operational purpose.',
    integrations: 'Android TV · Real-time scheduling updates · Dynamic advertising',
    outcome: 'A production Android TV digital signage network delivering real-time scheduling updates and dynamic advertisements in passenger environments.',
    nodes: ['Schedules', 'Advertisements', 'Android TV', 'Passengers'],
    detail: 'A product-level information flow: scheduling and media content reach passengers through Android TV. The visual is an illustration, not a production screenshot.'
  },
  {
    slug: 'chandini-dsr', number: '04', category: 'Enterprise & field operations', title: 'Chandini Automobiles DSR',
    subtitle: 'Field operations, connected beyond the office.',
    description: 'Offline-capable field sales, ledger synchronization, and payment collection for enterprise operations.',
    tags: ['Offline workflows', 'Ledger sync', 'Field sales'], shape: 'terrain',
    problem: 'Field sales and payment collection take place outside the office, where a dependable network connection cannot be assumed.',
    contribution: 'Worked on the Chandini Automobiles DSR production system at Technovia Info Solutions, covering offline-capable enterprise field sales, real-time ledger synchronization, and field payment collection.',
    approach: 'The engineering focus is continuity between local field activity and synchronized business records. Offline-capable sales workflows allow work to continue in the field, while ledger synchronization connects that activity to enterprise records.',
    integrations: 'Android · Offline field sales · Ledger synchronization · Payment collection',
    outcome: 'An offline-capable enterprise system bringing field sales, real-time ledger synchronization, and field payment collection into a connected operational workflow.',
    nodes: ['Field sales', 'Local activity', 'Ledger sync', 'Business records'],
    detail: 'A conceptual flow linking work performed in the field with synchronized business records, without exposing private customer or transaction data.'
  }
];

// First-screen skills. The third value is the shape the dot field takes.
export const skills = [
  ['Languages', 'Kotlin, Java, Dart, Python, SQL, C/C++ (JNI basics)', 'braces'],
  ['Apps', 'Android, Jetpack Compose, Android TV, Flutter, Kotlin Multiplatform', 'phone'],
  ['Architecture', 'Clean Architecture, MVVM, MVI, offline-first, multi-module', 'layers'],
  ['Data and APIs', 'Room, REST, WebSockets, Firebase, Retrofit', 'nodes'],
  ['Payments', 'NFC, smart cards, PAX, Worldline, PineLabs, Mosambee', 'terminal'],
  ['Delivery', 'GitHub Actions, CI/CD, JUnit, Mockk, code review', 'loop']
];
// What I solved, what I used, and where the same problem shows up in other stacks.
export const carries = [
  ['Keeping data right when the network fails', 'Room, WorkManager, offline-first sync', 'Job queues, sync services, offline web apps'],
  ['Talking to hardware and vendor SDKs', 'NFC, four payment terminal brands, thermal printers', 'Third-party APIs, integrations, connected devices'],
  ['Interfaces on any screen', 'Compose, XML views, Android TV, Flutter', 'Web and desktop front ends'],
  ['Making slow software fast', 'Android Studio Profiler, LeakCanary', 'Performance work on any runtime'],
  ['Shipping without surprises', 'Unit tests, code review, GitHub Actions', 'Any team that uses Git']
];
export const more = 'I also work with Coroutines, Flow, Dagger-Hilt, OkHttp, DataStore, Compose Multiplatform, Android Studio Profiler, Postman, and AI tools (ChatGPT, Gemini in Android Studio, Claude).';
// Role-wide outcomes, as reported in all three resumes. Never tie these to one project.
export const record = [
  ['10+', 'production Android apps across fintech, transit, parking, TV and field operations'],
  ['1,000+', 'live transactions a day through my payment terminal integrations'],
  ['99.9%', 'transaction continuity on patchy networks'],
  ['28%', 'faster cold starts, after profiling and clearing memory leaks'],
  ['40%+', 'faster delivery with AI-assisted development'],
  ['2', 'junior engineers mentored']
];
export const history = [
  ['2026', 'IBM AI Developer Professional', 'Certification'],
  ['2026', 'Google AI Essentials', 'Certification'],
  ['2025', 'IBM Flutter & Dart', 'Certification'],
  ['2023', 'Promising Performer Award', 'Technovia Info Solutions'],
  ['2019 to 2022', 'B.Sc. Computer Science', 'Kannur University, Kerala']
];
export const spoken = 'English (full professional), Malayalam (native), Hindi (working) and German (elementary)';
export const regions = [
  ['India', 'On-site, hybrid or remote'],
  ['GCC', 'Ready to move to the UAE, Qatar or Oman'],
  ['Europe', 'Open to Germany, the UK and Europe']
];
