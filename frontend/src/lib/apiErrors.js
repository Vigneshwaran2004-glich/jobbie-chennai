// Turns a Django REST error response into { fieldName: 'message' }, plus a 'general' message.
export function fieldErrors(error) {
  const data = error.response?.data
  if (!data) return { general: 'Cannot reach the server. Is it running?' }
  if (typeof data !== 'object') return { general: 'Something went wrong. Please try again.' }
  if (typeof data.detail === 'string') return { general: data.detail }

  const result = {}
  for (const [field, messages] of Object.entries(data)) {
    const text = [].concat(messages).join(' ')
    if (field === 'non_field_errors') result.general = text
    else result[field] = text
  }
  return result
}