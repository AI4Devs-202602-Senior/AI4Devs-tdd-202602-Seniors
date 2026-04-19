export interface ApplicationSubmission {
  vacancyId: number;
  candidateName: string;
  candidateEmail: string;
  cvPath?: string | null;
  consentGranted: boolean;
}

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export function validateApplicationData(data: ApplicationSubmission): void {
  if (!data.vacancyId || typeof data.vacancyId !== 'number') {
    throw new Error('Vacancy ID is required');
  }
  if (!data.candidateName || data.candidateName.trim().length === 0) {
    throw new Error('Candidate name is required');
  }
  if (!data.candidateEmail || !EMAIL_REGEX.test(data.candidateEmail)) {
    throw new Error('Valid candidate email is required');
  }
  if (!data.consentGranted) {
    throw new Error('Consent for data processing is required to submit an application');
  }
}
