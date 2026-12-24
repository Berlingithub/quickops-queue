import { Skill } from './types';

export interface RequestInput {
  title?: unknown;
  priority?: unknown;
  skill?: unknown;
  effortPoints?: unknown;
}

export interface ValidatedRequest {
  title: string;
  priority: 1 | 2 | 3;
  skill: Skill;
  effortPoints: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  data?: ValidatedRequest;
}

const VALID_SKILLS: Skill[] = ['api', 'ui', 'data', 'security'];
const VALID_PRIORITIES = [1, 2, 3];

export function validateRequestInput(input: RequestInput): ValidationResult {
  const errors: string[] = [];

  const title = typeof input.title === 'string' ? input.title.trim() : '';
  if (title.length < 3 || title.length > 120) {
    errors.push('title must be 3-120 characters');
  }

  const priority = input.priority;
  if (
    !Number.isInteger(priority) ||
    !VALID_PRIORITIES.includes(priority as number)
  ) {
    errors.push('priority must be 1, 2, or 3');
  }

  const skill = input.skill;
  if (typeof skill !== 'string' || !VALID_SKILLS.includes(skill as Skill)) {
    errors.push('skill must be one of: api, ui, data, security');
  }

  const effortPoints = input.effortPoints;
  if (
    !Number.isInteger(effortPoints) ||
    (effortPoints as number) < 1 ||
    (effortPoints as number) > 5
  ) {
    errors.push('effortPoints must be an integer from 1 to 5');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    data: {
      title,
      priority: priority as 1 | 2 | 3,
      skill: skill as Skill,
      effortPoints: effortPoints as number,
    },
  };
}