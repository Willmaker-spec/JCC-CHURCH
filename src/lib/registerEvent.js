import { supabase } from './supabase'

export async function registerEvent(eventSlug, formData) {
  if (!supabase) {
    throw new Error('Registration is temporarily unavailable. Please try again later.')
  }

  const { fullName, email, phone, privacyConsent, ...answers } = formData
  if (privacyConsent !== true) {
    throw new Error('Please confirm the event registration privacy notice before submitting.')
  }

  const { error } = await supabase.from('event_registrations').insert({
    event_slug: eventSlug,
    full_name: fullName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    privacy_consent: privacyConsent,
    answers,
  })

  if (error) {
    console.error('Unable to save event registration:', error)
    throw new Error('Unable to save your registration right now. Please try again.')
  }
}
