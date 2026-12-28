import { useEffect, useRef, useState } from 'react'
import { CONTACT_URL, moneyViews, PLAY_URL, PRIVACY_URL, toolGroups } from './content.js'
import EmiCalculator from './EmiCalculator.jsx'
import { useReveal } from './motion.js'
import Turn from './Turn.jsx'

const links = [['#money', 'Money'], ['#daily', 'Daily life'], ['#health', 'Health'], ['#calculators', 'Calculators'], ['#privacy', 'Privacy'], ['#tools', 'All tools']]

/** Product pictures, made by render/render.mjs from the app's own screens. */
function Shot({ name, eager = false, ...img }) {
  return <img className={`shot ${name}-shot`} src={`./shots/${name}.webp`} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} {...img} />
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

function Hero() {
  return (
    <section className="hero" id="top">
      <h1>MAVIQ</h1>
      <p className="tagline">Your whole day in one app.</p>
      <p className="actions">
        {PLAY_URL ? <a className="pill" href={PLAY_URL}>Get it on Google Play</a> : <a className="pill" href="#money">Take a look</a>}
        <a className="link" href="#calculators">Try the EMI calculator</a>
      </p>
      <p className="note">{PLAY_URL ? 'Free for Android.' : 'Free for Android. Coming soon to Google Play.'}</p>
      <Shot name="hero" width="2400" height="1440" alt="Three phones showing the Daily Life, home and Health pages of MAVIQ" eager />
    </section>
  )
}

/** Pills that open into a description, next to a phone that shows the matching screen. */
function Money() {
  const [active, setActive] = useState(0)
  return (
    <section className="money" id="money">
      <Turn>
        <h2><span>Know your money.</span> <span className="late">Down to the last rupee.</span></h2>
      </Turn>
      <div className="viewer" data-reveal>
        <div className="phone">
          {moneyViews.map((v, i) => (
            <img key={v.screen} src={`./screens/${v.screen}.webp`} alt={i === active ? v.alt : ''} aria-hidden={i !== active} width="694" height="1382" className={i === active ? 'on' : ''} loading="lazy" />
          ))}
        </div>
        <ul>
          {moneyViews.map((v, i) => (
            <li key={v.screen} className={i === active ? 'on' : ''}>
              <button type="button" aria-expanded={i === active} onClick={() => setActive(i)}><span className="plus" aria-hidden="true" />{v.name}</button>
              <div className="fold"><p><strong>{v.name}.</strong> {v.text}</p></div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Tiles() {
  return (
    <section className="tiles">
      <div className="tile" id="daily">
        <h2 data-reveal>Daily life</h2>
        <p data-reveal>Notes, to-dos, shopping, birthdays and medicine times. Remembered for you.</p>
        <Shot name="daily" width="1200" height="1300" alt="Daily Life page with to-do, notes, shopping, birthday and medicine cards" />
      </div>
      <div className="tile" id="health">
        <h2 data-reveal>Health</h2>
        <p data-reveal>Set a step goal, record a walk with its route, and log your water and weight.</p>
        <Shot name="health" width="1200" height="1300" alt="Health page with 3200 steps and half of the day's water" />
      </div>
    </section>
  )
}

function Privacy() {
  return (
    <section className="privacy" id="privacy">
      <h2 data-reveal>What you enter stays on your phone.</h2>
      <p className="intro" data-reveal>There is no MAVIQ account and no MAVIQ server. The developer never receives your data.</p>
      <div className="facts">
        <p data-reveal><strong>No ads. No tracking.</strong> The internet is used only for walk maps and place names. Everything else works offline.</p>
        <p data-reveal><strong>Locked your way.</strong> Open the app with a PIN, fingerprint or face. Screenshots are blocked.</p>
        <p data-reveal><strong>Card numbers, encrypted.</strong> The key stays in your phone, and the numbers never go into a backup or an export.</p>
      </div>
      <a className="link" href={PRIVACY_URL}>Read the privacy policy</a>
    </section>
  )
}

function Tools() {
  const row = useRef(null)
  const [ends, setEnds] = useState([true, false])
  const update = () => {
    const el = row.current
    setEnds([el.scrollLeft < 8, el.scrollLeft + el.clientWidth > el.scrollWidth - 8])
  }
  useEffect(() => {
    update()
    addEventListener('resize', update)
    return () => removeEventListener('resize', update)
  }, [])
  const move = (by) => row.current.scrollBy({ left: by * (row.current.firstElementChild.offsetWidth + 20) })
  return (
    <section className="tools" id="tools">
      <h2 data-reveal>{toolGroups.reduce((n, g) => n + g.tools.length, 0)} tools. One app.</h2>
      <div className="row" ref={row} onScroll={update} tabIndex="0" role="group" aria-label="Tools by group">
        {toolGroups.map((g) => (
          <article key={g.name} data-reveal>
            <h3>{g.name}</h3>
            <p>{g.line}</p>
            <ul>
              {g.tools.map(([icon, name]) => <li key={icon}><img src={`./icons/${icon}.svg`} alt="" width="44" height="44" loading="lazy" />{name}</li>)}
            </ul>
          </article>
        ))}
      </div>
      <div className="paddles">
        <button type="button" aria-label="Previous" disabled={ends[0]} onClick={() => move(-1)}><i /></button>
        <button type="button" aria-label="Next" disabled={ends[1]} onClick={() => move(1)}><i /></button>
      </div>
    </section>
  )
}

export default function App() {
  useReveal()
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Money />
        <Tiles />
        <section className="calculators" id="calculators">
          <h2 data-reveal>Know the EMI before you sign.</h2>
          <p className="intro" data-reveal>Try it here. The app has the same calculator, along with GST, interest, discount, percentage, age and dates.</p>
          <EmiCalculator />
        </section>
        <Privacy />
        <Tools />
        <section className="end">
          <h2 data-reveal>Your whole day in one app.</h2>
          <p data-reveal>{PLAY_URL ? <a className="pill" href={PLAY_URL}>Get it on Google Play</a> : 'Coming soon to Google Play.'}</p>
          <Shot name="money" width="2400" height="1300" alt="Three phones lying side by side with expenses, a monthly report and due dates" />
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
