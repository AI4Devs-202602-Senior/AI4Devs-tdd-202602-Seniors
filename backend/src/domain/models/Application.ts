import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class Application {
  id?: number;
  vacancyId: number;
  candidateName: string;
  candidateEmail: string;
  cvPath: string | null;
  consentGranted: boolean;
  status: string;
  createdAt: Date;

  constructor(data: any) {
    this.id = data.id;
    this.vacancyId = data.vacancyId;
    this.candidateName = data.candidateName;
    this.candidateEmail = data.candidateEmail;
    this.cvPath = data.cvPath ?? null;
    this.consentGranted = data.consentGranted;
    this.status = data.status || 'pending';
    this.createdAt = new Date();
  }

  async save(): Promise<any> {
    return (prisma as any).application.create({
      data: {
        vacancyId: this.vacancyId,
        candidateName: this.candidateName,
        candidateEmail: this.candidateEmail,
        cvPath: this.cvPath,
        consentGranted: this.consentGranted,
        status: this.status,
        createdAt: this.createdAt,
      },
    });
  }
}
