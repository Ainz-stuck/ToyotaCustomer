export function normalizeInquirySubject(value) {
  const subject = value.trim();
  if (!subject || [...subject].length > 120) {
    throw new Error('Subject must be between 1 and 120 characters.');
  }
  return subject;
}
