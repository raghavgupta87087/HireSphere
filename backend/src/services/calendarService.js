const formatIcsDate = (date) => {
  const d = new Date(date);
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
};

const escapeIcsText = (text = '') =>
  String(text).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

const generateInterviewIcs = ({
  interviewId,
  jobTitle,
  companyName,
  roundTitle,
  scheduledAt,
  durationMinutes = 45,
  meetingLinkOrLocation,
  notes = '',
}) => {
  const start = new Date(scheduledAt);
  const end = new Date(start.getTime() + Number(durationMinutes) * 60000);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HireSphere ATS//Interview Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:hiresphere-interview-${interviewId}@hiresphere.local`,
    `DTSTAMP:${formatIcsDate(new Date())}`,
    `DTSTART:${formatIcsDate(start)}`,
    `DTEND:${formatIcsDate(end)}`,
    `SUMMARY:${escapeIcsText(`${roundTitle} - ${jobTitle} at ${companyName}`)}`,
    `LOCATION:${escapeIcsText(meetingLinkOrLocation)}`,
    `DESCRIPTION:${escapeIcsText(`Interview Round: ${roundTitle}\nRole: ${jobTitle}\nCompany: ${companyName}\nMeeting Link/Location: ${meetingLinkOrLocation}\n${notes}`)}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n');
};

module.exports = { generateInterviewIcs };
