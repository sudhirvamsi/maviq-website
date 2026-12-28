import { useEffect, useRef, useState } from 'react'
import { CONTACT_URL, moneySteps, PLAY_URL, PRIVACY_URL, toolGroups } from './content.js'
import EmiCalculator from './EmiCalculator.jsx'

function Phone({ screen, alt = '', className = '', eager = false }) {
  return (
    <div className={`phone ${className}`}>
      <img src={`./screens/${screen}.webp`} alt={alt} width="694" height="1382" loading={eager ? 'eager' : 'lazy'} />
    </div>
  )
}

function GetApp({ className = '' }) {
  return PLAY_URL ? (
    <a className={`button ${className}`} href={PLAY_URL}>Get it on Google Play</a>
  ) : (
    <p className={`soon ${className}`}>Coming soon to Google Play</p>
  )
}

function Nav() {
  return (
    <header className="nav">
      <nav aria-label="Main">
        <a className="brand" href="#top"><img src="./icon.png" alt="" width="28" height="28" />MAVIQ</a>
        <a href="#money">Money</a>
        <a href="#day">Daily life</a>
        <a href="#calculators">Calculators</a>
        <a href="#privacy">Privacy</a>
        <a href="#tools">All tools</a>
      </nav>
    </header>
  )
}

function Hero() {
  return (
    <section className="hero" id="top">
      <h1>Your whole day.{' '}<br />One app.</h1>
      <p className="lead">Money, health and daily life, together on your Android phone. Free, with no account to create.</p>
      <GetApp />
      <div className="trio">
        <Phone screen="daily" className="left" alt="Daily Life page with to-dos, notes and shopping" eager />
        <Phone screen="home" className="front" alt="MAVIQ home page with this month's balance and bank accounts" eager />
        <Phone screen="health" className="right" alt="Health page with steps and water" eager />
      </div>
    </section>
  )
}

/** The phone stays in view while the text beside it moves on and changes its screen. */
function Money() {
  const [active, setActive] = useState(0)
  const steps = useRef([])
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number(e.target.dataset.step))),
      { rootMargin: '-50% 0px -50% 0px' },
    )
    steps.current.forEach((s) => seen.observe(s))
    return () => seen.disconnect()
  }, [])
  return (
    <section className="money" id="money">
      <h2>Know your money,{' '}<br />down to the last rupee.</h2>
      <div className="story">
        <div className="steps">
          {moneySteps.map((s, i) => (
            <article key={s.screen} data-step={i} ref={(el) => { steps.current[i] = el }} className={i === active ? 'step on' : 'step'}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <Phone screen={s.screen} alt={s.alt} className="inline" />
            </article>
          ))}
        </div>
        <div className="stage" aria-hidden="true">
          <div className="phone">
            {moneySteps.map((s, i) => (
              <img key={s.screen} src={`./screens/${s.screen}.webp`} alt="" width="694" height="1382" className={i === active ? 'on' : ''} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function Day() {
  return (
    <section className="day" id="day">
      <div className="panel daily">
        <h2>Remember less.</h2>
        <p>Notes, to-dos, shopping, birthdays and medicine times. MAVIQ keeps track and reminds you.</p>
        <Phone screen="daily" alt="Daily Life page with to-do, notes, shopping, birthday and medicine cards" />
      </div>
      <div className="panel health">
        <h2>Walk more.</h2>
        <p>Set a step goal, record a walk with its route, and log water and weight along the way.</p>
        <Phone screen="health" alt="Health page with 3200 steps and half of the day's water" />
      </div>
    </section>
  )
}

function Privacy() {
  return (
    <section className="privacy" id="privacy">
      <h2>What you enter{' '}<br />stays on your phone.</h2>
      <p className="lead">There is no MAVIQ account and no MAVIQ server. The developer never receives your data.</p>
      <dl>
        <div><dt>No ads, no tracking</dt><dd>The internet is used only for walk maps and place names. Everything else works offline.</dd></div>
        <div><dt>Locked your way</dt><dd>Open the app with a PIN, fingerprint or face. Screenshots are blocked.</dd></div>
        <div><dt>Card numbers encrypted</dt><dd>The key stays in your phone, and the numbers never go into a backup or an export.</dd></div>
      </dl>
      <a className="more" href={PRIVACY_URL}>Read the privacy policy</a>
    </section>
  )
}

function Tools() {
  return (
    <section className="tools" id="tools">
      <h2>{toolGroups.reduce((n, g) => n + g.tools.length, 0)} tools. One icon{' '}<br />on your home screen.</h2>
      {toolGroups.map((g) => (
        <div className="group" key={g.name}>
          <h3>{g.name}</h3>
          <ul>
            {g.tools.map(([icon, name]) => (
              <li key={icon}><img src={`./icons/${icon}.svg`} alt="" width="52" height="52" loading="lazy" />{name}</li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Money />
        <Day />
        <section className="calculators" id="calculators">
          <div>
            <h2>Know the EMI before you sign.</h2>
            <p>Try it here. The app has the same calculator, along with GST, interest, discount, percentage, age and dates.</p>
          </div>
          <EmiCalculator />
        </section>
        <Privacy />
        <Tools />
        <section className="end">
          <img src="./icon.png" alt="" width="96" height="96" loading="lazy" />
          <h2>Start with today.</h2>
          <GetApp />
        </section>
      </main>
      <footer>
        <p>MAVIQ is for Android phones and tablets. Health features are for general information and are not medical advice. Screens show sample data.</p>
        <p><a href={PRIVACY_URL}>Privacy policy</a><a href={CONTACT_URL}>Contact</a></p>
      </footer>
    </>
  )
}
