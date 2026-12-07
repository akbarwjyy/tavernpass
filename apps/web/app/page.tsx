import EventDirectory from "./event-directory";

const attendeeSteps = [
  {
    number: "01",
    title: "Find an event",
    description: "Browse public events and check the details before you claim.",
  },
  {
    number: "02",
    title: "Claim with your wallet",
    description: "A confirmed claim ties one free ticket to your wallet.",
  },
  {
    number: "03",
    title: "Approve entry",
    description: "At the gate, scan the ticket reference and approve check-in from its owner wallet.",
  },
];

export default function Home() {
  return (
    <>
      <header className="site-header">
        <a className="wordmark" href="#top" aria-label="TavernPass home">
          TAVERN<span>PASS</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#events">Events</a>
          <a href="/my-ticket">My ticket</a>
          <a href="/gate">Gate</a>
          <a href="#how-it-works">How it works</a>
          <a href="/organizer/dashboard">Organizer dashboard</a>
          <a className="nav-action" href="/organizer">Create an event</a>
        </nav>
      </header>

      <main id="top">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">Event access, with the owner in control</p>
            <h1 id="hero-title">One ticket.<br />One owner.<br />One entry.</h1>
            <div className="hero-bottom">
              <p className="hero-description">
                Find an event, claim your place with a wallet, and approve your
                own check-in at the door.
              </p>
              <a className="button button-light" href="#events">Browse events</a>
            </div>
          </div>
          <div className="hero-mark" aria-hidden="true">
            <span>TP</span>
            <span className="hero-mark-caption">A ticket is a reference.<br />Ownership is verified on-chain.</span>
          </div>
          <p className="hero-index" aria-hidden="true">GNOLAND / 001</p>
        </section>

        <section className="events-section section-wrap" id="events" aria-labelledby="events-title">
          <div className="section-heading">
            <p className="eyebrow">Open doors</p>
            <h2 id="events-title">Find your next gathering.</h2>
            <p>Events published by organizers will appear here.</p>
          </div>
          <EventDirectory />
        </section>

        <section className="process-section" id="how-it-works" aria-labelledby="process-title">
          <div className="section-wrap">
            <div className="process-intro">
              <p className="eyebrow">From claim to check-in</p>
              <h2 id="process-title">Your wallet stays in the loop.</h2>
            </div>
            <ol className="steps-list">
              {attendeeSteps.map((step) => (
                <li className="step" key={step.number}>
                  <span className="step-number">{step.number}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="organizer-section section-wrap" id="organizers" aria-labelledby="organizer-title">
          <p className="eyebrow">For event organizers</p>
          <div className="organizer-content">
            <h2 id="organizer-title">Publish an event.<br />Keep the door honest.</h2>
            <p>
              Event capacity, ticket ownership, and check-in status are verified
              by the TavernPass realm. Scanning a QR code alone never grants entry.
            </p>
          </div>
          <p className="organizer-note"><a className="text-link" href="/organizer">Create an event with your wallet</a> · <a className="text-link" href="/organizer/dashboard">View organizer dashboard</a></p>
        </section>
      </main>

      <footer className="site-footer">
        <a className="wordmark" href="#top">TAVERN<span>PASS</span></a>
        <p>One ticket. One owner. One entry.</p>
        <a href="#top">Back to top</a>
      </footer>
    </>
  );
}





