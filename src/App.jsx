import { useEffect, useState } from 'react'
import { CONTACT_URL, features, moneyViews, PLAY_URL, PRIVACY_URL, toolGroups } from './content.js'
import EmiCalculator from './EmiCalculator.jsx'
import { useMoves } from './moves.js'
import { useReveal } from './motion.js'
import Stage from './Stage.jsx'

const links = [['#money', 'Money'], ['#daily', 'Daily life'], ['#health', 'Health'], ['#calculators', 'Calculators'], ['#privacy', 'Privacy'], ['#tools', 'All tools']]

/** The place of a 3D scene. The picture is for browsers without 3D. */
function Slot({ name, shot, alt = '' }) {
  return <div className="slot" data-slot={name}>{shot && <img src={`./shots/${shot}.webp`} alt={alt} loading="lazy" />}</div>
}

function Nav() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const wide = matchMedia('(min-width: 734px)')
    const close = () => setOpen(false)
    const onKey = (e) => e.key === 'Escape' && close()
    document.body.style.overflow = 'hidden'
    addEventListener('keydown', onKey)
    wide.addEventListener('change', close)
    return () => {
      document.body.style.overflow = ''
      removeEventListener('keydown', onKey)
      wide.removeEventListener('change', close)
    }
  }, [open])
  return (
    <header className={open ? 'nav open' : 'nav'}>
      <nav aria-label="Main">
        <a className="brand" href="#top" onClick={() => setOpen(false)}><img src="./icon.png" alt="" width="22" height="22" />MAVIQ</a>
        <ul id="menu">
          {links.map(([href, name]) => <li key={href}><a href={href} onClick={() => setOpen(false)}>{name}</a></li>)}
        </ul>
        <button type="button" className="toggle" aria-label="Menu" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}><i /><i /></button>
      </nav>
    </header>
  )
}

const services = toolGroups.flatMap((g) => g.tools)

function Hero() {
  return (
    <section className="hero" id="top" data-lake>
      <Slot name="hero" shot="hero" alt="The services of MAVIQ floating over a lake at dawn" />
      <div className="loader" role="progressbar" aria-label="Loading the 3D scene">
        <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
          <defs><clipPath id="horizon"><path d="M0 0H120V46L103 38L60 78L17 38L0 46Z" /></clipPath></defs>
          <g clipPath="url(#horizon)"><g className="rising">
            <circle cx="60" cy="38" r="14" />
            <path d="M60 17v-7M45 22l-4-6M75 22l4-6M35 33l-7-2M85 33l7-2" />
          </g></g>
          <path className="em" d="M20 98V48L60 86L100 48V98" />
        </svg>
        <span><i /></span>
      </div>
      <div className="words">
        <div>
          <h1>Your whole day<br />in one app</h1>
          <p className="intro">Money, health and daily life. Free for Android{PLAY_URL ? '.' : ', coming soon to Google Play.'}</p>
          <p className="actions">
            <a className="pill line" href="#calculators">Try the EMI calculator</a>
            {PLAY_URL ? <a className="pill" href={PLAY_URL}>Get it on Google Play</a> : <a className="pill" href="#money">See what it does</a>}
          </p>
        </div>
        <a className="dive" href="#money">{services.length} services wait below the surface<i /></a>
      </div>
    </section>
  )
}

function Scene({ id, name, className = '', shot, alt, children }) {
  return (
    <section className={`scene ${className}`} id={id}>
      <div className="text">{children}</div>
      <Slot name={name} shot={shot} alt={alt} />
    </section>
  )
}

function Tools() {
  return (
    <section className="tools" id="tools">
      <h2 data-reveal>{services.length} tools. One app.</h2>
      <div className="groups">
        {toolGroups.map((g) => (
          <article key={g.name} data-reveal>
            <h3>{g.name}</h3>
            <p>{g.line}</p>
            <ul>
              {g.tools.map(([icon, name]) => <li key={icon} data-move={icon}><img src={`./icons/${icon}.svg`} alt="" width="56" height="56" />{name}</li>)}
            </ul>
          </article>
        ))}
      </div>
    </section>
  )
}

export default function App() {
  useReveal()
  useMoves()
  return (
    <>
      <Nav />
      <main>
        <Stage />
        <Hero />
        {moneyViews.map((v, i) => (
          <Scene key={v.screen} id={i ? undefined : 'money'} name={v.screen} className="money" shot={v.screen} alt={v.alt}>
            {i ? <h2 data-reveal>{v.name}</h2> : <h2 data-reveal>Know your money. Down to the last rupee.</h2>}
            <p className="intro" data-reveal>{v.text}</p>
          </Scene>
        ))}
        {features.map((f) => (
          <Scene key={f.show} id={f.id} name={f.show} className={f.look} shot={f.show} alt={f.alt}>
            <h2 data-reveal>{f.title}</h2>
            <p className="intro" data-reveal>{f.text}</p>
          </Scene>
        ))}
        <Scene id="calculators" name="loan" className="loan flip" shot="loan" alt="Two piles of coins">
          <h2 data-reveal>Know the EMI before you sign.</h2>
          <p className="intro" data-reveal>Move the sliders and watch the interest pile up. The app has the same calculator, along with GST, interest, discount, percentage, age and dates.</p>
          <EmiCalculator />
        </Scene>
        <Scene id="privacy" name="privacy" className="privacy" shot="privacy" alt="A closed padlock">
          <h2 data-reveal>What you enter stays on your phone.</h2>
          <p className="intro" data-reveal>There is no MAVIQ account and no MAVIQ server. The developer never receives your data.</p>
          <a className="link" href={PRIVACY_URL}>Read the privacy policy</a>
        </Scene>
        <div className="facts">
          <p data-reveal><strong>No ads. No tracking.</strong> The internet is used only for walk maps and place names. Everything else works offline.</p>
          <p data-reveal><strong>Locked your way.</strong> Open the app with a PIN, fingerprint or face. Screenshots are blocked.</p>
          <p data-reveal><strong>Card numbers, encrypted.</strong> The key stays in your phone, and the numbers never go into a backup or an export.</p>
        </div>
        <div className="belt" aria-hidden="true">
          <ul>{[...services, ...services].map(([icon, name], i) => <li key={i}>{name}</li>)}</ul>
        </div>
        <Tools />
        <section className="end" data-lake>
          <Slot name="end" shot="hero" />
          <div>
            <h2 data-reveal>Your whole day in one app.</h2>
            <p data-reveal>{PLAY_URL ? <a className="pill" href={PLAY_URL}>Get it on Google Play</a> : 'Coming soon to Google Play.'}</p>
          </div>
        </section>
      </main>
      <footer>
        <div>
          <p>Health features are for general information and are not medical advice. Screens show sample data.</p>
          <p>MAVIQ is made for Android phones and tablets. Google Play and Android are trademarks of Google LLC.</p>
          <hr />
          <p className="legal"><span>MAVIQ</span><a href={PRIVACY_URL}>Privacy policy</a><a href={CONTACT_URL}>Contact</a></p>
        </div>
      </footer>
    </>
  )
}
