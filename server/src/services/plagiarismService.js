const Project = require('../models/Project');
const Settings = require('../models/Settings');

const STOP_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not',
  'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from',
  'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would',
  'there', 'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which',
  'go', 'me', 'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know',
  'take', 'into', 'your', 'some', 'could', 'them', 'see', 'other', 'than', 'then',
  'now', 'only', 'come', 'its', 'over', 'also', 'back', 'after', 'use', 'used',
  'using', 'two', 'how', 'our', 'work', 'first', 'well', 'way', 'even', 'new',
  'want', 'because', 'any', 'these', 'give', 'most', 'us', 'is', 'are', 'was',
  'were', 'been', 'being', 'has', 'had', 'does', 'did', 'may', 'might', 'shall',
  'should', 'must', 'such', 'both', 'each', 'few', 'more', 'very', 'here', 'where',
  'while', 'through', 'between', 'during', 'before', 'above', 'below', 'under',
  'again', 'further', 'once', 'same', 'own', 'project', 'system', 'proposed',
  'based', 'approach', 'paper', 'results', 'study', 'model', 'using', 'implemented',
  'developed', 'chapter', 'figure', 'table', 'page', 'university', 'college',
  'department', 'engineering', 'student', 'students', 'academic', 'report',
]);

// Lightweight suffix normalizer so plural/tense variants match consistently
const normalizeToken = (word) => {
  let w = word.toLowerCase();
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
  else if (w.length > 4 && w.endsWith('ies')) w = w.slice(0, -3) + 'y';
  else if (w.length > 4 && w.endsWith('es')) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  return w;
};

const tokenize = (text = '') => {
  if (!text) return [];
  const rawTokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !/^\d+$/.test(t) && !STOP_WORDS.has(t));

  return rawTokens.map(normalizeToken).filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
};

const buildTermFrequency = (tokens) => {
  const tf = new Map();
  if (tokens.length === 0) return tf;
  for (const t of tokens) {
    tf.set(t, (tf.get(t) || 0) + 1);
  }
  const len = tokens.length;
  for (const [term, count] of tf.entries()) {
    tf.set(term, count / len);
  }
  return tf;
};

const buildTfIdfVector = (tf, idf) => {
  const vec = new Map();
  let normSq = 0;
  for (const [term, freq] of tf.entries()) {
    const weight = freq * (idf.get(term) || 1);
    vec.set(term, weight);
    normSq += weight * weight;
  }
  return { vec, norm: Math.sqrt(normSq) };
};

const cosineSimilarity = (a, b) => {
  if (a.norm === 0 || b.norm === 0) return { score: 0, sharedTerms: [] };
  let dot = 0;
  const contributions = [];
  const [smaller, larger] = a.vec.size <= b.vec.size ? [a.vec, b.vec] : [b.vec, a.vec];
  for (const [term, val] of smaller.entries()) {
    const otherVal = larger.get(term);
    if (otherVal !== undefined) {
      const prod = val * otherVal;
      dot += prod;
      contributions.push([term, prod]);
    }
  }
  const sim = dot / (a.norm * b.norm);
  contributions.sort((x, y) => y[1] - x[1]);
  const sharedTerms = contributions.slice(0, 8).map((item) => item[0]);
  return {
    score: Math.min(100, Math.max(0, Math.round(sim * 1000) / 10)),
    sharedTerms,
  };
};

const extractSnippet = (sourceText = '', matchedTerms = []) => {
  if (!sourceText) return '';
  const sentences = sourceText.split(/(?<=[.!?])\s+/);
  if (matchedTerms.length === 0) return sentences[0]?.slice(0, 180) || '';
  let best = '';
  let bestHits = -1;
  for (const s of sentences) {
    const lower = s.toLowerCase();
    let hits = 0;
    for (const term of matchedTerms) {
      if (lower.includes(term)) hits += 1;
    }
    if (hits > bestHits && s.trim().length > 25) {
      bestHits = hits;
      best = s.trim();
    }
  }
  return (best || sourceText).slice(0, 200);
};

const combineProjectText = ({ title = '', abstract = '', keywords = [], extractedText = '' }) =>
  [title, title, abstract, (keywords || []).join(' '), extractedText || ''].join(' ').trim();

