const fs = require('fs');
const pdfParse = require('pdf-parse');

const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Redux', 'Vue', 'Angular',
  'Node.js', 'Express', 'MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'GraphQL',
  'REST API', 'Python', 'Django', 'Flask', 'FastAPI', 'Java', 'Spring Boot',
  'C++', 'C#', '.NET', 'Go', 'Rust', 'Docker', 'Kubernetes', 'AWS', 'Azure',
  'GCP', 'Git', 'CI/CD', 'Tailwind CSS', 'HTML', 'CSS', 'Jest', 'Cypress',
  'Socket.IO', 'Microservices', 'Linux', 'Figma', 'SQL', 'NoSQL', 'Machine Learning',
  'Data Structures', 'Algorithms', 'System Design', 'Agile', 'Scrum',
];

const parseResumeBuffer = async (buffer) => {
  const parsed = await pdfParse(buffer);
  const rawText = (parsed.text || '').replace(/\r/g, '\n');
  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = rawText.match(/(\+?\d{1,3}[\s-]?)?(\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{4})/);
  const linkedinMatch = rawText.match(/https?:\/\/(www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = rawText.match(/https?:\/\/(www\.)?github\.com\/[a-zA-Z0-9_-]+/i);
  const yearsMatch = rawText.match(/(\d+)\+?\s+years?\s+(of\s+)?experience/i);

  const lowerText = rawText.toLowerCase();
  const extractedSkills = KNOWN_SKILLS.filter((skill) => {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    return regex.test(lowerText);
  });

  // Heuristic for name: first short non-email, non-url line
  const candidateName =
    lines.find(
      (line) =>
        line.length >= 3 &&
        line.length <= 50 &&
        !line.includes('@') &&
        !line.toLowerCase().includes('resume') &&
        !line.toLowerCase().includes('curriculum vitae') &&
        !/\d{4}/.test(line)
    ) || '';

  return {
    name: candidateName,
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneMatch ? phoneMatch[0].trim() : '',
    skills: extractedSkills,
    totalExperienceYears: yearsMatch ? Number(yearsMatch[1]) : 0,
    socialLinks: {
      linkedin: linkedinMatch ? linkedinMatch[0] : '',
      github: githubMatch ? githubMatch[0] : '',
    },
    summarySnippet: lines.slice(0, 6).join(' ').slice(0, 400),
    requiresReview: true,
  };
};

const parseResumeFile = async (filePath) => {
  const buffer = await fs.promises.readFile(filePath);
  return parseResumeBuffer(buffer);
};

module.exports = { parseResumeBuffer, parseResumeFile };
