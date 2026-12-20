const DEFAULT_DEPARTMENTS = [
  'Computer Science & Engineering',
  'Information Science & Engineering',
  'Electronics & Communication',
  'Artificial Intelligence & ML',
  'Data Science',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical & Electronics',
  'Master of Computer Applications',
  'Business Administration',
];

const DEFAULT_ACADEMIC_YEARS = [
  '2022-23',
  '2023-24',
  '2024-25',
  '2025-26',
  '2026-27',
];

const DEFAULT_CATEGORIES = [
  'Artificial Intelligence & ML',
  'Web & Full-Stack Development',
  'Cybersecurity & Blockchain',
  'Internet of Things (IoT)',
  'Cloud & Distributed Systems',
  'Mobile App Development',
  'Data Science & Analytics',
  'Robotics & Embedded Systems',
  'Sustainability & Green Tech',
  'EdTech & Healthcare',
];

const PROJECT_STATUSES = [
  'pending',
  'under_review',
  'revision_required',
  'approved',
  'rejected',
  'archived',
];

const STATUS_LABELS = {
  pending: 'Pending Review',
  under_review: 'Under Review',
  revision_required: 'Revision Required',
  approved: 'Approved',
  rejected: 'Rejected',
  archived: 'Archived',
};

module.exports = {
  DEFAULT_DEPARTMENTS,
  DEFAULT_ACADEMIC_YEARS,
  DEFAULT_CATEGORIES,
  PROJECT_STATUSES,
  STATUS_LABELS,
};
