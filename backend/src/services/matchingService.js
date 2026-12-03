const normalizeSkill = (skill) => String(skill || '').trim().toLowerCase();

/**
 * Computes a transparent skill match between a candidate's skills and a job's required skills.
 * Provided strictly as an assistive discovery metric, never as an automated hiring decision.
 */
const calculateJobMatch = (candidateSkills = [], jobRequiredSkills = []) => {
  const cleanRequired = [...new Set(jobRequiredSkills.map((s) => String(s || '').trim()).filter(Boolean))];
  if (cleanRequired.length === 0) {
    return {
      matchPercentage: null,
      matchedSkills: [],
      missingSkills: [],
      note: 'No required skills specified for this role.',
    };
  }

  const candidateMap = new Map();
  candidateSkills.forEach((s) => {
    const norm = normalizeSkill(s);
    if (norm) candidateMap.set(norm, String(s).trim());
  });

  const matchedSkills = [];
  const missingSkills = [];

  cleanRequired.forEach((reqSkill) => {
    const normReq = normalizeSkill(reqSkill);
    if (candidateMap.has(normReq)) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  });

  const matchPercentage = Math.round((matchedSkills.length / cleanRequired.length) * 100);

  return {
    matchPercentage,
    matchedSkills,
    missingSkills,
    note: 'Skill match is an assistive indicator based on listed skills and is not an automated hiring decision.',
  };
};

module.exports = { calculateJobMatch };
