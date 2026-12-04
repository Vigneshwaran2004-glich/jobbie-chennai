import { MessageCircle, Phone } from 'lucide-react'
import { telLink, whatsappLink } from '../lib/contact.js'

export default function ContactCard({ name, phone, jobTitle }) {
  return (
    <div className="contact-card">
      <p className="contact-title">Contact {name}</p>

      {phone ? (
        <>
          <p className="contact-phone">{phone}</p>
          <div className="applicant-actions">
            <a className="btn btn-ink btn-small" href={telLink(phone)}>
              <Phone size={16} aria-hidden="true" /> Call
            </a>
            <a
              className="btn btn-outline btn-small"
              href={whatsappLink(phone, `Hi ${name}, this is about "${jobTitle}" on Jobbie.`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} aria-hidden="true" /> WhatsApp
            </a>
          </div>
        </>
      ) : (
        <p className="hint">
          {name} has not added a phone number yet. You can ask them to add one in their profile.
        </p>
      )}

      <p className="hint">
        Stay safe: tell a friend where you are going, and report anything that feels wrong.
      </p>
    </div>
  )
}