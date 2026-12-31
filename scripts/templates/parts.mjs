import { profile, projects, skills, carries, more, record, history, spoken, regions } from '../../src/content.mjs';

export const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const paths = {
  pause: '<path d="M8 5v14M16 5v14"/>',
  down: '<path d="M12 4v12m-5-5 5 5 5-5M5 20h14"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  out: '<path d="M8 5h11v11M19 5 5 19"/>'
};
// Phones get a smaller file. It still has two pixels for every one it is shown at.
const photo = `<picture><source media="(max-width: 499px)" srcset="/assets/portrait-phone.webp" width="680" height="912"><img src="/assets/portrait.webp" width="1000" height="1341" alt="Portrait of Ruzain Abdurahman" fetchpriority="high"></picture>`;
export const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`;
// An empty stage is a place for the sculpture. The script fills it.
const stage = name => `<div class="stage" data-space="${name}" aria-hidden="true"></div>`;

const kotlin = `// The payment and its outbox row are saved together, or not at all.
@Transaction
open suspend fun pay(payment: PaymentEntity) {
    insertPayment(payment)
    insertOutbox(OutboxEntity(paymentId = payment.id))
}

// Sends whatever is waiting. WorkManager retries when the network returns.
override suspend fun doWork(): Result =
    if (outbox.pushPending()) Result.success() else Result.retry()`;
const python = `# The payment and its outbox row are saved together, or not at all.
def pay(db: sqlite3.Connection, payment_id: str, amount: int) -> None:
    with db:
        db.execute("INSERT INTO payment VALUES (?, ?)", (payment_id, amount))
        db.execute("INSERT INTO outbox VALUES (?)", (payment_id,))

# Sends whatever is waiting. Stops at the first failure and tries again later.
def push_pending(db: sqlite3.Connection, send: Callable[[str], bool]) -> bool:
    for (payment_id,) in db.execute("SELECT payment_id FROM outbox").fetchall():
        if not send(payment_id):
            return False
        with db:
            db.execute("DELETE FROM outbox WHERE payment_id = ?", (payment_id,))
    return True`;
const paint = source => escapeHtml(source).split('\n').map(line => /^\s*(\/\/|#)/.test(line) ? `<i>${line}</i>` : line.replace(/\b(open|suspend|fun|override|if|else|def|with|for|in|not|return|None|True|False)\b/g, '<b>$1</b>')).join('\n');

const hero = () => `<section class="hero" id="start" aria-labelledby="h-start">
  <div class="first"><div class="stage poster" data-space="hero"><div class="lockup"><h1 id="h-start"><span data-line>Ruzain</span> <span data-line>Abdurahman</span></h1><p><span data-line>Software developer</span> <span data-line>open to any stack</span></p></div>${photo}</div>
  <ul class="index five" aria-label="Skills">${skills.map(([name, list]) => `<li><button type="button" aria-pressed="false">${name}</button><p>${escapeHtml(list)}</p></li>`).join('')}</ul>
  <p class="detail" aria-hidden="true">Kotlin, Android, Compose, Flutter, Java, Python, SQL, NFC payments, REST, offline sync and CI/CD</p></div>
  <div class="intro"><p>Almost four years of production Android apps that take payments, run on buses and work offline. Free to start now in India, the GCC, Europe or remotely.</p><p class="hint">None of the pieces above ever move.<br>Only your view does. <span class="by-mouse">Drag</span><span class="by-touch">Swipe</span> to turn it<span class="by-tilt">, or tilt your phone</span>.</p><p class="actions"><a class="button" href="#resumes">Get my resume</a><a class="button quiet" href="mailto:${profile.email}?subject=Software%20developer%20role">Email me</a></p></div>
