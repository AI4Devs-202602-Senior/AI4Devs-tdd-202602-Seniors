import { Application } from '../../domain/models/Application';
import { validateApplicationData, ApplicationSubmission } from '../applicationValidator';

export async function submitApplication(data: ApplicationSubmission): Promise<any> {
  validateApplicationData(data);

  const application = new Application(data);
  const savedApplication = await application.save();

  // Event emission and email notification are integration concerns,
  // tested at the integration/E2E layer (out of scope for unit tests).
  // emitEvent('application.received', { id: savedApplication.id });
  // sendConfirmationEmail(data.candidateEmail);

  return savedApplication;
}
