const digitsOf = (phone) => phone.replace(/\D/g, '')

export function telLink(phone) {
  return `tel:${phone.startsWith('+') ? '+' : ''}${digitsOf(phone)}`
}

// WhatsApp wants the number in international form without the plus sign.
export function whatsappLink(phone, text) {
  let digits = digitsOf(phone)
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1)
  if (digits.length === 10) digits = `91${digits}`
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}