export default function Privacy() {
  return (
    <article className="legal">
      <h1>Privacy policy</h1>
      <p className="hint">Last updated: December 2026. Jobbie is a demonstration project.</p>

      <h2>What we collect</h2>
      <ul>
        <li>Account details: username, email, password (stored only in scrambled form), role.</li>
        <li>Profile details you choose to add: phone number, area, a short bio, and a saved area for finding jobs.</li>
        <li>Job details: title, description, pay, time, place, address and photos.</li>
        <li>Activity: applications, reviews, reports, and the note you send when asking for verification.</li>
      </ul>

      <h2>Who can see what</h2>
      <ul>
        <li>Job pages, photos, ratings and reviews are public.</li>
        <li>The exact place and address of a job are visible only to its host and to workers the host has accepted. Everyone else sees an approximate area.</li>
        <li>Phone numbers are shared only between a host and a worker after the host accepts the worker.</li>
        <li>Your saved area is visible only to you. Reports are visible only to the Jobbie team.</li>
      </ul>

      <h2>Photos</h2>
      <p>
        When you upload a photo, Jobbie saves a fresh copy without the hidden data that phones add,
        such as GPS location and camera details.
      </p>

      <h2>Other services your browser contacts</h2>
      <ul>
        <li>OpenFreeMap supplies the map tiles, built from OpenStreetMap data.</li>
        <li>OpenStreetMap&rsquo;s Nominatim finds a place when you search for an area that is not in our list.</li>
        <li>OSRM calculates a route only when you press Show route. It receives your current position and the job&rsquo;s position.</li>
        <li>Mapillary supplies street-level photos if that feature is switched on.</li>
        <li>Links to Google Maps, Google Street View and WhatsApp open those services, which have their own policies.</li>
      </ul>

      <h2>Keeping and deleting data</h2>
      <p>
        Data is kept while your account exists. To ask for your data to be deleted, write to
        [your email].
      </p>

      <h2>Contact</h2>
      <p>Questions about privacy can be sent to [your email].</p>

      <p className="hint">
        This is a plain-language draft for a demonstration project. It is not legal advice.
      </p>
    </article>
  )
}