</section>`;
const lines = {
  'onedi-transit': ['Bus ticketing that never waits for a signal', 'Offline-first ticket sales on payment terminals, tap-and-pay for riders, and a companion app for drivers.', 'Kotlin, Room, WorkManager, NFC, payment SDKs'],
  'onedi-smart-pos': ['Pay, park and top up on one terminal', 'Card payments, parking tickets and prepaid cards across three production modules.', 'PAX, PineLabs, Worldline, Mosambee, smart cards'],
  'onedi-media': ['Live schedules on the screens passengers watch', 'An Android TV network that shows real-time schedules with advertising on the same screen.', 'Android TV, real-time updates, digital signage'],
  'chandini-dsr': ['The office ledger, out on the road', 'Field sales and payment collection that keep working offline and sync back to the books.', 'Android, offline sales, ledger sync']
};
const work = () => `<section class="band" id="work" aria-labelledby="h-work"><h2 id="h-work">Four systems in production</h2>${stage('work')}
  <ul class="index four">${projects.map(p => { const [head, text, uses] = lines[p.slug]; return `<li id="${p.slug}"><h3><a href="/work/${p.slug}.html">${escapeHtml(p.title)}</a></h3><p class="head">${head}</p><p>${text}</p><p class="uses">${uses}</p><p class="go" aria-hidden="true">Read the case study ${icon('arrow')}</p></li>`; }).join('')}</ul></section>`;
const offline = () => `<section class="band" id="offline" aria-labelledby="h-offline">${stage('sync')}<div class="pair"><div class="copy"><h2 id="h-offline">Cut the connection</h2><p class="lead">Much of what I’ve shipped has to work where the signal doesn’t.</p><p>Go offline, make a few payments, then reconnect. The word only lines up when nothing is waiting.</p><p class="fine">No money moves and nothing leaves this page. The queue is real: it’s stored in this browser and survives a reload.</p></div>
  <div class="copy">  <div class="demo"><div class="demo-top"><p id="signal"><b>Online</b></p><label class="switch"><span>Connection</span><input type="checkbox" role="switch" id="signal-switch" checked></label></div><button type="button" class="button" id="pay">Make a payment</button><p id="count" role="status">No payments yet.</p><ol id="payments" aria-label="Latest payments"></ol></div>
  <details><summary>How I’d write it</summary><div class="tabs" role="group" aria-label="Language"><button type="button" data-code="kotlin" aria-pressed="true">Kotlin</button><button type="button" data-code="python" aria-pressed="false">Python</button></div><pre id="code-kotlin" tabindex="0" aria-label="Kotlin code"><code>${paint(kotlin)}</code></pre><pre id="code-python" tabindex="0" aria-label="Python code"><code>${paint(python)}</code></pre></details></div></div></section>`;
const anyStack = () => `<section class="band" id="skills" aria-labelledby="h-skills">${stage('stack')}<h2 id="h-skills">Android so far, any stack next</h2><p class="lead">I’ve shipped on Android. The problems I solved there turn up everywhere.</p>
  <table class="carries"><thead><tr><th scope="col">What I’ve solved</th><th scope="col">With</th><th scope="col">Where it carries over</th></tr></thead><tbody>${carries.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td data-label="With">${b}</td><td data-label="Carries over to">${c}</td></tr>`).join('')}</tbody></table><p class="fine">${more}</p></section>`;
const experience = () => `<section class="band" id="experience" aria-labelledby="h-experience"><h2 id="h-experience">Three years, ten months at Technovia</h2><p class="lead">Android Developer, January 2023 to October 2026</p>${stage('record')}
  <ul class="index six">${record.map(([n, d]) => `<li><strong>${n}</strong><p>${d}</p></li>`).join('')}</ul>
  <h3>Education and recognition</h3><ul class="history">${history.map(([y, a, b]) => `<li><span>${y}</span><div><strong>${escapeHtml(a)}</strong><br>${escapeHtml(b)}</div></li>`).join('')}</ul></section>`;
const contact = () => `<section class="band" id="contact" aria-labelledby="h-contact"><div class="stage poster" data-space="contact"><h2 class="lockup" id="h-contact"><span class="row"><span data-line>I can</span> <span data-line>start</span></span> <span data-line>tomorrow</span></h2></div>
  <div class="pair"><div class="copy"><p class="lead">Android, backend, web or something new to me. Tell me what you’re building.</p><p><a class="mail" href="mailto:${profile.email}?subject=Software%20developer%20role">${profile.email}</a></p><p class="links"><a href="${profile.linkedin}">LinkedIn ${icon('out')}</a><a href="${profile.github}">GitHub ${icon('out')}</a></p><p class="fine">I’m based in Ernakulam, India. I speak ${spoken}.</p></div>
  <div class="copy"><h3 id="resumes">Resumes</h3><ul class="files">${regions.map(([r, note]) => `<li><a href="/resumes/Resume_Ruzain_Android_${r}.pdf" download><strong>${r}</strong> <span>${note}<span class="sr">, download the PDF resume</span></span> ${icon('down')}</a></li>`).join('')}</ul></div></div></section>`;
export const homeMain = () => [hero(), work(), offline(), anyStack(), experience(), contact()].join('\n');

export const topBar = home => { const to = home ? '' : '/'; return `<header class="bar"><a class="mark" href="/${home ? '#start' : ''}" aria-label="Ruzain Abdurahman, home">Ruzain Abdurahman</a><nav aria-label="Main"><a href="${to}#work">Work</a><a href="${to}#skills">Skills</a><a href="${to}#experience">Experience</a><a href="${to}#contact">Contact</a></nav><a class="resume" href="${to}#resumes">Resume</a><button type="button" id="motion" aria-pressed="false" hidden>${icon('pause')}<span>Stop motion</span></button></header>`; };

export const casePage = (p, i) => {
  const next = projects[(i + 1) % projects.length];
  return `<main class="case" id="content"><div class="case-top"><div class="copy"><h1 style="view-transition-name:t-${p.slug}">${escapeHtml(p.title)}</h1><p class="lead">${escapeHtml(p.description)}</p></div>${stage(p.slug)}</div>
  <div class="case-body"><section><h2>The problem</h2><p>${escapeHtml(p.problem)}</p></section><section><h2>What I built</h2><p>${escapeHtml(p.contribution)}</p></section><section><h2>How it works</h2><p>${escapeHtml(p.approach)}</p><ol class="flow">${p.nodes.map(n => `<li>${escapeHtml(n)}</li>`).join('')}</ol></section><section><h2>Result</h2><p>${escapeHtml(p.outcome)}</p></section><section><h2>Works with</h2><p>${escapeHtml(p.integrations.split(' · ').map((s, k) => k && /^(Closed|Payment|Parking|Offline|Ledger|Dynamic|Real)/.test(s) ? s[0].toLowerCase() + s.slice(1) : s).join(', '))}.</p></section></div>
  <nav class="case-next" aria-label="More work"><a class="button" href="/#contact">Contact me</a><a class="button quiet" href="/work/${next.slug}.html">Next: ${escapeHtml(next.title)}</a></nav></main>`;
};