const classifyRisk = (score, settings) => {
  const warn = settings?.plagiarismWarningThreshold ?? 25;
  const high = settings?.plagiarismHighThreshold ?? 50;
  if (score >= high) return { riskLevel: 'high', flagged: true };
  if (score >= warn) return { riskLevel: 'moderate', flagged: true };
  return { riskLevel: 'low', flagged: false };
};

/**
 * Analyze a candidate text against all existing projects in MongoDB using TF-IDF + cosine similarity.
 * Returns { score, riskLevel, flagged, matches, checkedAt }.
 */
const checkPlagiarism = async (candidate, excludeProjectId = null) => {
  const settings = await Settings.getGlobal();
  const query = excludeProjectId ? { _id: { $ne: excludeProjectId } } : {};

  const existingProjects = await Project.find(query)
    .select('+extractedText title abstract keywords department academicYear submittedBy status')
    .populate('submittedBy', 'fullName usn');

  const candidateFullText = combineProjectText(candidate);
  const candidateTokens = tokenize(candidateFullText);

  if (existingProjects.length === 0 || candidateTokens.length === 0) {
    return {
      score: 0,
      riskLevel: 'low',
      flagged: false,
      matches: [],
      checkedAt: new Date(),
      comparedAgainst: existingProjects.length,
    };
  }

  // Build corpus token sets for IDF computation
  const corpusDocs = existingProjects.map((proj) => {
    const combined = combineProjectText({
      title: proj.title,
      abstract: proj.abstract,
      keywords: proj.keywords,
      extractedText: proj.extractedText,
    });
    const tokens = tokenize(combined);
    return { proj, combined, tokens, tf: buildTermFrequency(tokens), unique: new Set(tokens) };
  });

  const candidateTf = buildTermFrequency(candidateTokens);
  const candidateUnique = new Set(candidateTokens);
  const totalDocs = corpusDocs.length + 1;

  // Smoothed IDF across all documents including candidate
  const docFreq = new Map();
  for (const term of candidateUnique) {
    docFreq.set(term, (docFreq.get(term) || 0) + 1);
  }
  for (const doc of corpusDocs) {
    for (const term of doc.unique) {
      docFreq.set(term, (docFreq.get(term) || 0) + 1);
    }
  }
  const idf = new Map();
  for (const [term, df] of docFreq.entries()) {
    idf.set(term, Math.log((totalDocs + 1) / (df + 1)) + 1);
  }

  const candidateVec = buildTfIdfVector(candidateTf, idf);

  const matches = [];
  for (const doc of corpusDocs) {
    if (doc.tokens.length === 0) continue;
    const docVec = buildTfIdfVector(doc.tf, idf);
    const { score, sharedTerms } = cosineSimilarity(candidateVec, docVec);
    if (score >= 5) {
      matches.push({
        projectId: doc.proj._id,
        title: doc.proj.title,
        authorName: doc.proj.submittedBy?.fullName || 'Unknown',
        authorUsn: doc.proj.submittedBy?.usn || '',
        department: doc.proj.department,
        academicYear: doc.proj.academicYear,
        score,
        matchedTerms: sharedTerms,
        snippet: extractSnippet(doc.proj.abstract || doc.combined, sharedTerms),
      });
    }
  }

  matches.sort((a, b) => b.score - a.score);
  const topMatches = matches.slice(0, 5);
  const highestScore = topMatches[0]?.score || 0;
  const { riskLevel, flagged } = classifyRisk(highestScore, settings);

  return {
    score: highestScore,
    riskLevel,
    flagged: settings.autoFlagDuplicates ? flagged : false,
    matches: topMatches,
    checkedAt: new Date(),
    comparedAgainst: existingProjects.length,
  };
};

const runScanForProject = async (projectId) => {
  const project = await Project.findById(projectId).select('+extractedText');
  if (!project) return null;

  const result = await checkPlagiarism(
    {
      title: project.title,
      abstract: project.abstract,
      keywords: project.keywords,
      extractedText: project.extractedText,
    },
    project._id
  );

  project.similarity = {
    ...project.similarity?.toObject?.(),
    score: result.score,
    riskLevel: result.riskLevel,
    flagged: result.flagged,
    matches: result.matches,
    checkedAt: result.checkedAt,
    reviewedByAdmin: result.flagged ? false : project.similarity?.reviewedByAdmin || false,
  };

  await project.save();
  return { project, result };
};

module.exports = {
  checkPlagiarism,
  runScanForProject,
  classifyRisk,
  tokenize,
};
