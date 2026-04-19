import React, { useState } from 'react';

const ApplicationForm = ({ vacancyId }) => {
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [consentGranted, setConsentGranted] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!consentGranted) {
      setError('Consent for data processing is required to submit your application');
      setSuccessMessage('');
      return;
    }

    try {
      const res = await fetch('http://localhost:3010/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vacancyId,
          candidateName,
          candidateEmail,
          consentGranted,
        }),
      });

      if (res.status === 201) {
        setSuccessMessage('Application submitted successfully. You will receive a confirmation email.');
        setError('');
      } else {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to submit application');
      }
    } catch (err) {
      setError('Error submitting application: ' + err.message);
      setSuccessMessage('');
    }
  };

  return (
    <form onSubmit={handleSubmit} aria-label="application-form">
      <div>
        <label htmlFor="candidateName">Full Name</label>
        <input
          id="candidateName"
          type="text"
          value={candidateName}
          onChange={(e) => setCandidateName(e.target.value)}
          required
        />
      </div>
      <div>
        <label htmlFor="candidateEmail">Email</label>
        <input
          id="candidateEmail"
          type="email"
          value={candidateEmail}
          onChange={(e) => setCandidateEmail(e.target.value)}
          required
        />
      </div>
      <div>
        <label>
          <input
            type="checkbox"
            checked={consentGranted}
            onChange={(e) => setConsentGranted(e.target.checked)}
            data-testid="consent-checkbox"
          />
          {' '}I consent to the processing of my personal data
        </label>
      </div>
      <button type="submit">Submit Application</button>
      {error && <div role="alert" className="error">{error}</div>}
      {successMessage && <div role="status" className="success">{successMessage}</div>}
    </form>
  );
};

export default ApplicationForm;
